<?php

namespace App\Http\Controllers\Tendik;

use App\Http\Controllers\Controller;
use App\Models\AbsenHarian;
use App\Models\TahunAjaran;
use App\Models\TendikKegiatan;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class RekapTendikController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $tz = config('absensi.timezone', 'Asia/Jakarta');
        $now = Carbon::now($tz);
        $todayStr = $now->toDateString();

        $periodeInput = (string) $request->input('periode', 'harian');
        $periode = in_array($periodeInput, ['harian', 'mingguan', 'bulanan', 'rentang'], true)
            ? $periodeInput
            : 'harian';

        $tanggal = $this->resolveValidDate((string) $request->input('tanggal', $todayStr), $todayStr, $tz);
        $tanggalCarbon = Carbon::createFromFormat('Y-m-d', $tanggal, $tz);

        $bulanInput = (string) $request->input('bulan', $tanggalCarbon->format('Y-m'));
        $bulan = preg_match('/^\d{4}-(0[1-9]|1[0-2])$/', $bulanInput)
            ? $bulanInput
            : $tanggalCarbon->format('Y-m');

        if ($periode === 'harian') {
            $startCarbon = $tanggalCarbon->copy()->startOfDay();
            $endCarbon = $tanggalCarbon->copy()->endOfDay();
            $periodeLabel = 'Rekap Harian';
        } elseif ($periode === 'mingguan') {
            $startCarbon = $tanggalCarbon->copy()->startOfWeek(Carbon::MONDAY)->startOfDay();
            $endCarbon = $tanggalCarbon->copy()->endOfWeek(Carbon::SUNDAY)->endOfDay();
            $periodeLabel = 'Rekap Mingguan';
        } elseif ($periode === 'bulanan') {
            $startCarbon = Carbon::createFromFormat('Y-m-d', $bulan.'-01', $tz)->startOfMonth()->startOfDay();
            $endCarbon = $startCarbon->copy()->endOfMonth()->endOfDay();
            $periodeLabel = 'Rekap Bulanan';
        } else {
            $mulaiStr = $this->resolveValidDate((string) $request->input('tanggal_mulai', $tanggalCarbon->copy()->startOfMonth()->toDateString()), $todayStr, $tz);
            $selesaiStr = $this->resolveValidDate((string) $request->input('tanggal_selesai', $todayStr), $todayStr, $tz);
            $startCarbon = Carbon::createFromFormat('Y-m-d', $mulaiStr, $tz)->startOfDay();
            $endCarbon = Carbon::createFromFormat('Y-m-d', $selesaiStr, $tz)->endOfDay();

            if ($endCarbon->lt($startCarbon)) {
                [$startCarbon, $endCarbon] = [$endCarbon->copy()->startOfDay(), $startCarbon->copy()->endOfDay()];
            }
            $periodeLabel = 'Rekap Rentang Tanggal';
        }

        $startDate = $startCarbon->toDateString();
        $endDate = $endCarbon->toDateString();

        $canMonitorAll = in_array($user->role, ['admin', 'kepsek'], true);
        $tendikList = $canMonitorAll
            ? User::query()
                ->where('role', 'tendik')
                ->where('aktif', true)
                ->orderBy('nama')
                ->get(['id', 'nama', 'username', 'email'])
            : collect([$user->only(['id', 'nama', 'username', 'email'])]);

        $selectedTendikId = $canMonitorAll ? $request->input('tendik_id') : (string) $user->id;
        $selectedTendik = null;

        if ($canMonitorAll) {
            if ($selectedTendikId && $selectedTendikId !== 'all') {
                $targetUsers = User::query()
                    ->where('role', 'tendik')
                    ->where('id', $selectedTendikId)
                    ->get(['id', 'nama', 'username', 'email']);
                $selectedTendik = $targetUsers->first();
            } else {
                $selectedTendikId = 'all';
                $targetUsers = User::query()
                    ->where('role', 'tendik')
                    ->where('aktif', true)
                    ->orderBy('nama')
                    ->get(['id', 'nama', 'username', 'email']);
            }
        } else {
            $targetUsers = collect([$user]);
            $selectedTendik = $user;
        }

        $targetUserIds = $targetUsers->pluck('id')->all();
        $targetUsersById = $targetUsers->keyBy('id');

        $absenRecords = AbsenHarian::query()
            ->whereIn('user_id', $targetUserIds)
            ->whereDate('tanggal', '>=', $startDate)
            ->whereDate('tanggal', '<=', $endDate)
            ->orderByDesc('tanggal')
            ->get();

        $kegiatanRecords = TendikKegiatan::query()
            ->whereIn('user_id', $targetUserIds)
            ->whereDate('tanggal', '>=', $startDate)
            ->whereDate('tanggal', '<=', $endDate)
            ->orderByDesc('tanggal')
            ->orderByRaw('CASE WHEN waktu_mulai IS NULL THEN 1 ELSE 0 END')
            ->orderBy('waktu_mulai')
            ->orderBy('created_at')
            ->get();

        $absenByKey = $absenRecords->keyBy(fn (AbsenHarian $a) => $a->user_id.'|'.Carbon::parse($a->tanggal, $tz)->toDateString());
        $kegiatanByKey = $kegiatanRecords->groupBy(fn (TendikKegiatan $k) => $k->user_id.'|'.Carbon::parse($k->tanggal, $tz)->toDateString());

        $allKeys = collect();

        if ($periode === 'harian') {
            foreach ($targetUsers as $tu) {
                $allKeys->push($tu->id.'|'.$startDate);
            }
        } else {
            $allKeys = $absenByKey->keys()
                ->merge($kegiatanByKey->keys())
                ->unique()
                ->values();
        }

        $rows = $allKeys->map(function (string $key) use ($absenByKey, $kegiatanByKey, $targetUsersById, $tz) {
            [$userIdStr, $dateStr] = explode('|', $key);
            $uid = (int) $userIdStr;
            /** @var User|null $pegawai */
            $pegawai = $targetUsersById->get($uid);
            /** @var AbsenHarian|null $absen */
            $absen = $absenByKey->get($key);
            $kegiatanList = $kegiatanByKey->get($key, collect());

            $dateCarbon = Carbon::createFromFormat('Y-m-d', $dateStr, $tz);
            $waktuMasuk = $absen?->waktu_masuk ? Carbon::parse($absen->waktu_masuk)->setTimezone($tz) : null;
            $waktuPulang = $absen?->waktu_pulang ? Carbon::parse($absen->waktu_pulang)->setTimezone($tz) : null;

            return [
                'row_key' => $key,
                'tanggal' => $dateStr,
                'tanggal_label' => $this->formatTanggalLengkapIndo($dateCarbon),
                'tanggal_ringkas' => $this->formatTanggalRingkasIndo($dateCarbon),
                'user' => [
                    'id' => $pegawai?->id ?? $uid,
                    'nama' => $pegawai?->nama ?? '-',
                    'username' => $pegawai?->username ?? '-',
                ],
                'absen' => $absen ? [
                    'id' => $absen->id,
                    'jam_masuk' => $waktuMasuk ? $waktuMasuk->format('H:i').' WIB' : '-',
                    'jam_pulang' => $waktuPulang ? $waktuPulang->format('H:i').' WIB' : null,
                    'is_psw' => $absen->isPulangSebelumWaktunya($tz),
                    'status' => $absen->status,
                    'keterangan' => $absen->keterangan ?: 'Kamera Live Terverifikasi',
                    'foto_url' => $absen->foto_path ? route('absen-harian.foto', $absen->id) : null,
                ] : null,
                'kegiatan' => $kegiatanList->map(fn (TendikKegiatan $item) => [
                    'id' => $item->id,
                    'judul' => $item->judul,
                    'keterangan' => $item->keterangan,
                    'waktu_mulai' => $item->waktu_mulai ? substr((string) $item->waktu_mulai, 0, 5) : null,
                    'waktu_selesai' => $item->waktu_selesai ? substr((string) $item->waktu_selesai, 0, 5) : null,
                    'lampiran_nama' => $item->lampiran_nama,
                    'is_image' => $item->isImage(),
                    'lampiran_url' => $item->lampiran_path ? route('tendik.kegiatan.lampiran', $item->id) : null,
                ])->values()->all(),
                'jumlah_kegiatan' => $kegiatanList->count(),
            ];
        })
            ->sortBy([
                fn (array $a, array $b) => strcmp($b['tanggal'], $a['tanggal']),
                fn (array $a, array $b) => strcmp($a['user']['nama'], $b['user']['nama']),
            ])
            ->values();

        $rentangLabel = $startDate === $endDate
            ? $this->formatTanggalLengkapIndo($startCarbon)
            : $this->formatTanggalRingkasIndo($startCarbon).' s/d '.$this->formatTanggalRingkasIndo($endCarbon);

        $kepsekUser = User::query()
            ->where('role', 'kepsek')
            ->where('aktif', true)
            ->first(['id', 'nama', 'username']);

        $tahunAjaranAktif = TahunAjaran::query()
            ->where('aktif', true)
            ->first(['id', 'nama', 'semester']);

        return Inertia::render('Tendik/Rekap', [
            'rows' => $rows,
            'tendikList' => $canMonitorAll ? $tendikList : [],
            'selectedTendik' => $selectedTendik ? [
                'id' => $selectedTendik->id,
                'nama' => $selectedTendik->nama,
                'username' => $selectedTendik->username,
            ] : null,
            'canMonitorAll' => $canMonitorAll,
            'kepsek' => $kepsekUser ? [
                'id' => $kepsekUser->id,
                'nama' => $kepsekUser->nama,
                'username' => $kepsekUser->username,
            ] : null,
            'tahunAjaranAktif' => $tahunAjaranAktif,
            'filters' => [
                'periode' => $periode,
                'tanggal' => $tanggal,
                'bulan' => $bulan,
                'tanggal_mulai' => $startDate,
                'tanggal_selesai' => $endDate,
                'tendik_id' => (string) $selectedTendikId,
            ],
            'ringkasan' => [
                'periode' => $periode,
                'periode_label' => $periodeLabel,
                'rentang_label' => $rentangLabel,
                'tanggal_mulai' => $startDate,
                'tanggal_selesai' => $endDate,
                'total_tendik' => $targetUsers->count(),
                'total_hari_absen' => $absenRecords->count(),
                'tepat_waktu' => $absenRecords->where('status', 'tepat waktu')->count(),
                'terlambat' => $absenRecords->where('status', 'terlambat')->count(),
                'sudah_pulang' => $absenRecords->whereNotNull('waktu_pulang')->count(),
                'total_kegiatan' => $kegiatanRecords->count(),
                'kegiatan_berlampiran' => $kegiatanRecords->whereNotNull('lampiran_path')->count(),
                'total_hari_berkegiatan' => $kegiatanRecords->map(fn (TendikKegiatan $k) => $k->user_id.'|'.Carbon::parse($k->tanggal, $tz)->toDateString())->unique()->count(),
                'tanggal_cetak' => $this->formatTanggalCetakIndo($now),
            ],
        ]);
    }

    protected function resolveValidDate(string $input, string $fallback, string $tz): string
    {
        if (preg_match('/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/', $input)) {
            try {
                $parsed = Carbon::createFromFormat('Y-m-d', $input, $tz);
                if ($parsed && $parsed->format('Y-m-d') === $input) {
                    return $input;
                }
            } catch (\Throwable) {
                return $fallback;
            }
        }

        return $fallback;
    }

    protected function formatTanggalLengkapIndo(Carbon $dt): string
    {
        $hari = [
            1 => 'Senin', 2 => 'Selasa', 3 => 'Rabu', 4 => 'Kamis',
            5 => 'Jumat', 6 => 'Sabtu', 7 => 'Minggu',
        ][$dt->dayOfWeekIso] ?? '';

        $bulan = [
            1 => 'Januari', 2 => 'Februari', 3 => 'Maret', 4 => 'April',
            5 => 'Mei', 6 => 'Juni', 7 => 'Juli', 8 => 'Agustus',
            9 => 'September', 10 => 'Oktober', 11 => 'November', 12 => 'Desember',
        ][$dt->month] ?? '';

        return sprintf('%s, %02d %s %d', $hari, $dt->day, $bulan, $dt->year);
    }

    protected function formatTanggalRingkasIndo(Carbon $dt): string
    {
        $bulan = [
            1 => 'Jan', 2 => 'Feb', 3 => 'Mar', 4 => 'Apr', 5 => 'Mei', 6 => 'Jun',
            7 => 'Jul', 8 => 'Agu', 9 => 'Sep', 10 => 'Okt', 11 => 'Nov', 12 => 'Des',
        ][$dt->month] ?? '';

        return sprintf('%02d %s %d', $dt->day, $bulan, $dt->year);
    }

    protected function formatTanggalCetakIndo(Carbon $dt): string
    {
        $bulan = [
            1 => 'Januari', 2 => 'Februari', 3 => 'Maret', 4 => 'April',
            5 => 'Mei', 6 => 'Juni', 7 => 'Juli', 8 => 'Agustus',
            9 => 'September', 10 => 'Oktober', 11 => 'November', 12 => 'Desember',
        ][$dt->month] ?? '';

        return sprintf('%02d %s %d', $dt->day, $bulan, $dt->year);
    }
}
