<?php

namespace Tests\Feature;

use App\Models\LandingGuru;
use App\Models\LandingMedia;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\File;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class LandingPageCmsTest extends TestCase
{
    use RefreshDatabase;

    private function tinyPngUpload(string $name = 'sample.png'): UploadedFile
    {
        $png = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==');

        return UploadedFile::fake()->createWithContent($name, $png);
    }

    public function test_public_landing_pages_include_seo_meta_json_ld_and_sitemap(): void
    {
        $response = $this->get(route('welcome'));
        $response->assertStatus(200);
        $response->assertSee('index, follow', false);
        $response->assertSee('og:title', false);
        $response->assertSee('rel="canonical"', false);
        $response->assertSee('application/ld+json', false);
        $response->assertSee('SMP Negeri 2 Soreang', false);

        $loginResponse = $this->get(route('login'));
        $loginResponse->assertStatus(200);
        $loginResponse->assertSee('noindex, nofollow', false);

        $sitemapResponse = $this->get(route('sitemap'));
        $sitemapResponse->assertStatus(200);
        $sitemapResponse->assertHeader('Content-Type', 'application/xml; charset=UTF-8');
        $sitemapResponse->assertSee('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', false);
        $sitemapResponse->assertSee(route('profil'), false);
    }

    public function test_non_admin_cannot_access_landing_page_cms(): void
    {
        $guru = User::factory()->create(['role' => 'guru', 'aktif' => true]);

        $this->actingAs($guru)
            ->get(route('admin.landing-page.index'))
            ->assertStatus(403);
    }

    public function test_admin_can_manage_landing_media_and_guru_displayed_publicly(): void
    {
        $admin = User::factory()->create(['role' => 'admin', 'aktif' => true]);
        $createdPaths = [];

        try {
            $this->actingAs($admin)
                ->post(route('admin.landing-page.media.store'), [
                    'section' => 'galeri',
                    'judul' => 'Lab Sains Terpadu',
                    'kategori' => 'Fasilitas',
                    'deskripsi' => 'Laboratorium lengkap SMPN 2 Soreang',
                    'gambar' => $this->tinyPngUpload('lab.png'),
                    'urutan' => 1,
                    'aktif' => true,
                ])
                ->assertRedirect(route('admin.landing-page.index'));

            $media = LandingMedia::firstOrFail();
            $createdPaths[] = public_path(ltrim($media->gambar_path, '/'));

            $this->actingAs($admin)
                ->post(route('admin.landing-page.guru.store'), [
                    'nama' => 'Dra. Siti Rahmawati',
                    'jabatan_mapel' => 'Guru Matematika',
                    'foto' => $this->tinyPngUpload('guru.png'),
                    'urutan' => 1,
                    'aktif' => true,
                ])
                ->assertRedirect(route('admin.landing-page.index'));

            $guru = LandingGuru::firstOrFail();
            $createdPaths[] = public_path(ltrim($guru->foto_path, '/'));

            $this->get(route('welcome'))
                ->assertStatus(200)
                ->assertInertia(fn (Assert $page) => $page
                    ->component('Welcome')
                    ->has('galeriMedia', 1)
                    ->where('galeriMedia.0.judul', 'Lab Sains Terpadu')
                    ->has('guruList', 1)
                    ->where('guruList.0.nama', 'Dra. Siti Rahmawati')
                );

            // Verifikasi route fallback /uploads/{path} untuk cPanel root deploy
            $this->get($media->gambar_path)->assertStatus(200);
            $this->get($guru->foto_path)->assertStatus(200);
            $this->get('/uploads/../.env')->assertStatus(404);
            $this->get('/uploads/unknown/file.png')->assertStatus(404);
        } finally {
            foreach ($createdPaths as $path) {
                if (File::exists($path)) {
                    File::delete($path);
                }
            }
        }
    }

    public function test_admin_can_manage_kepsek_photo_and_profile_displayed_on_welcome_and_profil(): void
    {
        $admin = User::factory()->create(['role' => 'admin', 'aktif' => true]);
        $createdPaths = [];

        try {
            $this->actingAs($admin)
                ->post(route('admin.landing-page.media.store'), [
                    'section' => 'kepsek',
                    'judul' => 'H. Dedi Supriatna, M.Pd.',
                    'kategori' => 'Kepala Sekolah SMPN 2 Soreang | NIP. 19700101',
                    'deskripsi' => 'Disiplin dan integritas adalah fondasi pendidikan bermutu.',
                    'gambar' => $this->tinyPngUpload('kepsek.png'),
                    'urutan' => 1,
                    'aktif' => true,
                ])
                ->assertRedirect(route('admin.landing-page.index'));

            $kepsek = LandingMedia::where('section', 'kepsek')->firstOrFail();
            $createdPaths[] = public_path(ltrim($kepsek->gambar_path, '/'));
            $this->assertStringStartsWith('/uploads/kepsek/', $kepsek->gambar_path);

            $this->get(route('welcome'))
                ->assertStatus(200)
                ->assertInertia(fn (Assert $page) => $page
                    ->component('Welcome')
                    ->where('kepsekMedia.judul', 'H. Dedi Supriatna, M.Pd.')
                    ->where('kepsekMedia.kategori', 'Kepala Sekolah SMPN 2 Soreang | NIP. 19700101')
                    ->where('kepsekMedia.gambar_path', $kepsek->gambar_path)
                );

            $this->get(route('profil'))
                ->assertStatus(200)
                ->assertInertia(fn (Assert $page) => $page
                    ->component('Profil')
                    ->where('kepsekMedia.judul', 'H. Dedi Supriatna, M.Pd.')
                    ->where('kepsekMedia.gambar_path', $kepsek->gambar_path)
                );

            $this->get($kepsek->gambar_path)->assertStatus(200);
        } finally {
            foreach ($createdPaths as $path) {
                if (File::exists($path)) {
                    File::delete($path);
                }
            }
        }
    }
}

