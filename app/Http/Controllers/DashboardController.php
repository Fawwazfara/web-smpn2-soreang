<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Admin\JadwalController;
use App\Http\Controllers\Guru\AbsenSesiController;
use App\Http\Controllers\Guru\JadwalSayaController;
use App\Models\AbsenHarian;
use App\Models\AbsenSiswa;
use App\Models\GuruPiket;
use App\Models\HariLibur;
use App\Models\JadwalSlot;
use App\Models\JadwalVersi;
use App\Models\JamPelajaran;
use App\Models\Kelas;
use App\Models\Sesi;
use App\Models\Siswa;
use App\Models\TahunAjaran;
use App\Models\TendikKegiatan;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    /**
     * Display the dashboard for the authenticated user's role.
     */
    public function index(Request $request): Response
    {
        JadwalController::ensureTodaySessionsGenerated();

        $user = $request->user();
        $tz = config('absensi.timezone', 'Asia/Jakarta');
        $now = Carbon::now($tz);
        $todayStr = $now->toDateString();

        $tahunAjaranAktif = TahunAjaran::where('aktif', true)->first(['id', 'nama', 'semester', 'tanggal_mulai', 'tanggal_selesai']);

        $kelasAktifList = Kelas::query()
            ->with('waliKelas:id,nama')
            ->withCount('siswa')
            ->when($tahunAjaranAktif, fn ($q) => $q->where('tahun_ajaran_id', $tahunAjaranAktif->id))
            ->orderBy('tingkat')
            ->orderBy('nama')
            ->get(['id', 'nama', 'tingkat', 'wali_kelas_id']);

        $jamMulaiMasuk = (string) config('absensi.jam_mulai_masuk', '06:00');
        $jamMasuk = (string) config('absensi.jam_masuk', '07:30');
        $toleransiMenit = (int) config('absensi.toleransi_menit', 60);
        $batasTepatWaktu = Carbon::createFromFormat('Y-m-d H:i', $todayStr.' '.$jamMasuk, $tz)
            ->addMinutes($toleransiMenit)
            ->format('H:i');
        $jamPulang = (string) config('absensi.jam_pulang', '15:30');

        $aturanJam = [
            'timezone' => $tz,
            'tanggal_hari_ini' => $todayStr,
            'jam_mulai_masuk' => $jamMulaiMasuk,
            'jam_masuk' => $jamMasuk,
            'toleransi_menit' => $toleransiMenit,
            'batas_tepat_waktu' => $batasTepatWaktu,
            'jam_pulang' => $jamPulang,
            'jam_kerja_menit' => (int) config('absensi.jam_kerja_menit', 480),
            'server_now_iso' => $now->toIso8601String(),
            'sekolah' => config('absensi.sekolah'),
        ];

        if (in_array($user->role, ['admin', 'kepsek'], true)) {
            $pegawaiWajib = User::query()
                ->whereIn('role', ['guru', 'guru_piket', 'tendik'])
                ->where('aktif', true)
                ->orderBy('nama')
                ->get(['id', 'nama', 'username', 'role', 'jenis_pegawai', 'no_wa']);

            $totalWajibAbsen = $pegawaiWajib->count();
            $absenHariIniList = AbsenHarian::query()
                ->with('user:id,nama,username,role,jenis_pegawai,no_wa')
                ->whereIn('user_id', $pegawaiWajib->pluck('id'))
                ->whereDate('tanggal', $todayStr)
                ->orderByDesc('waktu_masuk')
                ->get();

            $absenByUser = $absenHariIniList->keyBy('user_id');
            $hadirHariIni = $absenHariIniList->count();
            $tepatWaktuHariIni = $absenHariIniList->where('status', 'tepat waktu')->count();
            $terlambatHariIni = $absenHariIniList->where('status', 'terlambat')->count();
            $sudahPulangHariIni = $absenHariIniList->whereNotNull('waktu_pulang')->count();
            $belumAbsenHariIni = max(0, $totalWajibAbsen - $hadirHariIni);
            $persentaseHadir = $totalWajibAbsen > 0
                ? round(($hadirHariIni / $totalWajibAbsen) * 100, 1)
                : 0.0;

            $absenGuruTerbaru = $absenHariIniList->take(6)->map(function (AbsenHarian $item) use ($tz) {
                $u = $item->user;
                $waktuMasuk = $item->waktu_masuk ? Carbon::parse($item->waktu_masuk)->setTimezone($tz) : null;
                $waktuPulang = $item->waktu_pulang ? Carbon::parse($item->waktu_pulang)->setTimezone($tz) : null;
                $jabatan = match ($u?->role) {
                    'guru_piket' => 'Guru Piket',
                    'tendik' => 'Tenaga Kependidikan',
                    default => 'Guru Pengajar',
                };

                return [
                    'id' => $item->id,
                    'nama' => $u?->nama ?? '-',
                    'username' => $u?->username ?? '-',
                    'jabatan_label' => $jabatan,
                    'jam_masuk' => $waktuMasuk ? $waktuMasuk->format('H:i').' WIB' : '-',
                    'jam_pulang' => $waktuPulang ? $waktuPulang->format('H:i').' WIB' : null,
                    'is_psw' => $item->isPulangSebelumWaktunya($tz),
                    'status' => $item->status,
                    'keterangan' => $item->keterangan ?: 'Kamera Live Terverifikasi',
                    'foto_url' => $item->foto_path ? route('absen-harian.foto', $item->id) : null,
                ];
            })->values();

            $piketAktif = $pegawaiWajib
                ->where('role', 'guru_piket')
                ->values()
                ->map(function (User $piket) use ($absenByUser, $tz) {
                    /** @var AbsenHarian|null $rec */
                    $rec = $absenByUser->get($piket->id);
                    $waktuMasuk = $rec?->waktu_masuk ? Carbon::parse($rec->waktu_masuk)->setTimezone($tz) : null;

                    return [
                        'id' => $piket->id,
                        'nama' => $piket->nama,
                        'username' => $piket->username,
                        'no_wa' => $piket->no_wa,
                        'sudah_absen' => $rec !== null,
                        'jam_masuk' => $waktuMasuk ? $waktuMasuk->format('H:i').' WIB' : null,
                        'status' => $rec?->status,
                    ];
                });

            $sharedAttendanceStats = [
                'total_wajib_absen' => $totalWajibAbsen,
                'hadir_hari_ini' => $hadirHariIni,
                'tepat_waktu_hari_ini' => $tepatWaktuHariIni,
                'terlambat_hari_ini' => $terlambatHariIni,
                'sudah_pulang_hari_ini' => $sudahPulangHariIni,
                'belum_absen_hari_ini' => $belumAbsenHariIni,
                'persentase_hadir_hari_ini' => number_format($persentaseHadir, 1, '.', ''),
            ];

            if ($user->role === 'admin') {
                return Inertia::render('Admin/Dashboard', [
                    'stats' => array_merge([
                        'total_guru' => User::where('role', 'guru')->count(),
                        'total_guru_aktif' => User::where('role', 'guru')->where('aktif', true)->count(),
                        'total_guru_pengajar' => User::where('role', 'guru')->count(),
                        'total_tendik' => User::where('role', 'tendik')->count(),
                        'total_guru_piket' => User::where('role', 'guru_piket')->count(),
                        'total_kepsek' => User::where('role', 'kepsek')->count(),
                        'total_nonaktif' => User::where('role', '!=', 'admin')->where('aktif', false)->count(),
                        'total_akun' => User::where('role', '!=', 'admin')->count(),
                        'total_siswa' => Siswa::count(),
                        'total_kelas' => $kelasAktifList->count() ?: Kelas::count(),
                        'tahun_ajaran_aktif' => $tahunAjaranAktif,
                    ], $sharedAttendanceStats),
                    'kelasList' => $kelasAktifList,
                    'absenGuruTerbaru' => $absenGuruTerbaru,
                    'piketHariIni' => $piketAktif,
                ]);
            }

            $todayIso = $now->dayOfWeekIso;
            $sesiBundle = $this->buildSesiHariIni($todayStr, $todayIso, $tahunAjaranAktif, $now, $tz);
            $sesiHariIni = $sesiBundle['list'];
            $sesiStats = $sesiBundle['stats'];

            $daftarAbsenHariIni = $pegawaiWajib->map(function (User $u) use ($absenByUser, $tz) {
                /** @var AbsenHarian|null $rec */
                $rec = $absenByUser->get($u->id);
                $waktuMasuk = $rec?->waktu_masuk ? Carbon::parse($rec->waktu_masuk)->setTimezone($tz) : null;
                $waktuPulang = $rec?->waktu_pulang ? Carbon::parse($rec->waktu_pulang)->setTimezone($tz) : null;
                $waktuAmbil = $rec?->waktu_ambil ? Carbon::parse($rec->waktu_ambil)->setTimezone($tz) : null;
                $jabatan = match ($u->role) {
                    'guru_piket' => 'Guru Piket',
                    'tendik' => 'Tenaga Kependidikan',
                    default => 'Guru Pengajar',
                };

                return [
                    'id' => $u->id,
                    'absen_id' => $rec?->id,
                    'nama' => $u->nama,
                    'username' => $u->username,
                    'role' => $u->role,
                    'jenis_pegawai' => $u->jenis_pegawai,
                    'jabatan_label' => $jabatan,
                    'no_wa' => $u->no_wa,
                    'sudah_absen' => $rec !== null,
                    'status' => $rec ? $rec->status : 'belum_absen',
                    'jam_masuk' => $waktuMasuk ? $waktuMasuk->format('H:i').' WIB' : '-',
                    'jam_pulang' => $waktuPulang ? $waktuPulang->format('H:i').' WIB' : null,
                    'is_psw' => $rec?->isPulangSebelumWaktunya($tz) ?? false,
                    'waktu_ambil' => $waktuAmbil ? $waktuAmbil->format('H:i:s').' WIB' : null,
                    'keterangan' => $rec?->keterangan ?: ($rec ? 'Kamera Live Terverifikasi' : 'Belum melakukan presensi hari ini'),
                    'foto_url' => $rec?->foto_path ? route('absen-harian.foto', $rec->id) : null,
                    'ip_address' => $rec?->ip_address,
                    'user_agent' => $rec?->user_agent,
                    'sumber' => $rec?->sumber,
                ];
            });

            // Ringkasan Kehadiran Siswa Hari Ini untuk Kepsek
            $absenSiswaHariIni = AbsenSiswa::query()
                ->whereHas('sesi', function ($q) use ($todayStr) {
                    $q->whereDate('tanggal', $todayStr);
                })
                ->get(['id', 'sesi_id', 'siswa_id', 'status']);

            $totalSiswaH = $absenSiswaHariIni->where('status', 'H')->count();
            $totalSiswaS = $absenSiswaHariIni->where('status', 'S')->count();
            $totalSiswaI = $absenSiswaHariIni->where('status', 'I')->count();
            $totalSiswaA = $absenSiswaHariIni->where('status', 'A')->count();
            $totalSiswaAbsen = $totalSiswaH + $totalSiswaS + $totalSiswaI + $totalSiswaA;
            $persentaseKehadiranSiswaHariIni = $totalSiswaAbsen > 0
                ? round(($totalSiswaH / $totalSiswaAbsen) * 100, 1)
                : 0;

            // Hitung statistik kehadiran siswa per kelas hari ini
            $sesiHariIniGroupedByKelas = Sesi::query()
                ->whereDate('tanggal', $todayStr)
                ->whereIn('kelas_id', $kelasAktifList->pluck('id'))
                ->with(['absenSiswa:id,sesi_id,status'])
                ->get()
                ->groupBy('kelas_id');

            $kelasRanking = $kelasAktifList->map(function ($k) use ($sesiHariIniGroupedByKelas) {
                $sesiList = $sesiHariIniGroupedByKelas->get($k->id, collect());
                $allAbsen = $sesiList->flatMap->absenSiswa;
                $h = $allAbsen->where('status', 'H')->count();
                $total = $allAbsen->count();
                $pct = $total > 0 ? round(($h / $total) * 100, 1) : 0;

                return [
                    'id' => $k->id,
                    'nama' => $k->nama,
                    'tingkat' => $k->tingkat,
                    'total_siswa' => $k->siswa_count ?? 0,
                    'total_absen' => $total,
                    'total_hadir' => $h,
                    'persentase' => $pct,
                ];
            });

            $kelasTertinggi = $kelasRanking->filter(fn ($k) => $k['total_absen'] > 0)->sortByDesc('persentase')->take(3)->values();
            $kelasTerendah = $kelasRanking->filter(fn ($k) => $k['total_absen'] > 0)->sortBy('persentase')->take(3)->values();

            $ringkasanSiswaHariIni = [
                'total_hadir' => $totalSiswaH,
                'total_sakit' => $totalSiswaS,
                'total_izin' => $totalSiswaI,
                'total_alfa' => $totalSiswaA,
                'total_rekaman' => $totalSiswaAbsen,
                'persentase_kehadiran' => $persentaseKehadiranSiswaHariIni,
                'kelas_tertinggi' => $kelasTertinggi,
                'kelas_terendah' => $kelasTerendah,
                'kelas_ranking' => $kelasRanking->values(),
            ];

            return Inertia::render('Kepsek/Dashboard', [
                'stats' => array_merge([
                    'total_guru' => User::where('role', 'guru')->count(),
                    'total_guru_aktif' => User::where('role', 'guru')->where('aktif', true)->count(),
                    'total_guru_pengajar' => User::where('role', 'guru')->count(),
                    'total_tendik' => User::where('role', 'tendik')->count(),
                    'total_guru_piket' => User::where('role', 'guru_piket')->count(),
                    'total_kepsek' => User::where('role', 'kepsek')->count(),
                    'total_nonaktif' => User::where('role', '!=', 'admin')->where('aktif', false)->count(),
                    'total_siswa' => Siswa::count(),
                    'total_kelas' => $kelasAktifList->count() ?: Kelas::count(),
                    'tahun_ajaran_aktif' => $tahunAjaranAktif,
                ], $sharedAttendanceStats, $sesiStats),
                'kelasList' => $kelasAktifList,
                'absenGuruTerbaru' => $absenGuruTerbaru,
                'daftarAbsenHariIni' => $daftarAbsenHariIni,
                'sesiHariIni' => $sesiHariIni,
                'sesiStats' => $sesiStats,
                'piketHariIni' => $piketAktif,
                'aturanJam' => $aturanJam,
                'ringkasanSiswaHariIni' => $ringkasanSiswaHariIni,
            ]);
        }

        $absenSayaModel = AbsenHarian::query()
            ->where('user_id', $user->id)
            ->whereDate('tanggal', $todayStr)
            ->first();

        $absenHariIniFormatted = $absenSayaModel ? $this->formatPersonalAbsen($absenSayaModel, $tz) : null;

        if ($user->role === 'tendik') {
            $kegiatanHariIni = TendikKegiatan::query()
                ->where('user_id', $user->id)
                ->whereDate('tanggal', $todayStr)
                ->orderByRaw('CASE WHEN waktu_mulai IS NULL THEN 1 ELSE 0 END')
                ->orderBy('waktu_mulai')
                ->orderBy('created_at')
                ->get()
                ->map(fn (TendikKegiatan $item) => [
                    'id' => $item->id,
                    'tanggal' => Carbon::parse($item->tanggal, $tz)->toDateString(),
                    'waktu_mulai' => $item->waktu_mulai ? substr((string) $item->waktu_mulai, 0, 5) : null,
                    'waktu_selesai' => $item->waktu_selesai ? substr((string) $item->waktu_selesai, 0, 5) : null,
                    'judul' => $item->judul,
                    'keterangan' => $item->keterangan,
                    'lampiran_nama' => $item->lampiran_nama,
                    'is_image' => $item->isImage(),
                    'lampiran_url' => $item->lampiran_path ? route('tendik.kegiatan.lampiran', $item->id) : null,
                    'created_at_label' => $item->created_at
                        ? Carbon::parse($item->created_at)->setTimezone($tz)->format('H:i').' WIB'
                        : null,
                ])
                ->values();

            $startOfWeek = $now->copy()->startOfWeek(Carbon::MONDAY)->toDateString();
            $endOfWeek = $now->copy()->endOfWeek(Carbon::SUNDAY)->toDateString();
            $startOfMonth = $now->copy()->startOfMonth()->toDateString();
            $endOfMonth = $now->copy()->endOfMonth()->toDateString();

            $kegiatanBulanIniQuery = TendikKegiatan::query()
                ->where('user_id', $user->id)
                ->whereDate('tanggal', '>=', $startOfMonth)
                ->whereDate('tanggal', '<=', $endOfMonth);

            $ringkasanKegiatan = [
                'hari_ini' => $kegiatanHariIni->count(),
                'pekan_ini' => TendikKegiatan::query()
                    ->where('user_id', $user->id)
                    ->whereDate('tanggal', '>=', $startOfWeek)
                    ->whereDate('tanggal', '<=', $endOfWeek)
                    ->count(),
                'bulan_ini' => (clone $kegiatanBulanIniQuery)->count(),
                'berlampiran_bulan_ini' => (clone $kegiatanBulanIniQuery)->whereNotNull('lampiran_path')->count(),
            ];

            return Inertia::render('Tendik/Dashboard', [
                'tahunAjaranAktif' => $tahunAjaranAktif,
                'absenHariIni' => $absenHariIniFormatted,
                'aturanJam' => $aturanJam,
                'logPekanIni' => $this->buildLogPekanIni($user->id, $now, $tz),
                'ringkasanBulanIni' => $this->buildRingkasanBulanIni($user->id, $now, $tz),
                'faceProfile' => AbsenHarianController::buildFaceProfile($user, $tz),
                'kegiatanHariIni' => $kegiatanHariIni,
                'ringkasanKegiatan' => $ringkasanKegiatan,
                'flashStatus' => session('status'),
            ]);
        }

        $todayDate = $now->toDateString();
        $todayIso = (int) $now->dayOfWeekIso;
        $this->ensureTodaySessions($tahunAjaranAktif, $todayDate, $todayIso);

        if ($user->role === 'guru_piket') {
            return $this->renderPiketDashboard(
                $user,
                $tahunAjaranAktif,
                $kelasAktifList,
                $todayDate,
                $todayIso,
                $absenHariIniFormatted,
                $aturanJam
            );
        }

        $sesiMengajarRaw = Sesi::query()
            ->whereDate('tanggal', $todayStr)
            ->where('guru_id', $user->id)
            ->with([
                'kelas' => fn ($q) => $q->select('id', 'nama', 'tingkat')->withCount('siswa'),
                'jamPelajaran:id,jam_ke,mulai,selesai,sesi',
                'mapel:id,kode,nama',
                'guruPengganti:id,nama,username',
                'kodePengganti' => function ($q) use ($now) {
                    $q->where('status', 'aktif')
                        ->where('berlaku_sampai', '>', $now)
                        ->latest();
                },
            ])
            ->get();

        $sesiMengajarHariIni = AbsenSesiController::mergeContiguousSessions($sesiMengajarRaw);

        $piketHariIni = $tahunAjaranAktif
            ? GuruPiket::query()
                ->where('tahun_ajaran_id', $tahunAjaranAktif->id)
                ->where('hari', $now->dayOfWeekIso)
                ->whereHas('user', function ($q) {
                    $q->whereIn('role', ['guru', 'guru_piket'])
                        ->where('aktif', true)
                        ->whereNotNull('no_wa')
                        ->where('no_wa', '!=', '');
                })
                ->with(['user:id,nama,username,no_wa,role,aktif'])
                ->orderBy('sesi')
                ->get()
                ->map(function ($gp) {
                    $user = $gp->user;
                    $cleanWa = preg_replace('/[^0-9]/', '', (string) $user->no_wa);
                    if (str_starts_with($cleanWa, '0')) {
                        $cleanWa = '62'.substr($cleanWa, 1);
                    }

                    return [
                        'id' => $user->id,
                        'guru_piket_id' => $gp->id,
                        'nama' => $user->nama,
                        'username' => $user->username,
                        'no_wa' => $user->no_wa,
                        'wa_phone' => $cleanWa,
                        'hari' => $gp->hari,
                        'sesi' => $gp->sesi ?? 'pagi',
                    ];
                })
            : [];

        $jadwalVersiAktif = null;
        if ($tahunAjaranAktif && $tahunAjaranAktif->tanggal_mulai && $tahunAjaranAktif->tanggal_selesai) {
            $jadwalVersiAktif = JadwalVersi::query()
                ->where('status', 'aktif')
                ->where(function ($query) use ($tahunAjaranAktif) {
                    $query->whereBetween('berlaku_mulai', [$tahunAjaranAktif->tanggal_mulai, $tahunAjaranAktif->tanggal_selesai])
                        ->orWhereBetween('berlaku_sampai', [$tahunAjaranAktif->tanggal_mulai, $tahunAjaranAktif->tanggal_selesai])
                        ->orWhere(function ($sub) use ($tahunAjaranAktif) {
                            $sub->where('berlaku_mulai', '<=', $tahunAjaranAktif->tanggal_mulai)
                                ->where('berlaku_sampai', '>=', $tahunAjaranAktif->tanggal_selesai);
                        });
                })
                ->latest('berlaku_mulai')
                ->first();
        }

        if (! $jadwalVersiAktif) {
            $jadwalVersiAktif = JadwalVersi::query()
                ->where('status', 'aktif')
                ->latest('berlaku_mulai')
                ->first();
        }

        $jadwalSlots = $jadwalVersiAktif
            ? JadwalSlot::query()
                ->where('guru_id', $user->id)
                ->where('versi_id', $jadwalVersiAktif->id)
                ->with(['kelas:id,nama,tingkat', 'mapel:id,kode,nama', 'jamPelajaran:id,jam_ke,mulai,selesai,sesi'])
                ->get()
                ->sortBy([
                    ['hari', 'asc'],
                    fn ($a, $b) => ($a->jamPelajaran?->sesi ?? '') <=> ($b->jamPelajaran?->sesi ?? ''),
                    fn ($a, $b) => ($a->jamPelajaran?->jam_ke ?? 0) <=> ($b->jamPelajaran?->jam_ke ?? 0),
                    ['id', 'asc'],
                ])
                ->values()
            : collect();

        $jadwalMingguan = [];
        for ($h = 1; $h <= 5; $h++) {
            $jadwalMingguan[$h] = JadwalSayaController::mergeContiguousSlots(
                $jadwalSlots->where('hari', $h)->values()
            );
        }

        $waliKelasList = Kelas::query()
            ->where('wali_kelas_id', $user->id)
            ->when($tahunAjaranAktif, fn ($q) => $q->where('tahun_ajaran_id', $tahunAjaranAktif->id))
            ->orderBy('nama')
            ->get(['id', 'nama', 'tingkat']);

        $hariLabelMap = [1 => 'Senin', 2 => 'Selasa', 3 => 'Rabu', 4 => 'Kamis', 5 => 'Jumat'];
        $jadwalPiketSaya = $tahunAjaranAktif
            ? GuruPiket::query()
                ->where('user_id', $user->id)
                ->where('tahun_ajaran_id', $tahunAjaranAktif->id)
                ->orderBy('hari')
                ->get(['id', 'hari', 'sesi'])
                ->map(fn (GuruPiket $gp) => [
                    'id' => $gp->id,
                    'hari' => (int) $gp->hari,
                    'hari_label' => $hariLabelMap[(int) $gp->hari] ?? "Hari {$gp->hari}",
                    'sesi' => $gp->sesi ?? 'pagi',
                    'sesi_label' => ($gp->sesi ?? 'pagi') === 'siang' ? 'Sesi Siang' : 'Sesi Pagi',
                ])
                ->values()
            : collect();

        $isTugasPiketHariIni = $jadwalPiketSaya->contains(fn ($p) => $p['hari'] === (int) $now->dayOfWeekIso);

        return Inertia::render('Guru/Dashboard', [
            'sesiHariIni' => $sesiMengajarHariIni,
            'jadwalMingguan' => $jadwalMingguan,
            'hariIniIso' => (int) $now->dayOfWeekIso,
            'piketHariIni' => $piketHariIni,
            'waliKelasList' => $waliKelasList,
            'jadwalPiketSaya' => $jadwalPiketSaya,
            'isTugasPiketHariIni' => $isTugasPiketHariIni,
            'tahunAjaranAktif' => $tahunAjaranAktif,
            'absenHariIni' => $absenHariIniFormatted,
            'aturanJam' => $aturanJam,
            'logPekanIni' => $this->buildLogPekanIni($user->id, $now, $tz),
            'ringkasanBulanIni' => $this->buildRingkasanBulanIni($user->id, $now, $tz),
            'faceProfile' => AbsenHarianController::buildFaceProfile($user, $tz),
            'flashStatus' => session('status'),
        ]);
    }

    /**
     * Render the Guru Piket panel for dedicated piket accounts or teachers with picket duty.
     */
    public function piketDashboard(Request $request): Response
    {
        JadwalController::ensureTodaySessionsGenerated();

        $user = $request->user();
        $tz = config('absensi.timezone', 'Asia/Jakarta');
        $now = Carbon::now($tz);
        $todayStr = $now->toDateString();

        $tahunAjaranAktif = TahunAjaran::where('aktif', true)->first(['id', 'nama', 'semester', 'tanggal_mulai', 'tanggal_selesai']);

        if ($user->role === 'guru') {
            $hasDuty = $tahunAjaranAktif
                && GuruPiket::where('user_id', $user->id)->where('tahun_ajaran_id', $tahunAjaranAktif->id)->exists();

            if (! $hasDuty) {
                abort(403, 'Anda belum memiliki penugasan jadwal guru piket pada tahun ajaran aktif.');
            }
        }

        $kelasAktifList = Kelas::query()
            ->with('waliKelas:id,nama')
            ->withCount('siswa')
            ->when($tahunAjaranAktif, fn ($q) => $q->where('tahun_ajaran_id', $tahunAjaranAktif->id))
            ->orderBy('nama')
            ->get();

        $absenSayaModel = AbsenHarian::query()
            ->where('user_id', $user->id)
            ->whereDate('tanggal', $todayStr)
            ->first();

        $absenHariIniFormatted = $absenSayaModel ? $this->formatPersonalAbsen($absenSayaModel, $tz) : null;
        $aturanJam = config('absensi');

        $todayDate = $now->toDateString();
        $todayIso = (int) $now->dayOfWeekIso;
        $this->ensureTodaySessions($tahunAjaranAktif, $todayDate, $todayIso);

        return $this->renderPiketDashboard(
            $user,
            $tahunAjaranAktif,
            $kelasAktifList,
            $todayDate,
            $todayIso,
            $absenHariIniFormatted,
            $aturanJam
        );
    }

    protected function ensureTodaySessions(?TahunAjaran $tahunAjaranAktif, string $todayDate, int $todayIso): void
    {
        $isHolidayToday = HariLibur::whereDate('tanggal', $todayDate)->exists();

        if ($todayIso >= 1 && $todayIso <= 5 && ! $isHolidayToday) {
            $activeSlotsToday = JadwalSlot::query()
                ->where('hari', $todayIso)
                ->whereNotNull('guru_id')
                ->when($tahunAjaranAktif, function ($q) use ($tahunAjaranAktif) {
                    $q->whereHas('kelas', fn ($k) => $k->where('tahun_ajaran_id', $tahunAjaranAktif->id));
                })
                ->whereHas('versi', fn ($v) => $v->where('status', 'aktif'))
                ->get();

            foreach ($activeSlotsToday as $slot) {
                Sesi::firstOrCreate(
                    [
                        'tanggal' => $todayDate,
                        'kelas_id' => $slot->kelas_id,
                        'jam_pelajaran_id' => $slot->jam_pelajaran_id,
                    ],
                    [
                        'mapel_id' => $slot->mapel_id,
                        'guru_id' => $slot->guru_id,
                        'slot_id' => $slot->id,
                        'status' => 'terjadwal',
                    ]
                );
            }
        }
    }

    protected function renderPiketDashboard(
        User $user,
        ?TahunAjaran $tahunAjaranAktif,
        $kelasAktifList,
        string $todayDate,
        int $todayIso,
        ?array $absenHariIniFormatted,
        array $aturanJam
    ): Response {
        $sesiHariIni = Sesi::query()
            ->whereDate('tanggal', $todayDate)
            ->when($tahunAjaranAktif, function ($q) use ($tahunAjaranAktif) {
                $q->whereHas('kelas', fn ($k) => $k->where('tahun_ajaran_id', $tahunAjaranAktif->id));
            })
            ->with([
                'kelas:id,nama,tingkat',
                'jamPelajaran:id,jam_ke,mulai,selesai',
                'mapel:id,kode,nama',
                'guru:id,nama,username',
                'guruPengganti:id,nama,username',
                'kodePengganti',
            ])
            ->get();

        $existingSlotIds = $sesiHariIni->pluck('slot_id')->filter()->all();
        $existingClassJamPairs = $sesiHariIni->map(fn ($s) => $s->kelas_id.'_'.$s->jam_pelajaran_id)->all();

        $slotsHariIni = JadwalSlot::query()
            ->where('hari', $todayIso)
            ->when($tahunAjaranAktif, function ($q) use ($tahunAjaranAktif) {
                $q->whereHas('kelas', fn ($k) => $k->where('tahun_ajaran_id', $tahunAjaranAktif->id));
            })
            ->whereHas('versi', fn ($v) => $v->where('status', 'aktif'))
            ->with([
                'kelas:id,nama,tingkat',
                'jamPelajaran:id,jam_ke,mulai,selesai',
                'mapel:id,kode,nama',
                'guru:id,nama,username',
            ])
            ->get();

        $listSesiMapped = $sesiHariIni->map(function ($s) use ($user) {
            $isClaimedByCurrent = $s->guru_pengganti_id === $user->id;
            $isLocked = ! $isClaimedByCurrent;

            return [
                'id' => $s->id,
                'source' => 'sesi',
                'tanggal' => $s->tanggal->toDateString(),
                'kelas' => $s->kelas,
                'jam_pelajaran' => $s->jamPelajaran,
                'mapel' => $s->mapel,
                'guru' => $s->guru,
                'guru_pengganti' => $s->guruPengganti,
                'status_kunci' => $isLocked ? 'terkunci' : 'terbuka',
                'status' => $s->status,
                'alasan' => $s->alasan,
            ];
        });

        foreach ($slotsHariIni as $slot) {
            $pair = $slot->kelas_id.'_'.$slot->jam_pelajaran_id;
            if (in_array($slot->id, $existingSlotIds, true) || in_array($pair, $existingClassJamPairs, true)) {
                continue;
            }

            $listSesiMapped->push([
                'id' => null,
                'slot_id' => $slot->id,
                'source' => 'slot',
                'tanggal' => $todayDate,
                'kelas' => $slot->kelas,
                'jam_pelajaran' => $slot->jamPelajaran,
                'mapel' => $slot->mapel,
                'guru' => $slot->guru,
                'guru_pengganti' => null,
                'status_kunci' => 'terkunci',
                'status' => 'terjadwal',
                'alasan' => null,
            ]);
        }

        $listSesiSorted = $listSesiMapped->sortBy([
            fn ($a, $b) => ($a['jam_pelajaran']->jam_ke ?? 0) <=> ($b['jam_pelajaran']->jam_ke ?? 0),
            fn ($a, $b) => ($a['kelas']->nama ?? '') <=> ($b['kelas']->nama ?? ''),
        ])->values();

        $jadwalPiketSaya = GuruPiket::query()
            ->where('user_id', $user->id)
            ->when($tahunAjaranAktif, fn ($q) => $q->where('tahun_ajaran_id', $tahunAjaranAktif->id))
            ->orderBy('hari')
            ->pluck('hari')
            ->map(fn ($h) => (int) $h)
            ->unique()
            ->values()
            ->all();

        return Inertia::render('Piket/Dashboard', [
            'stats' => [
                'total_kelas' => $kelasAktifList->count() ?: Kelas::count(),
                'total_sesi' => $listSesiSorted->count(),
                'total_terkunci' => $listSesiSorted->where('status_kunci', 'terkunci')->count(),
                'total_terbuka' => $listSesiSorted->where('status_kunci', 'terbuka')->count(),
                'tahun_ajaran_aktif' => $tahunAjaranAktif,
            ],
            'kelasList' => $kelasAktifList,
            'sesiHariIni' => $listSesiSorted,
            'absenHariIni' => $absenHariIniFormatted,
            'aturanJam' => $aturanJam,
            'jadwalPiketSaya' => $jadwalPiketSaya,
            'isTugasPiketHariIni' => in_array($todayIso, $jadwalPiketSaya, true),
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    protected function formatPersonalAbsen(AbsenHarian $item, string $tz): array
    {
        $waktuMasuk = $item->waktu_masuk ? Carbon::parse($item->waktu_masuk)->setTimezone($tz) : null;
        $waktuPulang = $item->waktu_pulang ? Carbon::parse($item->waktu_pulang)->setTimezone($tz) : null;

        return [
            'id' => $item->id,
            'tanggal' => Carbon::parse($item->tanggal, $tz)->toDateString(),
            'jam_masuk' => $waktuMasuk ? $waktuMasuk->format('H:i').' WIB' : '-',
            'jam_masuk_short' => $waktuMasuk ? $waktuMasuk->format('H:i') : '-',
            'jam_pulang' => $waktuPulang ? $waktuPulang->format('H:i').' WIB' : null,
            'is_psw' => $item->isPulangSebelumWaktunya($tz),
            'status' => $item->status,
            'keterangan' => $item->keterangan ?: 'Kamera Live Terverifikasi',
            'foto_url' => $item->foto_path ? route('absen-harian.foto', $item->id) : null,
        ];
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    protected function buildLogPekanIni(int $userId, Carbon $now, string $tz): array
    {
        $dates = collect([$now->copy()]);
        $cursor = $now->copy()->subDay();

        while ($dates->count() < 3) {
            if ($cursor->dayOfWeekIso <= 5) {
                $dates->prepend($cursor->copy());
            }
            $cursor->subDay();
        }

        $dateStrings = $dates->map(fn (Carbon $d) => $d->toDateString())->all();
        $records = AbsenHarian::query()
            ->where('user_id', $userId)
            ->whereIn('tanggal', $dateStrings)
            ->get()
            ->keyBy(fn (AbsenHarian $a) => Carbon::parse($a->tanggal, $tz)->toDateString());

        $hariMap = [
            1 => 'Senin',
            2 => 'Selasa',
            3 => 'Rabu',
            4 => 'Kamis',
            5 => 'Jumat',
            6 => 'Sabtu',
            7 => 'Minggu',
        ];
        $bulanMap = [
            1 => 'Jan', 2 => 'Feb', 3 => 'Mar', 4 => 'Apr', 5 => 'Mei', 6 => 'Jun',
            7 => 'Jul', 8 => 'Agu', 9 => 'Sep', 10 => 'Okt', 11 => 'Nov', 12 => 'Des',
        ];

        $todayStr = $now->toDateString();

        return $dates->map(function (Carbon $dt) use ($records, $hariMap, $bulanMap, $todayStr, $tz) {
            $dateStr = $dt->toDateString();
            /** @var AbsenHarian|null $rec */
            $rec = $records->get($dateStr);
            $isToday = $dateStr === $todayStr;
            $label = sprintf(
                '%s, %02d %s',
                $hariMap[$dt->dayOfWeekIso] ?? '',
                $dt->day,
                $bulanMap[$dt->month] ?? ''
            );

            if ($rec) {
                $waktuMasuk = $rec->waktu_masuk ? Carbon::parse($rec->waktu_masuk)->setTimezone($tz)->format('H:i') : '-';

                return [
                    'tanggal' => $dateStr,
                    'label' => $label,
                    'jam' => $waktuMasuk,
                    'status_text' => $rec->status === 'tepat waktu' ? 'Tepat Waktu' : 'Terlambat',
                    'tone' => $rec->status === 'tepat waktu' ? 'emerald' : 'amber',
                    'is_today' => $isToday,
                ];
            }

            if ($isToday) {
                return [
                    'tanggal' => $dateStr,
                    'label' => $label,
                    'jam' => 'Proses',
                    'status_text' => 'Standby Sesi',
                    'tone' => 'today_pending',
                    'is_today' => true,
                ];
            }

            return [
                'tanggal' => $dateStr,
                'label' => $label,
                'jam' => '--:--',
                'status_text' => 'Belum Absen',
                'tone' => 'muted',
                'is_today' => false,
            ];
        })->values()->all();
    }

    /**
     * @return array<string, mixed>
     */
    protected function buildRingkasanBulanIni(int $userId, Carbon $now, string $tz): array
    {
        $startOfMonth = $now->copy()->startOfMonth();
        $endOfMonth = $now->copy()->endOfDay();

        $riwayat = AbsenHarian::query()
            ->where('user_id', $userId)
            ->whereBetween('tanggal', [$startOfMonth->toDateString(), $now->copy()->endOfMonth()->toDateString()])
            ->get();

        $liburSet = HariLibur::query()
            ->whereBetween('tanggal', [$startOfMonth->toDateString(), $endOfMonth->toDateString()])
            ->pluck('tanggal')
            ->map(fn ($d) => Carbon::parse($d)->toDateString())
            ->flip();

        $hariKerja = 0;
        $cursor = $startOfMonth->copy();
        while ($cursor->lte($endOfMonth)) {
            if ($cursor->dayOfWeekIso <= 5 && ! $liburSet->has($cursor->toDateString())) {
                $hariKerja++;
            }
            $cursor->addDay();
        }

        $totalHadir = $riwayat->count();
        $hariKerjaEfektif = max(1, max($hariKerja, $totalHadir));
        $tepatWaktu = $riwayat->where('status', 'tepat waktu')->count();
        $terlambat = $riwayat->where('status', 'terlambat')->count();
        $persentase = round(min(100, ($totalHadir / $hariKerjaEfektif) * 100), 1);

        $bulanNama = [
            1 => 'Januari', 2 => 'Februari', 3 => 'Maret', 4 => 'April',
            5 => 'Mei', 6 => 'Juni', 7 => 'Juli', 8 => 'Agustus',
            9 => 'September', 10 => 'Oktober', 11 => 'November', 12 => 'Desember',
        ][$now->month] ?? '';

        return [
            'bulan_label' => 'Bulan '.$bulanNama,
            'hari_kerja_efektif' => $hariKerjaEfektif,
            'total_hadir' => $totalHadir,
            'hadir_tepat_waktu' => $tepatWaktu,
            'terlambat' => $terlambat,
            'persentase_kehadiran' => number_format($persentase, 1, '.', ''),
        ];
    }

    /**
     * Build today's active sessions combined with active slots for monitoring.
     *
     * @return array{list: \Illuminate\Support\Collection, stats: array<string, int>}
     */
    protected function buildSesiHariIni(
        string $todayDate,
        int $todayIso,
        ?TahunAjaran $tahunAjaranAktif,
        Carbon $now,
        string $tz
    ): array {
        $sesiHariIni = Sesi::query()
            ->whereDate('tanggal', $todayDate)
            ->when($tahunAjaranAktif, function ($q) use ($tahunAjaranAktif) {
                $q->whereHas('kelas', fn ($k) => $k->where('tahun_ajaran_id', $tahunAjaranAktif->id));
            })
            ->with([
                'kelas:id,nama,tingkat',
                'jamPelajaran:id,jam_ke,mulai,selesai',
                'mapel:id,kode,nama',
                'guru:id,nama,username',
                'guruPengganti:id,nama,username',
                'kodePengganti',
            ])
            ->get();

        $existingSlotIds = $sesiHariIni->pluck('slot_id')->filter()->all();
        $existingClassJamPairs = $sesiHariIni->map(fn ($s) => $s->kelas_id.'_'.$s->jam_pelajaran_id)->all();

        $slotsHariIni = JadwalSlot::query()
            ->where('hari', $todayIso)
            ->when($tahunAjaranAktif, function ($q) use ($tahunAjaranAktif) {
                $q->whereHas('kelas', fn ($k) => $k->where('tahun_ajaran_id', $tahunAjaranAktif->id));
            })
            ->whereHas('versi', fn ($v) => $v->where('status', 'aktif'))
            ->with([
                'kelas:id,nama,tingkat',
                'jamPelajaran:id,jam_ke,mulai,selesai',
                'mapel:id,kode,nama',
                'guru:id,nama,username',
            ])
            ->get();

        $list = collect();

        foreach ($sesiHariIni as $s) {
            $jam = $s->jamPelajaran;
            $statusPelaksanaan = $this->determineStatusPelaksanaan($s->status, $jam, $todayDate, $now, $tz);
            $isDigantikan = $s->guru_pengganti_id !== null;

            $list->push([
                'id' => $s->id,
                'slot_id' => $s->slot_id,
                'source' => 'sesi',
                'tanggal' => $s->tanggal ? Carbon::parse($s->tanggal, $tz)->toDateString() : $todayDate,
                'kelas' => $s->kelas,
                'jam_pelajaran' => $jam,
                'mapel' => $s->mapel,
                'guru' => $s->guru,
                'guru_pengganti' => $s->guruPengganti,
                'is_digantikan' => $isDigantikan,
                'status_pelaksanaan' => $statusPelaksanaan,
                'status' => $s->status,
                'alasan' => $s->alasan,
            ]);
        }

        foreach ($slotsHariIni as $slot) {
            $pair = $slot->kelas_id.'_'.$slot->jam_pelajaran_id;
            if (in_array($slot->id, $existingSlotIds, true) || in_array($pair, $existingClassJamPairs, true)) {
                continue;
            }

            $jam = $slot->jamPelajaran;
            $statusPelaksanaan = $this->determineStatusPelaksanaan('terjadwal', $jam, $todayDate, $now, $tz);

            $list->push([
                'id' => null,
                'slot_id' => $slot->id,
                'source' => 'slot',
                'tanggal' => $todayDate,
                'kelas' => $slot->kelas,
                'jam_pelajaran' => $jam,
                'mapel' => $slot->mapel,
                'guru' => $slot->guru,
                'guru_pengganti' => null,
                'is_digantikan' => false,
                'status_pelaksanaan' => $statusPelaksanaan,
                'status' => 'terjadwal',
                'alasan' => null,
            ]);
        }

        $sorted = $list->sortBy([
            fn ($a, $b) => ($a['jam_pelajaran']->jam_ke ?? 0) <=> ($b['jam_pelajaran']->jam_ke ?? 0),
            fn ($a, $b) => ($a['kelas']->tingkat ?? 0) <=> ($b['kelas']->tingkat ?? 0),
            fn ($a, $b) => ($a['kelas']->nama ?? '') <=> ($b['kelas']->nama ?? ''),
        ])->values();

        $stats = [
            'total_sesi' => $sorted->count(),
            'sesi_berlangsung' => $sorted->where('status_pelaksanaan', 'berlangsung')->count(),
            'sesi_selesai' => $sorted->where('status_pelaksanaan', 'selesai')->count(),
            'sesi_terjadwal' => $sorted->where('status_pelaksanaan', 'terjadwal')->count(),
            'sesi_digantikan' => $sorted->where('is_digantikan', true)->count(),
        ];

        return [
            'list' => $sorted,
            'stats' => $stats,
        ];
    }

    /**
     * Determine real-time execution status of a session based on current time.
     */
    protected function determineStatusPelaksanaan(
        ?string $dbStatus,
        ?JamPelajaran $jam,
        string $todayDate,
        Carbon $now,
        string $tz
    ): string {
        if (in_array($dbStatus, ['dibatalkan', 'libur', 'selesai'], true)) {
            return $dbStatus;
        }

        if (! $jam || ! $jam->mulai || ! $jam->selesai) {
            return $dbStatus ?: 'terjadwal';
        }

        try {
            $mulai = Carbon::parse($todayDate.' '.$jam->mulai, $tz);
            $selesai = Carbon::parse($todayDate.' '.$jam->selesai, $tz);

            if ($now->lt($mulai)) {
                return 'terjadwal';
            }
            if ($now->between($mulai, $selesai)) {
                return 'berlangsung';
            }

            return 'selesai';
        } catch (\Throwable) {
            return $dbStatus ?: 'terjadwal';
        }
    }
}
