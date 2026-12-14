<?php

namespace App\Http\Controllers\Guru;

use App\Http\Controllers\Admin\JadwalController;
use App\Http\Controllers\Controller;
use App\Models\AbsenSiswa;
use App\Models\JadwalSlot;
use App\Models\Kelas;
use App\Models\Mapel;
use App\Models\Sesi;
use App\Models\Siswa;
use App\Models\TahunAjaran;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class WaliKelasController extends Controller
{
    public function index(Request $request): Response
    {
        JadwalController::ensureTodaySessionsGenerated();

        $user = $request->user();
        $tz = config('absensi.timezone', 'Asia/Jakarta');
        $today = Carbon::today($tz);

        $tahunAjaranAktif = TahunAjaran::query()
            ->where('aktif', true)
            ->first(['id', 'nama', 'semester']);

        $kelasList = Kelas::query()
            ->where('wali_kelas_id', $user->id)
            ->when($tahunAjaranAktif, fn ($q) => $q->where('tahun_ajaran_id', $tahunAjaranAktif->id))
            ->with('tahunAjaran:id,nama,semester')
            ->withCount(['siswa' => fn ($q) => $q->where('aktif', true)])
            ->orderBy('tingkat')
            ->orderBy('nama')
            ->get(['id', 'nama', 'tingkat', 'sesi', 'tahun_ajaran_id', 'wali_kelas_id']);

        if ($kelasList->isEmpty()) {
            abort(403, 'Akses ditolak. Akun Anda tidak terdaftar sebagai wali kelas pada tahun ajaran aktif.');
        }

        $selectedKelasId = $request->query('kelas_id');
        if ($selectedKelasId !== null && $selectedKelasId !== '') {
            $selectedKelas = $kelasList->firstWhere('id', (int) $selectedKelasId);
            if (! $selectedKelas) {
                abort(403, 'Anda hanya dapat memantau kelas yang menjadi perwalian Anda.');
            }
        } else {
            $selectedKelas = $kelasList->first();
        }

        $selectedDate = $this->sanitizeDate((string) $request->query('tanggal', $today->toDateString()), $today->toDateString(), $tz);

        $defaultSelesai = $today->toDateString();
        $defaultMulai = $today->copy()->startOfMonth()->toDateString();

        $tanggalMulai = $this->sanitizeDate((string) $request->query('tanggal_mulai', $defaultMulai), $defaultMulai, $tz);
        $tanggalSelesai = $this->sanitizeDate((string) $request->query('tanggal_selesai', $defaultSelesai), $defaultSelesai, $tz);

        if ($tanggalMulai > $tanggalSelesai) {
            [$tanggalMulai, $tanggalSelesai] = [$tanggalSelesai, $tanggalMulai];
        }

        $queryStart = min($tanggalMulai, $selectedDate);
        $queryEnd = max($tanggalSelesai, $selectedDate);

        $mapelFilterId = $request->query('mapel_id');
        $selectedMapelId = is_numeric($mapelFilterId) ? (int) $mapelFilterId : null;

        $siswaList = Siswa::query()
            ->where('kelas_id', $selectedKelas->id)
            ->where('aktif', true)
            ->orderBy('nama')
            ->get(['id', 'nis', 'nama', 'jenis_kelamin']);

        $sesiQuery = Sesi::query()
            ->where('kelas_id', $selectedKelas->id)
            ->whereDate('tanggal', '>=', $queryStart)
            ->whereDate('tanggal', '<=', $queryEnd)
            ->with([
                'mapel:id,kode,nama',
                'guru:id,nama,username',
                'guruPengganti:id,nama,username',
                'jamPelajaran:id,jam_ke,mulai,selesai,sesi',
            ]);

        $allRangeSessions = (clone $sesiQuery)->get();

        $slotMapelIds = JadwalSlot::query()
            ->where('kelas_id', $selectedKelas->id)
            ->whereHas('versi', fn ($q) => $q->where('status', 'aktif'))
            ->pluck('mapel_id');

        $sessionMapelIds = $allRangeSessions->pluck('mapel_id');
        $mapelOptions = Mapel::query()
            ->whereIn('id', $slotMapelIds->merge($sessionMapelIds)->filter()->unique()->values())
            ->orderBy('nama')
            ->get(['id', 'kode', 'nama'])
            ->map(fn (Mapel $m) => [
                'id' => $m->id,
                'kode' => $m->kode,
                'nama' => $m->nama,
            ])
            ->values();

        $filteredSessions = $selectedMapelId
            ? $allRangeSessions->where('mapel_id', $selectedMapelId)->values()
            : $allRangeSessions;

        $mergedBlocks = AbsenSesiController::mergeContiguousSessions($filteredSessions);

        $allSesiIds = $mergedBlocks
            ->flatMap(fn (array $b) => $b['sesi_ids'] ?? [$b['id']])
            ->map(fn ($id) => (int) $id)
            ->unique()
            ->values();

        $absenBySesi = $allSesiIds->isNotEmpty()
            ? AbsenSiswa::query()
                ->whereIn('sesi_id', $allSesiIds)
                ->get(['id', 'sesi_id', 'siswa_id', 'status', 'catatan', 'waktu'])
                ->groupBy('sesi_id')
            : collect();

        $studentStats = [];
        foreach ($siswaList as $siswa) {
            $studentStats[$siswa->id] = [
                'siswa_id' => $siswa->id,
                'nis' => $siswa->nis,
                'nama' => $siswa->nama,
                'jenis_kelamin' => $siswa->jenis_kelamin,
                'H' => 0,
                'S' => 0,
                'I' => 0,
                'A' => 0,
                'total_rekaman' => 0,
            ];
        }

        $totalSesi = 0;
        $sesiTerabsen = 0;
        $totalH = 0;
        $totalS = 0;
        $totalI = 0;
        $totalA = 0;

        $blocksByDate = [];

        $selectedDaySesiList = [];

        foreach ($mergedBlocks as $block) {
            $tanggalStr = (string) ($block['tanggal'] ?? '');
            $inSummaryRange = $tanggalStr >= $tanggalMulai && $tanggalStr <= $tanggalSelesai;
            $isSelectedDay = $tanggalStr === $selectedDate;

            if (! $inSummaryRange && ! $isSelectedDay) {
                continue;
            }

            $sesiIds = $block['sesi_ids'] ?? [$block['id']];
            $sessionRecords = collect();
            foreach ($sesiIds as $sid) {
                $candidate = $absenBySesi->get((int) $sid, collect());
                if ($candidate->isNotEmpty()) {
                    $sessionRecords = $candidate;
                    break;
                }
            }

            $recordsBySiswa = $sessionRecords->keyBy('siswa_id');
            $sudahDiabsen = $sessionRecords->isNotEmpty();

            if ($inSummaryRange) {
                $totalSesi++;
                if ($sudahDiabsen) {
                    $sesiTerabsen++;
                }
            }

            $cH = 0;
            $cS = 0;
            $cI = 0;
            $cA = 0;
            $cBelum = 0;
            $siswaRecords = [];

            foreach ($siswaList as $siswa) {
                /** @var AbsenSiswa|null $rec */
                $rec = $recordsBySiswa->get($siswa->id);
                $status = $rec?->status;

                if ($status === 'H') {
                    $cH++;
                    if ($inSummaryRange) {
                        $totalH++;
                        $studentStats[$siswa->id]['H']++;
                        $studentStats[$siswa->id]['total_rekaman']++;
                    }
                } elseif ($status === 'S') {
                    $cS++;
                    if ($inSummaryRange) {
                        $totalS++;
                        $studentStats[$siswa->id]['S']++;
                        $studentStats[$siswa->id]['total_rekaman']++;
                    }
                } elseif ($status === 'I') {
                    $cI++;
                    if ($inSummaryRange) {
                        $totalI++;
                        $studentStats[$siswa->id]['I']++;
                        $studentStats[$siswa->id]['total_rekaman']++;
                    }
                } elseif ($status === 'A') {
                    $cA++;
                    if ($inSummaryRange) {
                        $totalA++;
                        $studentStats[$siswa->id]['A']++;
                        $studentStats[$siswa->id]['total_rekaman']++;
                    }
                } else {
                    $cBelum++;
                }

                $siswaRecords[] = [
                    'siswa_id' => $siswa->id,
                    'nis' => $siswa->nis,
                    'nama' => $siswa->nama,
                    'status' => $status,
                    'catatan' => $rec?->catatan,
                ];
            }

            $jam = $block['jam_pelajaran'] ?? null;
            $mulai = $jam['mulai'] ?? null;
            $selesai = $jam['selesai'] ?? null;
            $waktu = ($mulai && $selesai)
                ? substr((string) $mulai, 0, 5).' – '.substr((string) $selesai, 0, 5).' WIB'
                : '—';

            $jumlahJam = (int) ($block['jumlah_jam'] ?? 1);
            $jamKeMulai = $block['jam_ke_mulai'] ?? ($jam['jam_ke'] ?? null);
            $jamKeSelesai = $block['jam_ke_selesai'] ?? ($jam['jam_ke'] ?? null);
            $jamLabel = ($jumlahJam > 1 && $jamKeMulai !== null && $jamKeSelesai !== null)
                ? "Jam ke-{$jamKeMulai}–{$jamKeSelesai} ({$jumlahJam} JP)"
                : ($jamKeMulai !== null ? "Jam ke-{$jamKeMulai}" : 'Jam -');

            $formattedBlock = [
                'id' => (int) $block['id'],
                'tanggal' => $tanggalStr,
                'mapel' => $block['mapel'] ?? null,
                'guru' => $block['guru'] ?? null,
                'guru_pengganti' => $block['guru_pengganti'] ?? null,
                'jam_label' => $jamLabel,
                'waktu' => $waktu,
                'sesi_shift' => $jam['sesi'] ?? 'pagi',
                'status_sesi' => $block['status'] ?? 'terjadwal',
                'sudah_diabsen' => $sudahDiabsen,
                'alasan' => $block['alasan'] ?? null,
                'counts' => [
                    'H' => $cH,
                    'S' => $cS,
                    'I' => $cI,
                    'A' => $cA,
                    'belum' => $cBelum,
                ],
                'siswa_records' => $siswaRecords,
            ];

            if ($inSummaryRange) {
                $blocksByDate[$tanggalStr][] = $formattedBlock;
            }
            if ($isSelectedDay) {
                $selectedDaySesiList[] = $formattedBlock;
            }
        }

        krsort($blocksByDate);

        $dailyRecords = [];
        foreach ($blocksByDate as $tanggalStr => $sesiList) {
            $carbonDate = Carbon::parse($tanggalStr, $tz);
            $dailyRecords[] = [
                'tanggal' => $tanggalStr,
                'tanggal_label' => $carbonDate->locale('id')->translatedFormat('l, d M Y'),
                'is_hari_ini' => $tanggalStr === $today->toDateString(),
                'total_sesi' => count($sesiList),
                'sesi_terabsen' => collect($sesiList)->where('sudah_diabsen', true)->count(),
                'sesi_list' => $sesiList,
            ];
        }

        $rekapSiswa = collect($studentStats)
            ->map(function (array $row) {
                $total = $row['total_rekaman'];
                $row['persentase_hadir'] = $total > 0
                    ? round(($row['H'] / $total) * 100, 1)
                    : 0.0;

                return $row;
            })
            ->values();

        $totalRekamanGlobal = $totalH + $totalS + $totalI + $totalA;

        $selectedCarbon = Carbon::parse($selectedDate, $tz);
        $selectedDayCounts = collect($selectedDaySesiList)->reduce(function (array $carry, array $item) {
            if ($item['sudah_diabsen']) {
                $carry['H'] += $item['counts']['H'];
                $carry['S'] += $item['counts']['S'];
                $carry['I'] += $item['counts']['I'];
                $carry['A'] += $item['counts']['A'];
            }

            return $carry;
        }, ['H' => 0, 'S' => 0, 'I' => 0, 'A' => 0]);

        $selectedDayRecord = [
            'tanggal' => $selectedDate,
            'tanggal_label' => $selectedCarbon->locale('id')->translatedFormat('l, d M Y'),
            'is_hari_ini' => $selectedDate === $today->toDateString(),
            'prev_tanggal' => $selectedCarbon->copy()->subDay()->toDateString(),
            'next_tanggal' => $selectedDate < $today->toDateString()
                ? $selectedCarbon->copy()->addDay()->toDateString()
                : null,
            'total_sesi' => count($selectedDaySesiList),
            'sesi_terabsen' => collect($selectedDaySesiList)->where('sudah_diabsen', true)->count(),
            'counts' => $selectedDayCounts,
            'sesi_list' => $selectedDaySesiList,
        ];

        $rekapPeriodLabel = Carbon::parse($tanggalMulai, $tz)->locale('id')->translatedFormat('d M Y')
            .' – '
            .Carbon::parse($tanggalSelesai, $tz)->locale('id')->translatedFormat('d M Y');

        return Inertia::render('Guru/WaliKelas/Index', [
            'kelasList' => $kelasList->values(),
            'selectedKelas' => $selectedKelas,
            'mapelOptions' => $mapelOptions,
            'dailyRecords' => $dailyRecords,
            'selectedDayRecord' => $selectedDayRecord,
            'rekapSiswa' => $rekapSiswa,
            'rekapPeriodLabel' => $rekapPeriodLabel,
            'ringkasan' => [
                'total_sesi' => $totalSesi,
                'sesi_terabsen' => $sesiTerabsen,
                'sesi_belum_diabsen' => max(0, $totalSesi - $sesiTerabsen),
                'total_hadir' => $totalH,
                'total_sakit' => $totalS,
                'total_izin' => $totalI,
                'total_alfa' => $totalA,
                'persentase_kehadiran' => $totalRekamanGlobal > 0
                    ? round(($totalH / $totalRekamanGlobal) * 100, 1)
                    : 0.0,
            ],
            'filters' => [
                'kelas_id' => (int) $selectedKelas->id,
                'tanggal' => $selectedDate,
                'tanggal_mulai' => $tanggalMulai,
                'tanggal_selesai' => $tanggalSelesai,
                'mapel_id' => $selectedMapelId ? (string) $selectedMapelId : '',
            ],
            'tahunAjaranAktif' => $tahunAjaranAktif,
            'todayDate' => $today->toDateString(),
        ]);
    }

    protected function sanitizeDate(string $value, string $fallback, string $tz): string
    {
        if (preg_match('/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/', $value)) {
            try {
                $parsed = Carbon::createFromFormat('Y-m-d', $value, $tz);
                if ($parsed && $parsed->format('Y-m-d') === $value) {
                    return $value;
                }
            } catch (\Throwable) {
                return $fallback;
            }
        }

        return $fallback;
    }
}

