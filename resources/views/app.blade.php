<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
        <meta name="theme-color" content="#143823">
        <meta name="mobile-web-app-capable" content="yes">
        <meta name="apple-mobile-web-app-capable" content="yes">
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
        <meta name="apple-mobile-web-app-title" content="Absen SMPN 2">
        <link rel="manifest" href="/manifest.json">
        <link rel="icon" type="image/x-icon" href="/favicon.ico">
        <link rel="icon" type="image/png" sizes="192x192" href="/icon-192x192.png">
        <link rel="apple-touch-icon" href="/icon-192x192.png">

        <title inertia>{{ config('app.name', 'SiSADA - SMP Negeri 2 Soreang') }}</title>
        @php
            $isPublicSeo = request()->routeIs(['welcome', 'profil', 'berita', 'galeri', 'kontak']);
            $seoDefaults = match (true) {
                request()->routeIs('profil') => [
                    'title' => 'Profil Sekolah - SMP Negeri 2 Soreang',
                    'description' => 'Mengenal visi, misi, sejarah, fasilitas, dan kepemimpinan SMP Negeri 2 Soreang Kabupaten Bandung (Akreditasi A, NPSN 20206128).',
                ],
                request()->routeIs('berita') => [
                    'title' => 'Berita & Pengumuman - SMP Negeri 2 Soreang',
                    'description' => 'Kabar prestasi siswa, pengumuman resmi, dan agenda akademik terbaru SMP Negeri 2 Soreang Kabupaten Bandung.',
                ],
                request()->routeIs('galeri') => [
                    'title' => 'Galeri Dokumentasi & Prestasi - SMP Negeri 2 Soreang',
                    'description' => 'Dokumentasi kegiatan belajar mengajar, sarana prasarana, ekstrakurikuler, dan prestasi SMP Negeri 2 Soreang.',
                ],
                request()->routeIs('kontak') => [
                    'title' => 'Kontak & Layanan Tata Usaha - SMP Negeri 2 Soreang',
                    'description' => 'Alamat resmi, jam layanan tata usaha, dan kontak informasi SMP Negeri 2 Soreang Kabupaten Bandung.',
                ],
                default => [
                    'title' => 'SMP Negeri 2 Soreang - Portal Resmi & SiSADA Presensi Digital',
                    'description' => 'Portal Resmi Informasi, Layanan Pendidikan & Presensi Digital Terpadu (SiSADA) SMP Negeri 2 Soreang Kabupaten Bandung.',
                ],
            };
            $canonicalUrl = url()->current();
            $ogImage = asset('images/logo-smpn2-soreang.png');
        @endphp
        @if ($isPublicSeo)
            <meta name="robots" content="index, follow, max-image-preview:large" />
            <meta name="description" content="{{ $seoDefaults['description'] }}" inertia="description" />
            <meta name="keywords" content="SMPN 2 Soreang, SMP Negeri 2 Soreang, SiSADA SMPN 2 Soreang, Absen SMPN 2 Soreang, Sekolah Soreang Bandung, NPSN 20206128" />
            <link rel="canonical" href="{{ $canonicalUrl }}" />
            <meta property="og:type" content="website" />
            <meta property="og:locale" content="id_ID" />
            <meta property="og:site_name" content="SMP Negeri 2 Soreang" />
            <meta property="og:title" content="{{ $seoDefaults['title'] }}" inertia="og:title" />
            <meta property="og:description" content="{{ $seoDefaults['description'] }}" inertia="og:description" />
            <meta property="og:url" content="{{ $canonicalUrl }}" inertia="og:url" />
            <meta property="og:image" content="{{ $ogImage }}" />
            <meta name="twitter:card" content="summary_large_image" />
            <meta name="twitter:title" content="{{ $seoDefaults['title'] }}" />
            <meta name="twitter:description" content="{{ $seoDefaults['description'] }}" />
            <meta name="twitter:image" content="{{ $ogImage }}" />
            <script type="application/ld+json">{!! json_encode([
                '@context' => 'https://schema.org',
                '@type' => 'School',
                'name' => 'SMP Negeri 2 Soreang',
                'alternateName' => ['SMPN 2 Soreang', 'SiSADA SMPN 2 Soreang'],
                'url' => url('/'),
                'logo' => $ogImage,
                'description' => 'Portal Resmi Informasi, Layanan Pendidikan & Presensi Digital Terpadu SMP Negeri 2 Soreang Kabupaten Bandung (Akreditasi A, NPSN 20206128).',
                'address' => [
                    '@type' => 'PostalAddress',
                    'streetAddress' => 'Jl. Soreang Raya No. 42, Soreang',
                    'addressLocality' => 'Soreang',
                    'addressRegion' => 'Jawa Barat',
                    'postalCode' => '40911',
                    'addressCountry' => 'ID',
                ],
            ], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) !!}</script>
        @else
            <meta name="robots" content="noindex, nofollow" />
        @endif

        <!-- Fonts -->
        <link href="https://fonts.bunny.net/css?family=figtree:400,500,600&display=swap" rel="stylesheet" />
        <link rel="preconnect" href="https://fonts.googleapis.com">
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
        <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
        <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200" rel="stylesheet">

        <!-- Scripts -->
        @routes
        @viteReactRefresh
        @vite(['resources/js/app.jsx', "resources/js/Pages/{$page['component']}.jsx"])
        @inertiaHead
    </head>
    <body class="font-sans antialiased bg-[#CFD9F0] text-[#111C2D]">
        @inertia
        <script>
            if ('serviceWorker' in navigator) {
                window.addEventListener('load', function () {
                    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(function () {});
                });
            }
        </script>
    </body>
</html>
