<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\LandingGuru;
use App\Models\LandingMedia;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class LandingPageController extends Controller
{
    public function index(): Response
    {
        $media = LandingMedia::query()
            ->orderBy('section')
            ->orderBy('urutan')
            ->orderBy('id')
            ->get();

        $guru = LandingGuru::query()
            ->orderBy('urutan')
            ->orderBy('id')
            ->get();

        return Inertia::render('Admin/LandingPage/Index', [
            'media' => $media,
            'guru' => $guru,
            'flash' => [
                'message' => session('success'),
            ],
        ]);
    }

    public function storeMedia(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'section' => ['required', 'in:hero,galeri,kepsek'],
            'judul' => ['required', 'string', 'max:255'],
            'kategori' => ['nullable', 'string', 'max:64'],
            'deskripsi' => ['nullable', 'string', 'max:1000'],
            'gambar' => ['required', 'image', 'max:4096'],
            'urutan' => ['nullable', 'integer', 'min:0'],
            'aktif' => ['nullable', 'boolean'],
        ]);

        $folder = $data['section'] === 'kepsek' ? 'uploads/kepsek' : 'uploads/landing';
        $data['gambar_path'] = $this->uploadFile($request->file('gambar'), $folder);
        $data['urutan'] = $data['urutan'] ?? 0;
        $data['aktif'] = $request->boolean('aktif', true);

        LandingMedia::create($data);

        return redirect()->route('admin.landing-page.index')->with('success', 'Media landing page berhasil ditambahkan.');
    }

    public function updateMedia(Request $request, LandingMedia $landingMedia): RedirectResponse
    {
        $data = $request->validate([
            'section' => ['required', 'in:hero,galeri,kepsek'],
            'judul' => ['required', 'string', 'max:255'],
            'kategori' => ['nullable', 'string', 'max:64'],
            'deskripsi' => ['nullable', 'string', 'max:1000'],
            'gambar' => ['nullable', 'image', 'max:4096'],
            'urutan' => ['nullable', 'integer', 'min:0'],
            'aktif' => ['nullable', 'boolean'],
        ]);

        if ($request->hasFile('gambar')) {
            $this->deleteLocalFile($landingMedia->gambar_path);
            $folder = $data['section'] === 'kepsek' ? 'uploads/kepsek' : 'uploads/landing';
            $data['gambar_path'] = $this->uploadFile($request->file('gambar'), $folder);
        }

        $data['urutan'] = $data['urutan'] ?? $landingMedia->urutan;
        $data['aktif'] = $request->boolean('aktif', $landingMedia->aktif);

        $landingMedia->update($data);

        return redirect()->route('admin.landing-page.index')->with('success', 'Media landing page berhasil diperbarui.');
    }

    public function destroyMedia(LandingMedia $landingMedia): RedirectResponse
    {
        $this->deleteLocalFile($landingMedia->gambar_path);
        $landingMedia->delete();

        return redirect()->route('admin.landing-page.index')->with('success', 'Media landing page berhasil dihapus.');
    }

    public function storeGuru(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'nama' => ['required', 'string', 'max:255'],
            'jabatan_mapel' => ['required', 'string', 'max:255'],
            'foto' => ['nullable', 'image', 'max:4096'],
            'urutan' => ['nullable', 'integer', 'min:0'],
            'aktif' => ['nullable', 'boolean'],
        ]);

        if ($request->hasFile('foto')) {
            $data['foto_path'] = $this->uploadFile($request->file('foto'), 'uploads/guru');
        }

        $data['urutan'] = $data['urutan'] ?? 0;
        $data['aktif'] = $request->boolean('aktif', true);

        LandingGuru::create($data);

        return redirect()->route('admin.landing-page.index')->with('success', 'Informasi guru berhasil ditambahkan.');
    }

    public function updateGuru(Request $request, LandingGuru $landingGuru): RedirectResponse
    {
        $data = $request->validate([
            'nama' => ['required', 'string', 'max:255'],
            'jabatan_mapel' => ['required', 'string', 'max:255'],
            'foto' => ['nullable', 'image', 'max:4096'],
            'urutan' => ['nullable', 'integer', 'min:0'],
            'aktif' => ['nullable', 'boolean'],
        ]);

        if ($request->hasFile('foto')) {
            $this->deleteLocalFile($landingGuru->foto_path);
            $data['foto_path'] = $this->uploadFile($request->file('foto'), 'uploads/guru');
        }

        $data['urutan'] = $data['urutan'] ?? $landingGuru->urutan;
        $data['aktif'] = $request->boolean('aktif', $landingGuru->aktif);

        $landingGuru->update($data);

        return redirect()->route('admin.landing-page.index')->with('success', 'Informasi guru berhasil diperbarui.');
    }

    public function destroyGuru(LandingGuru $landingGuru): RedirectResponse
    {
        $this->deleteLocalFile($landingGuru->foto_path);
        $landingGuru->delete();

        return redirect()->route('admin.landing-page.index')->with('success', 'Informasi guru berhasil dihapus.');
    }

    private function uploadFile($file, string $folder): string
    {
        $filename = time() . '_' . Str::slug(pathinfo($file->getClientOriginalName(), PATHINFO_FILENAME)) . '.' . $file->getClientOriginalExtension();
        $destination = public_path($folder);

        if (!File::isDirectory($destination)) {
            File::makeDirectory($destination, 0755, true, true);
        }

        $file->move($destination, $filename);

        return '/' . $folder . '/' . $filename;
    }

    private function deleteLocalFile(?string $path): void
    {
        if ($path && str_starts_with($path, '/uploads/')) {
            $fullPath = public_path(ltrim($path, '/'));
            if (File::exists($fullPath)) {
                File::delete($fullPath);
            }
        }
    }
}
