<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureKepsekReadOnly
{
    /**
     * Tolak seluruh request tulis (POST, PUT, PATCH, DELETE) dari role kepsek (kecuali logout).
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (
            $user
            && $user->role === 'kepsek'
            && ! in_array($request->method(), ['GET', 'HEAD', 'OPTIONS'], true)
            && ! $request->routeIs('logout')
            && ! $request->is('logout')
        ) {
            abort(403, 'Akses ditolak: akun Kepala Sekolah hanya memiliki izin baca (Read-Only).');
        }

        return $next($request);
    }
}
