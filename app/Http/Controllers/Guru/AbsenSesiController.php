<?php

namespace App\Http\Controllers\Guru;

use App\Events\AbsenSiswaRecorded;
use App\Http\Controllers\Admin\JadwalController;
use App\Http\Controllers\Controller;
use App\Models\AbsenSiswa;
use App\Models\Sesi;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;
use Inertia\Inertia;

class AbsenSesiController extends Controller
{
    public function index(Request $request)
    {
        JadwalController::ensureTodaySessionsGenerated();

        $user = $request->user();
        $today = Carbon::now(config('absensi.timezone', 'Asia/Jakarta'))->toDateString();

        $sesiList = Sesi::with(['kelas', 'mapel', 'jamPelajaran'])
            ->whereDate('tanggal', $today)
            ->where(function ($q) use ($user) {
                $q->where('guru_id', $user->id)
                    ->orWhere('guru_pengganti_id', $user->id);
            })
            ->get();

        $firstBlock = static::mergeContiguousSessions($sesiList)->first();

        if ($firstBlock) {
            return redirect()->route('guru.absen-sesi.show', $firstBlock['id']);
        }

        return Inertia::render('Guru/AbsenSiswa/Index', [
            'sesi' => null,
            'sesiBerjalan' => [],
            'siswas' => [],
            'absenMap' => [],
            'auth' => ['user' => $user],
        ]);
    }

    public function show(Request $request, Sesi $sesi)
    {
        $user = $request->user();
        $this->authorize($user, $sesi);

        $sesi->load(['kelas', 'mapel', 'jamPelajaran', 'guru', 'guruPengganti']);

        $today = $sesi->tanggal?->toDateString()
            ?? Carbon::now(config('absensi.timezone', 'Asia/Jakarta'))->toDateString();

        $rawSesiBerjalan = Sesi::with(['kelas', 'mapel', 'jamPelajaran'])
            ->whereDate('tanggal', $today)
            ->where(function ($q) use ($user) {
                $q->where('guru_id', $user->id)
                    ->orWhere('guru_pengganti_id', $user->id);
            })
            ->get();

        $sesiBerjalan = static::mergeContiguousSessions($rawSesiBerjalan);

        $activeBlock = $sesiBerjalan->first(
            fn (array $block) => in_array((int) $sesi->id, $block['sesi_ids'] ?? [], true)
        );

        $sesiPayload = $sesi->toArray();
        if ($activeBlock) {
            $sesiPayload['id'] = $activeBlock['id'];
            $sesiPayload['jam_pelajaran'] = $activeBlock['jam_pelajaran'];
            $sesiPayload['jam_ke_mulai'] = $activeBlock['jam_ke_mulai'];
            $sesiPayload['jam_ke_selesai'] = $activeBlock['jam_ke_selesai'];
            $sesiPayload['jumlah_jam'] = $activeBlock['jumlah_jam'];
            $sesiPayload['sesi_ids'] = $activeBlock['sesi_ids'];
            if (empty($sesiPayload['alasan']) && !empty($activeBlock['alasan'])) {
                $sesiPayload['alasan'] = $activeBlock['alasan'];
            }
        } else {
            $jamKe = $sesi->jamPelajaran ? (int) $sesi->jamPelajaran->jam_ke : null;
            $sesiPayload['jam_ke_mulai'] = $jamKe;
            $sesiPayload['jam_ke_selesai'] = $jamKe;
            $sesiPayload['jumlah_jam'] = 1;
            $sesiPayload['sesi_ids'] = [(int) $sesi->id];
        }

        $siswas = $sesi->kelas
            ? $sesi->kelas->siswa()->where('aktif', true)->orderBy('nama')->get()
            : collect();

        $targetSesiId = $activeBlock['id'] ?? $sesi->id;
        $absenMap = AbsenSiswa::where('sesi_id', $targetSesiId)
            ->get()
            ->keyBy('siswa_id');

        if ($absenMap->isEmpty() && $activeBlock && count($activeBlock['sesi_ids'] ?? []) > 1) {
            foreach ($activeBlock['sesi_ids'] as $candidateSesiId) {
                if ((int) $candidateSesiId === (int) $targetSesiId) {
                    continue;
                }
                $candidateMap = AbsenSiswa::where('sesi_id', $candidateSesiId)
                    ->get()
                    ->keyBy('siswa_id');
                if ($candidateMap->isNotEmpty()) {
                    $absenMap = $candidateMap;
                    break;
                }
            }
        }

        return Inertia::render('Guru/AbsenSiswa/Index', [
            'sesi' => $sesiPayload,
            'sesiBerjalan' => $sesiBerjalan->values(),
            'siswas' => $siswas,
            'absenMap' => $absenMap,
            'auth' => ['user' => $user],
        ]);
    }

    /**
     * Merge consecutive teaching sessions of the same class, subject, teacher, and shift into one block.
     *
     * @return Collection<int, array<string, mixed>>
     */
    public static function mergeContiguousSessions(Collection $sessions): Collection
    {
        $sorted = $sessions->sortBy([
            fn ($a, $b) => ($a->tanggal?->toDateString() ?? '') <=> ($b->tanggal?->toDateString() ?? ''),
            fn ($a, $b) => ($a->jamPelajaran?->sesi ?? '') <=> ($b->jamPelajaran?->sesi ?? ''),
            fn ($a, $b) => ($a->jamPelajaran?->jam_ke ?? 0) <=> ($b->jamPelajaran?->jam_ke ?? 0),
            ['id', 'asc'],
        ])->values();

        $blocks = [];
        $lastIndexByKey = [];

        foreach ($sorted as $s) {
            $tanggalStr = $s->tanggal?->toDateString() ?? '';
            $jam = $s->jamPelajaran;
            $jamKe = $jam ? (int) $jam->jam_ke : null;
            $sesiWaktu = $jam?->sesi ?? 'pagi';
            $penggantiKey = $s->guru_pengganti_id ? (string) $s->guru_pengganti_id : 'none';
            $groupKey = "{$tanggalStr}|{$s->kelas_id}|{$s->mapel_id}|{$s->guru_id}|{$penggantiKey}|{$sesiWaktu}";

            $activeKode = null;
            if ($s->relationLoaded('kodePengganti')) {
                $firstKode = $s->kodePengganti->first();
                if ($firstKode) {
                    $activeKode = [
                        'kode' => $firstKode->kode,
                        'berlaku_sampai' => $firstKode->berlaku_sampai->toIso8601String(),
                    ];
                }
            }

            $prevIndex = $lastIndexByKey[$groupKey] ?? null;
            $canMerge = $prevIndex !== null
                && $jamKe !== null
                && $blocks[$prevIndex]['jam_ke_selesai'] !== null
                && $jamKe === ((int) $blocks[$prevIndex]['jam_ke_selesai'] + 1);

            if ($canMerge) {
                $blocks[$prevIndex]['jam_ke_selesai'] = $jamKe;
                $blocks[$prevIndex]['jumlah_jam'] += 1;
                $blocks[$prevIndex]['sesi_ids'][] = (int) $s->id;

                if ($jam && isset($blocks[$prevIndex]['jam_pelajaran'])) {
                    $blocks[$prevIndex]['jam_pelajaran']['selesai'] = $jam->selesai;
                }

                if (($blocks[$prevIndex]['active_kode'] ?? null) === null && $activeKode !== null) {
                    $blocks[$prevIndex]['active_kode'] = $activeKode;
                }

                if (empty($blocks[$prevIndex]['alasan']) && !empty($s->alasan)) {
                    $blocks[$prevIndex]['alasan'] = $s->alasan;
                }

                continue;
            }

            $item = $s->toArray();
            $item['tanggal'] = $tanggalStr;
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
            $item['sesi_ids'] = [(int) $s->id];
            if ($s->relationLoaded('kodePengganti')) {
                $item['active_kode'] = $activeKode;
            }

            $blocks[] = $item;
            $lastIndexByKey[$groupKey] = count($blocks) - 1;
        }

        return collect($blocks)->values();
    }

    public function store(Request $request, Sesi $sesi)
    {
        $user = $request->user();
        $this->authorize($user, $sesi);

        $validated = $request->validate([
            'absen' => ['required', 'array'],
            'absen.*.siswa_id' => ['required', 'integer', 'exists:siswa,id'],
            'absen.*.status' => ['required', 'in:H,S,I,A'],
            'absen.*.catatan' => ['nullable', 'string', 'max:500'],
            'jurnal_kbm' => ['nullable', 'string', 'max:2000'],
        ]);

        foreach ($validated['absen'] as $item) {
            $existing = AbsenSiswa::where('sesi_id', $sesi->id)
                ->where('siswa_id', $item['siswa_id'])
                ->first();

            $konfirmasiToken = null;
            $tokenBerlakuSampai = null;
            $statusKonfirmasi = 'tidak perlu';

            if (in_array($item['status'], ['A', 'S', 'I'])) {
                if ($existing && $existing->konfirmasi_token && $existing->token_berlaku_sampai?->isFuture()) {
                    $konfirmasiToken = $existing->konfirmasi_token;
                    $tokenBerlakuSampai = $existing->token_berlaku_sampai;
                    $statusKonfirmasi = $existing->status_konfirmasi ?? 'menunggu';
                } else {
                    $konfirmasiToken = Str::random(32);
                    $tokenBerlakuSampai = now()->addDays(7);
                    $statusKonfirmasi = 'menunggu';
                }
            }

            $absenSiswa = AbsenSiswa::updateOrCreate(
                ['sesi_id' => $sesi->id, 'siswa_id' => $item['siswa_id']],
                [
                    'status' => $item['status'],
                    'catatan' => $item['catatan'] ?? null,
                    'dicatat_oleh' => $user->id,
                    'waktu' => now(),
                    'konfirmasi_token' => $konfirmasiToken,
                    'token_berlaku_sampai' => $tokenBerlakuSampai,
                    'status_konfirmasi' => $statusKonfirmasi,
                ]
            );

            if (in_array($item['status'], ['A', 'S', 'I'])) {
                event(new AbsenSiswaRecorded($absenSiswa, $user->id));
            }
        }

        if (isset($validated['jurnal_kbm'])) {
            $sesi->update(['alasan' => $validated['jurnal_kbm']]);
        }

        return back()->with('success', 'Presensi berhasil disimpan.');
    }

    private function authorize($user, Sesi $sesi): void
    {
        $isAdmin = $user->role === 'admin';
        $isGuru = $user->id === $sesi->guru_id;
        $isPengganti = $user->id === $sesi->guru_pengganti_id;

        if (!$isAdmin && !$isGuru && !$isPengganti) {
            abort(403, 'Anda tidak berwenang mengisi presensi sesi ini.');
        }
    }
}

