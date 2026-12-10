<?php

namespace App\Http\Middleware;

use App\Models\GuruPiket;
use App\Models\Kelas;
use App\Models\TahunAjaran;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that is loaded on the first page visit.
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determine the current asset version.
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'auth' => [
                'user' => fn () => $request->user() ? [
                    ...$request->user()->toArray(),
                    'username' => $request->user()->username,
                    'foto_profil' => $request->user()->foto_profil,
                    'foto_profil_url' => $request->user()->foto_profil
                        ? route('profile.photo.show', $request->user()->id).'?v='.md5((string) $request->user()->foto_profil)
                        : null,
                ] : null,
                'piket_duty' => function () use ($request) {
                    $user = $request->user();
                    if (! $user || $user->role !== 'guru' || ! Schema::hasTable('guru_piket') || ! Schema::hasTable('tahun_ajaran')) {
                        return ['has_schedule' => false, 'is_today' => false];
                    }

                    $taAktifId = TahunAjaran::where('aktif', true)->value('id');
                    if (! $taAktifId) {
                        return ['has_schedule' => false, 'is_today' => false];
                    }

                    $hariList = GuruPiket::query()
                        ->where('user_id', $user->id)
                        ->where('tahun_ajaran_id', $taAktifId)
                        ->pluck('hari')
                        ->map(fn ($h) => (int) $h)
                        ->all();

                    $todayIso = (int) Carbon::now(config('absensi.timezone', 'Asia/Jakarta'))->dayOfWeekIso;

                    return [
                        'has_schedule' => count($hariList) > 0,
                        'is_today' => in_array($todayIso, $hariList, true),
                    ];
                },
                'wali_kelas' => function () use ($request) {
                    $user = $request->user();
                    if (! $user || $user->role !== 'guru' || ! Schema::hasTable('kelas') || ! Schema::hasTable('tahun_ajaran')) {
                        return ['is_wali_kelas' => false, 'kelas_count' => 0];
                    }

                    $taAktifId = TahunAjaran::where('aktif', true)->value('id');
                    $count = Kelas::query()
                        ->where('wali_kelas_id', $user->id)
                        ->when($taAktifId, fn ($q) => $q->where('tahun_ajaran_id', $taAktifId))
                        ->count();

                    return [
                        'is_wali_kelas' => $count > 0,
                        'kelas_count' => $count,
                    ];
                },
            ],
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'message' => fn () => $request->session()->get('message'),
                'error' => fn () => $request->session()->get('error'),
                'status' => fn () => $request->session()->get('status'),
                'generated_kode' => fn () => $request->session()->get('generated_kode'),
                'import_errors' => fn () => $request->session()->get('import_errors'),
            ],
            'tahunAjaranAktif' => fn () => $request->user() && Schema::hasTable('tahun_ajaran')
                ? TahunAjaran::where('aktif', true)->first(['id', 'nama', 'semester'])
                : null,
        ];
    }
}
