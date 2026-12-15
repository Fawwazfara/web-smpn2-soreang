<?php

namespace App\Http\Controllers;

use App\Models\LandingGuru;
use App\Models\LandingMedia;
use App\Models\Pengumuman;
use Illuminate\Foundation\Application;
use Illuminate\Http\Request;
use Illuminate\Http\Response as HttpResponse;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use Inertia\Response;

class LandingPageController extends Controller
{
    /**
     * Display the public landing page (Beranda) for SMPN 2 Soreang.
     * Shows brief summary of sections + at most 4 pinned news (unpinned only fills if pinned < 4).
     */
    public function index(): Response
    {
        // 1. Prioritize pinned articles (up to 4)
        $pinned = Pengumuman::query()
            ->where('status', 'terbit')
            ->where('is_pinned', true)
            ->with('dibuatOleh:id,nama')
            ->orderByDesc('pinned_at')
            ->orderByDesc('tanggal')
            ->orderByDesc('id')
            ->limit(4)
            ->get();

        // 2. If pinned articles are less than 4, fill remaining slots with latest unpinned articles
        $remainingSlots = 4 - $pinned->count();
        $unpinned = collect();

        if ($remainingSlots > 0) {
            $unpinned = Pengumuman::query()
                ->where('status', 'terbit')
                ->where('is_pinned', false)
                ->with('dibuatOleh:id,nama')
                ->orderByDesc('tanggal')
                ->orderByDesc('id')
                ->limit($remainingSlots)
                ->get();
        }

        $berita = $pinned->concat($unpinned);

        $heroMedia = LandingMedia::query()
            ->where('section', 'hero')
            ->where('aktif', true)
            ->orderBy('urutan')
            ->orderBy('id')
            ->get();

        $galeriMedia = LandingMedia::query()
            ->where('section', 'galeri')
            ->where('aktif', true)
            ->orderBy('urutan')
            ->orderBy('id')
            ->get();

        $kepsekMedia = LandingMedia::query()
            ->where('section', 'kepsek')
            ->where('aktif', true)
            ->orderBy('urutan')
            ->orderBy('id')
            ->first();

        $guruList = LandingGuru::query()
            ->where('aktif', true)
            ->orderBy('urutan')
            ->orderBy('id')
            ->get();

        return Inertia::render('Welcome', [
            'berita' => $berita,
            'heroMedia' => $heroMedia,
            'galeriMedia' => $galeriMedia,
            'kepsekMedia' => $kepsekMedia,
            'guruList' => $guruList,
            'canLogin' => Route::has('login'),
            'laravelVersion' => Application::VERSION,
            'phpVersion' => PHP_VERSION,
        ]);
    }

    /**
     * Display full School Profile page (Profil).
     */
    public function profil(): Response
    {
        $kepsekMedia = LandingMedia::query()
            ->where('section', 'kepsek')
            ->where('aktif', true)
            ->orderBy('urutan')
            ->orderBy('id')
            ->first();

        return Inertia::render('Profil', [
            'kepsekMedia' => $kepsekMedia,
            'canLogin' => Route::has('login'),
        ]);
    }

    /**
     * Display full News & Announcements archive page (Berita).
     */
    public function berita(Request $request): Response
    {
        $query = Pengumuman::query()
            ->where('status', 'terbit')
            ->with('dibuatOleh:id,nama');

        if ($request->filled('q')) {
            $q = trim((string) $request->input('q'));
            $query->where(function ($sub) use ($q) {
                $sub->where('judul', 'like', "%{$q}%")
                    ->orWhere('ringkasan', 'like', "%{$q}%")
                    ->orWhere('isi', 'like', "%{$q}%");
            });
        }

        if ($request->filled('kategori') && $request->input('kategori') !== 'Semua') {
            $query->where('kategori', $request->input('kategori'));
        }

        $berita = $query
            ->orderByDesc('is_pinned')
            ->orderByDesc('pinned_at')
            ->orderByDesc('tanggal')
            ->orderByDesc('id')
            ->get();

        return Inertia::render('Berita', [
            'berita' => $berita,
            'filters' => [
                'q' => $request->input('q', ''),
                'kategori' => $request->input('kategori', 'Semua'),
            ],
            'canLogin' => Route::has('login'),
        ]);
    }

    /**
     * Display full School Gallery page (Galeri).
     */
    public function galeri(): Response
    {
        $galeriMedia = LandingMedia::query()
            ->where('section', 'galeri')
            ->where('aktif', true)
            ->orderBy('urutan')
            ->orderBy('id')
            ->get();

        return Inertia::render('Galeri', [
            'galeriMedia' => $galeriMedia,
            'canLogin' => Route::has('login'),
        ]);
    }

    /**
     * Display full Contact & Office Services page (Kontak).
     */
    public function kontak(): Response
    {
        return Inertia::render('Kontak', [
            'canLogin' => Route::has('login'),
        ]);
    }

    /**
     * Render dynamic XML sitemap for public landing pages.
     */
    public function sitemap(): HttpResponse
    {
        $urls = [
            ['loc' => route('welcome'), 'priority' => '1.0', 'changefreq' => 'daily'],
            ['loc' => route('profil'), 'priority' => '0.8', 'changefreq' => 'monthly'],
            ['loc' => route('berita'), 'priority' => '0.9', 'changefreq' => 'daily'],
            ['loc' => route('galeri'), 'priority' => '0.8', 'changefreq' => 'weekly'],
            ['loc' => route('kontak'), 'priority' => '0.7', 'changefreq' => 'monthly'],
        ];

        $itemsXml = collect($urls)->map(function (array $item): string {
            $loc = htmlspecialchars($item['loc'], ENT_XML1);

            return "    <url>\n"
                ."        <loc>{$loc}</loc>\n"
                ."        <changefreq>{$item['changefreq']}</changefreq>\n"
                ."        <priority>{$item['priority']}</priority>\n"
                ."    </url>";
        })->implode("\n");

        $xml = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n"
            ."<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n"
            ."{$itemsXml}\n"
            .'</urlset>';

        return response($xml, 200, [
            'Content-Type' => 'application/xml; charset=UTF-8',
        ]);
    }
}
