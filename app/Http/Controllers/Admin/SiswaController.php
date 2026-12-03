<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreSiswaRequest;
use App\Http\Requests\UpdateSiswaRequest;
use App\Imports\SiswaImport;
use App\Models\Kelas;
use App\Models\Siswa;
use App\Models\TahunAjaran;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Maatwebsite\Excel\Facades\Excel;

class SiswaController extends Controller
{
    public function index(Request $request): Response
    {
        $query = Siswa::query()->with([
            'kelas:id,nama,tahun_ajaran_id',
            'kelas.tahunAjaran:id,nama,semester',
        ]);

        if ($search = $request->input('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('nis', 'like', "%{$search}%")
                  ->orWhere('nama', 'like', "%{$search}%");
            });
        }

        if ($kelasId = $request->input('kelas_id')) {
            $query->where('kelas_id', $kelasId);
        }

        $siswa = $query->orderBy('nama')->paginate(15)->withQueryString();

        $kelasList = Kelas::query()
            ->with('tahunAjaran:id,nama,semester,aktif')
            ->orderBy('nama')
            ->get(['id', 'nama', 'tahun_ajaran_id']);

        $tahunAjaranAktif = TahunAjaran::where('aktif', true)
            ->first(['id', 'nama', 'semester']);

        $stats = [
            'total'        => Siswa::count(),
            'aktif'        => Siswa::where('aktif', true)->count(),
            'nonaktif'     => Siswa::where('aktif', false)->count(),
            'kontak_valid' => Siswa::whereNotNull('no_hp_ortu')
                ->where('no_hp_ortu', '!=', '')
                ->count(),
        ];

        return Inertia::render('Admin/Siswa/Index', [
            'siswa'            => $siswa,
            'kelasList'        => $kelasList,
            'tahunAjaranAktif' => $tahunAjaranAktif,
            'stats'            => $stats,
            'filters'          => $request->only(['search', 'kelas_id']),
        ]);
    }

    public function store(StoreSiswaRequest $request): RedirectResponse
    {
        $data = $request->validated();
        unset($data['foto']);

        if ($request->hasFile('foto')) {
            $data['foto'] = $this->storeFoto($request->file('foto'), $data['nis']);
        }

        Siswa::create($data);

        return redirect()->route('admin.siswa.index');
    }

    public function update(UpdateSiswaRequest $request, Siswa $siswa): RedirectResponse
    {
        $data = $request->validated();
        $hapusFoto = $request->boolean('hapus_foto');
        unset($data['foto'], $data['hapus_foto']);

        if ($request->hasFile('foto')) {
            $this->deleteFotoFile($siswa->foto);
            $data['foto'] = $this->storeFoto($request->file('foto'), $data['nis']);
        } elseif ($hapusFoto) {
            $this->deleteFotoFile($siswa->foto);
            $data['foto'] = null;
        }

        $siswa->update($data);

        return redirect()->route('admin.siswa.index');
    }

    public function toggleStatus(Siswa $siswa): RedirectResponse
    {
        $siswa->update(['aktif' => ! $siswa->aktif]);

        return redirect()->route('admin.siswa.index');
    }

    public function destroy(Siswa $siswa): RedirectResponse
    {
        if ($siswa->absenSiswa()->exists()) {
            throw ValidationException::withMessages([
                'siswa' => 'Siswa tidak dapat dihapus karena sudah memiliki data absensi.',
            ]);
        }

        $this->deleteFotoFile($siswa->foto);
        $siswa->delete();

        return redirect()->route('admin.siswa.index');
    }

    private function storeFoto(\Illuminate\Http\UploadedFile $file, string $nis): string
    {
        $filename = time() . '_' . Str::slug($nis) . '.' . $file->getClientOriginalExtension();
        $destination = public_path('uploads/siswa');

        if (! File::isDirectory($destination)) {
            File::makeDirectory($destination, 0755, true, true);
        }

        $file->move($destination, $filename);

        return '/uploads/siswa/' . $filename;
    }

    private function deleteFotoFile(?string $fotoPath): void
    {
        if (! $fotoPath || ! str_starts_with($fotoPath, '/uploads/siswa/')) {
            return;
        }

        $fullPath = public_path(ltrim($fotoPath, '/'));
        if (File::exists($fullPath)) {
            File::delete($fullPath);
        }
    }

    public function import(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'kelas_id' => ['nullable', 'integer', 'exists:kelas,id'],
            'file'     => ['required', 'file', 'mimes:xlsx,xls,csv', 'max:2048'],
        ]);

        $defaultKelasId = isset($validated['kelas_id']) ? (int) $validated['kelas_id'] : null;
        $import = new SiswaImport($defaultKelasId);

        Excel::import($import, $request->file('file'));

        $imported = $import->getImportedCount();
        $skipped = $import->getSkippedCount();

        if ($imported === 0 && $skipped === 0) {
            return back()->with('error', 'File tidak berisi baris data siswa yang dapat diproses.');
        }

        if ($imported === 0 && $skipped > 0) {
            return back()
                ->with('error', "Semua {$skipped} baris gagal diimport. Periksa kembali format data pada file.")
                ->with('import_errors', $import->getErrors());
        }

        $message = "Import selesai: {$imported} siswa berhasil ditambahkan";
        if ($skipped > 0) {
            $message .= ", {$skipped} baris dilewati.";
        } else {
            $message .= '.';
        }

        return back()
            ->with('success', $message)
            ->with('import_errors', $import->getErrors());
    }
}
