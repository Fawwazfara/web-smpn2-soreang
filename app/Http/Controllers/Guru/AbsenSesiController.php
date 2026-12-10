<?php

namespace App\Http\Controllers\Guru;

use App\Events\AbsenSiswaRecorded;
use App\Http\Controllers\Admin\JadwalController;
use App\Http\Controllers\Controller;
use App\Models\AbsenSiswa;
use App\Models\GuruPiket;
use App\Models\JamPelajaran;
use App\Models\Sesi;
use App\Models\TahunAjaran;
use App\Models\User;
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
        $tz = config('absensi.timezone', 'Asia/Jakarta');
        $now = Carbon::now($tz);
        $today = $now->toDateString();

        $sesiList = Sesi::with(['kelas', 'mapel', 'jamPelajaran', 'guru', 'guruPengganti'])
            ->whereDate('tanggal', $today)
            ->where(function ($q) use ($user) {
                $q->where('guru_id', $user->id)
                    ->orWhere('guru_pengganti_id', $user->id);
            })
            ->get();

        $sesiBerjalan = static::enrichSessionBlocks(
            static::mergeContiguousSessions($sesiList)
        );

        $piketMode = $this->buildPiketContext($user, $now, $today);

        return Inertia::render('Guru/AbsenSiswa/Index', [
            'sesi' => null,
            'sesiBerjalan' => $sesiBerjalan->values(),
            'piketMode' => $piketMode,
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

        $sesiBerjalan = static::enrichSessionBlocks(
            static::mergeContiguousSessions($rawSesiBerjalan)
        );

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
            $sesiPayload['sudah_diabsen'] = $activeBlock['sudah_diabsen'];
            $sesiPayload['status_waktu'] = $activeBlock['status_waktu'];
            $sesiPayload['bisa_absen'] = $activeBlock['bisa_absen'];
            $sesiPayload['status_absen'] = $activeBlock['status_absen'];
            if (empty($sesiPayload['alasan']) && !empty($activeBlock['alasan'])) {
                $sesiPayload['alasan'] = $activeBlock['alasan'];
            }
        } else {
            $jamKe = $sesi->jamPelajaran ? (int) $sesi->jamPelajaran->jam_ke : null;
            $sesiPayload['jam_ke_mulai'] = $jamKe;
            $sesiPayload['jam_ke_selesai'] = $jamKe;
            $sesiPayload['jumlah_jam'] = 1;
            $sesiPayload['sesi_ids'] = [(int) $sesi->id];
            $timing = static::resolveBlockTiming(
                $sesi->tanggal?->toDateString(),
                $sesi->jamPelajaran?->toArray()
            );
            $sesiPayload['status_waktu'] = $timing['status_waktu'];
            $sesiPayload['bisa_absen'] = $timing['bisa_absen'];
            $sesiPayload['sudah_diabsen'] = AbsenSiswa::where('sesi_id', $sesi->id)->exists();
            $sesiPayload['status_absen'] = $sesiPayload['sudah_diabsen']
                ? 'sudah_diabsen'
                : ($timing['bisa_absen']
                    ? 'bisa_mulai'
                    : ($timing['status_waktu'] === 'selesai' ? 'terlewat' : 'belum_jamnya'));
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
            'piketMode' => $this->buildPiketContext(
                $user,
                Carbon::now(config('absensi.timezone', 'Asia/Jakarta')),
                $today
            ),
            'siswas' => $siswas,
            'absenMap' => $absenMap,
            'auth' => ['user' => $user],
        ]);
    }

    public static function resolveCurrentShift(Carbon $now): string
    {
        $hariIso = (int) $now->dayOfWeekIso;
        $siangStart = JamPelajaran::query()
            ->where('sesi', 'siang')
            ->where(fn ($q) => $q->where('hari', $hariIso)->orWhereNull('hari'))
            ->min('mulai');

        if (! $siangStart) {
            $siangStart = JamPelajaran::query()->where('sesi', 'siang')->min('mulai');
        }

        $cutoff = $siangStart ? min((string) $siangStart, '12:00:00') : '12:00:00';

        return $now->format('H:i:s') >= $cutoff ? 'siang' : 'pagi';
    }

    /**
     * @return array<string, mixed>
     */
    protected function buildPiketContext(User $user, Carbon $now, string $today): array
    {
        $shift = static::resolveCurrentShift($now);
        $shiftLabel = $shift === 'siang' ? 'Siang' : 'Pagi';

        if ($user->role !== 'guru') {
            return [
                'active' => false,
                'shift' => $shift,
                'shift_label' => $shiftLabel,
                'has_piket_today' => false,
                'titipan_terkunci' => [],
                'kelas_terkunci' => [],
            ];
        }

        $taAktifId = TahunAjaran::query()->where('aktif', true)->value('id');
        $piketRowsToday = GuruPiket::query()
            ->where('user_id', $user->id)
            ->where('hari', (int) $now->dayOfWeekIso)
            ->when($taAktifId, fn ($q) => $q->where('tahun_ajaran_id', $taAktifId))
            ->get(['id', 'sesi']);

        $isShiftActive = $piketRowsToday->contains(
            fn (GuruPiket $gp) => ($gp->sesi ?? 'pagi') === $shift
        );

        if (! $isShiftActive) {
            return [
                'active' => false,
                'shift' => $shift,
                'shift_label' => $shiftLabel,
                'has_piket_today' => $piketRowsToday->isNotEmpty(),
                'titipan_terkunci' => [],
                'kelas_terkunci' => [],
            ];
        }

        $semuaSesiHariIni = Sesi::with([
            'kelas',
            'mapel',
            'jamPelajaran',
            'guru:id,nama,username',
            'guruPengganti:id,nama,username',
            'kodePengganti' => fn ($q) => $q->where('status', 'aktif')
                ->where('berlaku_sampai', '>', $now)
                ->latest(),
        ])
            ->whereDate('tanggal', $today)
            ->get();

        $allBlocks = static::enrichSessionBlocks(
            static::mergeContiguousSessions($semuaSesiHariIni)
        );

        $titipanTerkunci = [];
        $kelasTerkunci = [];

        foreach ($allBlocks as $block) {
            $kodeInfo = $block['active_kode'] ?? null;
            unset($block['active_kode']);

            $isClaimedByMe = (int) ($block['guru_pengganti_id'] ?? 0) === (int) $user->id;
            if ($isClaimedByMe) {
                continue;
            }

            $isOtherTeacher = (int) ($block['guru_id'] ?? 0) !== (int) $user->id;
            $hasOpenKode = empty($block['guru_pengganti_id']) && $kodeInfo !== null;

            if ($isOtherTeacher && $hasOpenKode) {
                $block['has_active_kode'] = true;
                $block['kode_sesi_id'] = $kodeInfo['sesi_id'] ?? $block['id'];
                $block['kode_berlaku_sampai'] = $kodeInfo['berlaku_sampai'] ?? null;
                $titipanTerkunci[] = $block;
            } else {
                $block['bisa_absen'] = false;
                $kelasTerkunci[] = $block;
            }
        }

        return [
            'active' => true,
            'shift' => $shift,
            'shift_label' => $shiftLabel,
            'has_piket_today' => true,
            'titipan_terkunci' => array_values($titipanTerkunci),
            'kelas_terkunci' => array_values($kelasTerkunci),
        ];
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
                        'sesi_id' => (int) $s->id,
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

    /**
     * Attach attendance status (`sudah_diabsen`, `status_waktu`, `bisa_absen`, `status_absen`) to merged blocks.
     *
     * @return Collection<int, array<string, mixed>>
     */
    public static function enrichSessionBlocks(Collection $blocks): Collection
    {
        if ($blocks->isEmpty()) {
            return $blocks;
        }

        $allSesiIds = $blocks
            ->flatMap(fn (array $block) => $block['sesi_ids'] ?? [$block['id']])
            ->map(fn ($id) => (int) $id)
            ->unique()
            ->values()
            ->all();

        $recordedLookup = array_flip(
            AbsenSiswa::whereIn('sesi_id', $allSesiIds)
                ->distinct()
                ->pluck('sesi_id')
                ->map(fn ($id) => (int) $id)
                ->all()
        );

        $tz = config('absensi.timezone', 'Asia/Jakarta');
        $now = Carbon::now($tz);

        return $blocks->map(function (array $block) use ($recordedLookup, $tz, $now) {
            $sesiIds = $block['sesi_ids'] ?? [$block['id']];
            $sudahDiabsen = false;
            foreach ($sesiIds as $sid) {
                if (isset($recordedLookup[(int) $sid])) {
                    $sudahDiabsen = true;
                    break;
                }
            }

            $timing = static::resolveBlockTiming(
                $block['tanggal'] ?? null,
                $block['jam_pelajaran'] ?? null,
                $tz,
                $now
            );

            $statusAbsen = $sudahDiabsen
                ? 'sudah_diabsen'
                : ($timing['bisa_absen']
                    ? 'bisa_mulai'
                    : ($timing['status_waktu'] === 'selesai' ? 'terlewat' : 'belum_jamnya'));

            $block['sudah_diabsen'] = $sudahDiabsen;
            $block['status_waktu'] = $timing['status_waktu'];
            $block['bisa_absen'] = $timing['bisa_absen'];
            $block['status_absen'] = $statusAbsen;

            return $block;
        })->values();
    }

    /**
     * Determine whether a teaching block has started, is ongoing, or has ended.
     *
     * @return array{status_waktu: string, bisa_absen: bool}
     */
    public static function resolveBlockTiming(
        ?string $tanggal,
        ?array $jam,
        ?string $tz = null,
        ?Carbon $now = null
    ): array {
        $tz = $tz ?? config('absensi.timezone', 'Asia/Jakarta');
        $now = $now ?? Carbon::now($tz);

        $mulai = $jam['mulai'] ?? ($jam['waktu_mulai'] ?? null);
        $selesai = $jam['selesai'] ?? ($jam['waktu_selesai'] ?? null);

        if (!$tanggal || !$mulai) {
            return ['status_waktu' => 'sedang_berlangsung', 'bisa_absen' => true];
        }

        $startAt = Carbon::parse("{$tanggal} {$mulai}", $tz);
        $endAt = $selesai
            ? Carbon::parse("{$tanggal} {$selesai}", $tz)
            : $startAt->copy()->addMinutes(45);

        if ($now->lt($startAt)) {
            return ['status_waktu' => 'belum_mulai', 'bisa_absen' => false];
        }

        if ($now->lte($endAt)) {
            return ['status_waktu' => 'sedang_berlangsung', 'bisa_absen' => true];
        }

        return ['status_waktu' => 'selesai', 'bisa_absen' => false];
    }

    public function store(Request $request, Sesi $sesi)
    {
        $user = $request->user();
        $this->authorize($user, $sesi);

        $sesi->loadMissing('jamPelajaran');
        $tanggalStr = $sesi->tanggal?->toDateString()
            ?? Carbon::now(config('absensi.timezone', 'Asia/Jakarta'))->toDateString();

        $sameDaySessions = Sesi::with('jamPelajaran')
            ->whereDate('tanggal', $tanggalStr)
            ->where('kelas_id', $sesi->kelas_id)
            ->where('mapel_id', $sesi->mapel_id)
            ->where('guru_id', $sesi->guru_id)
            ->get();

        $activeBlock = static::mergeContiguousSessions($sameDaySessions)
            ->first(fn (array $block) => in_array((int) $sesi->id, $block['sesi_ids'] ?? [], true));

        $timing = static::resolveBlockTiming(
            $tanggalStr,
            $activeBlock['jam_pelajaran'] ?? $sesi->jamPelajaran?->toArray()
        );

        if (!$timing['bisa_absen']) {
            $msg = $timing['status_waktu'] === 'belum_mulai'
                ? 'Presensi belum dapat disimpan karena jadwal kelas ini belum dimulai.'
                : 'Presensi tidak dapat disimpan karena jam jadwal kelas ini telah berakhir.';

            return back()->withErrors([
                'sesi' => $msg,
            ]);
        }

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

