<?php

namespace App\Http\Middleware;

use App\Models\TahunAjaran;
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
                'user' => $request->user(),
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
