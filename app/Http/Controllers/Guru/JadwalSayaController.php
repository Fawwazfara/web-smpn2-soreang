<?php

namespace App\Http\Controllers\Guru;

use App\Http\Controllers\Controller;
use App\Models\GuruPiket;
use App\Models\JadwalSlot;
use App\Models\JadwalVersi;
use App\Models\Sesi;
use App\Models\TahunAjaran;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Inertia\Inertia;
use Inertia\Response;

class JadwalSayaController extends Controller
{
    /**
     * Menampilkan jadwal mengajar guru login dan kontak guru piket hari ini.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        $tz = config('absensi.timezone', 'Asia/Jakarta');
        $today = Carbon::now($tz);
        $hariIniIso = (int) $today->dayOfWeekIso; // 1 = Senin, ..., 7 = Minggu
        $tanggalHariIni = $today->toDateString();

        $tahunAjaranAktif = TahunAjaran::query()
            ->where('aktif', true)
            ->first();

        $jadwalVersiAktif = null;
        if ($tahunAjaranAktif) {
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

        // Fallback jika rentang tanggal versi tidak terikat ketat ke tanggal tahun ajaran
        if (!$jadwalVersiAktif) {
            $jadwalVersiAktif = JadwalVersi::query()
                ->where('status', 'aktif')
                ->latest('berlaku_mulai')
                ->first();
        }

        $jadwalSlots = collect();
        if ($jadwalVersiAktif) {
            $jadwalSlots = JadwalSlot::query()
                ->where('guru_id', $user->id)
                ->where('versi_id', $jadwalVersiAktif->id)
                ->with([
                    'kelas:id,nama,tingkat',
                    'mapel:id,kode,nama',
                    'jamPelajaran:id,jam_ke,mulai,selesai,sesi',
                ])
                ->get()
                ->sortBy([
                    ['hari', 'asc'],
                    fn ($a, $b) => ($a->jamPelajaran?->sesi ?? '') <=> ($b->jamPelajaran?->sesi ?? ''),
                    fn ($a, $b) => ($a->jamPelajaran?->jam_ke ?? 0) <=> ($b->jamPelajaran?->jam_ke ?? 0),
                    ['id', 'asc'],
                ])
                ->values();
        }

        $jadwalMingguan = [];
        for ($h = 1; $h <= 5; $h++) {
            $jadwalMingguan[$h] = static::mergeContiguousSlots(
                $jadwalSlots->where('hari', $h)->values()
            );
        }

        // b. jadwalHariIni: slot khusus hari ini (disertai status sesi jika sesi hari ini sudah ada)
        $sesiHariIni = Sesi::query()
            ->where('tanggal', $tanggalHariIni)
            ->where(function ($q) use ($user) {
                $q->where('guru_id', $user->id)
                    ->orWhere('guru_pengganti_id', $user->id);
            })
            ->get()
            ->keyBy('slot_id');

        $hariIniRaw = $jadwalSlots->where('hari', $hariIniIso)->map(function ($slot) use ($sesiHariIni) {
            $sesi = $sesiHariIni->get($slot->id);
            $slot->setAttribute('sesi_hari_ini', $sesi ? [
                'id' => $sesi->id,
                'status' => $sesi->status,
                'guru_pengganti_id' => $sesi->guru_pengganti_id,
                'alasan' => $sesi->alasan,
            ] : null);

            return $slot;
        })->values();

        $jadwalHariIni = static::mergeContiguousSlots($hariIniRaw);

        // Query Guru Piket Hari Ini
        $piketHariIni = collect();
        if ($tahunAjaranAktif) {
            $guruPiketList = GuruPiket::query()
                ->where('tahun_ajaran_id', $tahunAjaranAktif->id)
                ->where('hari', $hariIniIso)
                ->whereHas('user', function ($q) {
                    $q->where('aktif', true)
                        ->whereIn('role', ['guru', 'guru_piket']);
                })
                ->with(['user:id,nama,username,no_wa,role,aktif'])
                ->orderBy('sesi')
                ->get();

            $piketHariIni = $guruPiketList->map(function ($item) {
                $userPiket = $item->user;
                $rawWa = (string) ($userPiket?->no_wa ?? '');
                $cleanWa = preg_replace('/[^0-9]/', '', $rawWa);

                if (str_starts_with($cleanWa, '0')) {
                    $cleanWa = '62' . substr($cleanWa, 1);
                } elseif (str_starts_with($cleanWa, '8')) {
                    $cleanWa = '62' . $cleanWa;
                }

                return [
                    'id' => $item->id,
                    'hari' => $item->hari,
                    'sesi' => $item->sesi ?? 'pagi',
                    'user' => $userPiket ? [
                        'id' => $userPiket->id,
                        'nama' => $userPiket->nama,
                        'username' => $userPiket->username,
                        'no_wa' => $userPiket->no_wa,
                        'clean_wa' => $cleanWa,
                        'wa_link' => $cleanWa ? "https://wa.me/{$cleanWa}" : null,
                    ] : null,
                ];
            });
        }

        return Inertia::render('Guru/Jadwal/Index', [
            'jadwalMingguan' => $jadwalMingguan,
            'jadwalHariIni' => $jadwalHariIni,
            'piketHariIni' => $piketHariIni,
            'tahunAjaranAktif' => $tahunAjaranAktif,
            'hariIniIso' => $hariIniIso,
        ]);
    }

    /**
     * Merge consecutive teaching periods of the same class, subject, teacher, and shift into one block.
     *
     * @return Collection<int, array<string, mixed>>
     */
    public static function mergeContiguousSlots(Collection $slots): Collection
    {
        $sorted = $slots->sortBy([
            ['hari', 'asc'],
            fn ($a, $b) => ($a->jamPelajaran?->sesi ?? '') <=> ($b->jamPelajaran?->sesi ?? ''),
            fn ($a, $b) => ($a->jamPelajaran?->jam_ke ?? 0) <=> ($b->jamPelajaran?->jam_ke ?? 0),
            ['id', 'asc'],
        ])->values();

        $blocks = [];
        $lastIndexByKey = [];

        foreach ($sorted as $slot) {
            $jam = $slot->jamPelajaran;
            $jamKe = $jam ? (int) $jam->jam_ke : null;
            $sesiWaktu = $jam?->sesi ?? 'pagi';
            $groupKey = "{$slot->hari}|{$slot->kelas_id}|{$slot->mapel_id}|{$slot->guru_id}|{$sesiWaktu}";

            $prevIndex = $lastIndexByKey[$groupKey] ?? null;
            $canMerge = $prevIndex !== null
                && $jamKe !== null
                && $blocks[$prevIndex]['jam_ke_selesai'] !== null
                && $jamKe === ((int) $blocks[$prevIndex]['jam_ke_selesai'] + 1);

            if ($canMerge) {
                $blocks[$prevIndex]['jam_ke_selesai'] = $jamKe;
                $blocks[$prevIndex]['jumlah_jam'] += 1;
                $blocks[$prevIndex]['durasi'] = $blocks[$prevIndex]['jumlah_jam'];

                if ($jam && isset($blocks[$prevIndex]['jam_pelajaran'])) {
                    $blocks[$prevIndex]['jam_pelajaran']['selesai'] = $jam->selesai;
                }

                if (($blocks[$prevIndex]['sesi_hari_ini'] ?? null) === null && $slot->getAttribute('sesi_hari_ini')) {
                    $blocks[$prevIndex]['sesi_hari_ini'] = $slot->getAttribute('sesi_hari_ini');
                }

                continue;
            }

            $item = $slot->toArray();
            if ($slot->offsetExists('sesi_hari_ini') || array_key_exists('sesi_hari_ini', $slot->getAttributes())) {
                $item['sesi_hari_ini'] = $slot->getAttribute('sesi_hari_ini');
            }
            $item['jam_pelajaran'] = $jam ? [
                'id' => $jam->id,
                'jam_ke' => (int) $jam->jam_ke,
                'mulai' => $jam->mulai,
                'selesai' => $jam->selesai,
                'sesi' => $jam->sesi ?? 'pagi',
            ] : null;
            $item['jam_ke_mulai'] = $jamKe;
            $item['jam_ke_selesai'] = $jamKe;
            $item['jumlah_jam'] = 1;
            $item['durasi'] = 1;

            $blocks[] = $item;
            $lastIndexByKey[$groupKey] = count($blocks) - 1;
        }

        return collect($blocks)->values();
    }
}

