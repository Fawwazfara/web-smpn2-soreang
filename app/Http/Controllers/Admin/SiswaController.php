<?php

namespace App\Http\Controllers\Admin;

use App\Exports\SiswaExport;
use App\Http\Controllers\Controller;
use App\Http\Requests\StoreSiswaRequest;
use App\Http\Requests\UpdateSiswaRequest;
use App\Imports\SiswaImport;
use App\Models\Kelas;
use App\Models\Siswa;
use App\Models\TahunAjaran;
use App\Services\WaliPhoneImportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Maatwebsite\Excel\Facades\Excel;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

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

        $kontakStatus = $request->input('kontak_status');
        if ($kontakStatus === 'ada') {
            $query->whereNotNull('no_hp_ortu')->where('no_hp_ortu', '!=', '');
        } elseif ($kontakStatus === 'belum') {
            $query->where(function ($q) {
                $q->whereNull('no_hp_ortu')->orWhere('no_hp_ortu', '');
            });
        }

        $siswa = $query->orderBy('nama')->paginate(15)->withQueryString();

        $kelasList = Kelas::query()
            ->with('tahunAjaran:id,nama,semester,aktif')
            ->withCount([
                'siswa as total_siswa',
                'siswa as sudah_wa' => fn ($q) => $q->whereNotNull('no_hp_ortu')->where('no_hp_ortu', '!=', ''),
            ])
            ->orderBy('tingkat')
            ->orderBy('nama')
            ->get(['id', 'nama', 'tingkat', 'tahun_ajaran_id']);

        $tahunAjaranAktif = TahunAjaran::where('aktif', true)
            ->first(['id', 'nama', 'semester']);

        $totalSiswa = Siswa::count();
        $kontakValid = Siswa::whereNotNull('no_hp_ortu')
            ->where('no_hp_ortu', '!=', '')
            ->count();

        $stats = [
            'total'        => $totalSiswa,
            'aktif'        => Siswa::where('aktif', true)->count(),
            'nonaktif'     => Siswa::where('aktif', false)->count(),
            'kontak_valid' => $kontakValid,
            'belum_kontak' => max(0, $totalSiswa - $kontakValid),
        ];

        $kelasCoverage = $kelasList->map(fn (Kelas $k) => [
            'id' => $k->id,
            'nama' => $k->nama,
            'total' => (int) $k->total_siswa,
            'sudah_wa' => (int) $k->sudah_wa,
            'belum_wa' => max(0, (int) $k->total_siswa - (int) $k->sudah_wa),
        ])->values();

        return Inertia::render('Admin/Siswa/Index', [
            'siswa'            => $siswa,
            'kelasList'        => $kelasList,
            'kelasCoverage'    => $kelasCoverage,
            'tahunAjaranAktif' => $tahunAjaranAktif,
            'stats'            => $stats,
            'filters'          => $request->only(['search', 'kelas_id', 'kontak_status']),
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

        return redirect()->route('admin.siswa.index')
            ->with('success', 'Data siswa berhasil ditambahkan.');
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

        return redirect()->route('admin.siswa.index')
            ->with('success', 'Data siswa berhasil diperbarui.');
    }

    public function toggleStatus(Siswa $siswa): RedirectResponse
    {
        $siswa->update(['aktif' => ! $siswa->aktif]);
        $label = $siswa->aktif ? 'diaktifkan' : 'dinonaktifkan';

        return redirect()->route('admin.siswa.index')
            ->with('success', "Status siswa {$siswa->nama} berhasil {$label}.");
    }

    public function destroy(Siswa $siswa): RedirectResponse
    {
        if ($siswa->absenSiswa()->exists()) {
            throw ValidationException::withMessages([
                'siswa' => 'Siswa tidak dapat dihapus karena sudah memiliki data absensi.',
            ]);
        }

        $namaSiswa = $siswa->nama;
        $this->deleteFotoFile($siswa->foto);
        $siswa->delete();

        return redirect()->route('admin.siswa.index')
            ->with('success', "Data siswa {$namaSiswa} berhasil dihapus.");
    }

    public function export(Request $request): BinaryFileResponse
    {
        $search = $request->input('search');
        $kelasId = $request->filled('kelas_id') ? (int) $request->input('kelas_id') : null;
        $kontakStatus = $request->input('kontak_status');
        $filename = 'data-siswa-smpn2-soreang-'.now()->format('Ymd_His').'.xlsx';

        return Excel::download(new SiswaExport($search, $kelasId, $kontakStatus), $filename);
    }

    public function template(): BinaryFileResponse
    {
        $path = public_path('templates/template_import_siswa.xlsx');
        if (! File::exists($path)) {
            abort(404, 'Template import siswa tidak ditemukan.');
        }

        return response()->download($path, 'template_import_siswa.xlsx');
    }

    private function storeFoto(\Illuminate\Http\UploadedFile $file, string $nis): string
    {
        $ext = strtolower($file->getClientOriginalExtension() ?: $file->extension() ?: 'jpg');
        $filename = time() . '_' . Str::slug($nis) . '.' . $ext;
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
            'file'     => ['required', 'file', 'mimes:xlsx,xls,csv', 'max:5120'],
        ]);

        $defaultKelasId = isset($validated['kelas_id']) ? (int) $validated['kelas_id'] : null;
        $import = new SiswaImport($defaultKelasId);

        $file = $request->file('file');
        $import->importFile($file->getRealPath(), $file->getClientOriginalExtension());

        $imported = $import->getImportedCount();
        $skipped = $import->getSkippedCount();
        $createdClasses = $import->getCreatedClasses();

        if ($imported === 0 && $skipped === 0) {
            return back()->with('error', 'File tidak berisi baris data siswa yang dapat diproses.');
        }

        if ($imported === 0 && $skipped > 0) {
            return back()
                ->with('error', "Semua {$skipped} baris gagal diimport. Periksa kembali format data pada file.")
                ->with('import_errors', $import->getErrors());
        }

        $message = "Import selesai: {$imported} siswa berhasil ditambahkan";
        if ($createdClasses !== []) {
            $message .= ' (' . count($createdClasses) . ' kelas baru otomatis dibuat: ' . implode(', ', $createdClasses) . ')';
        }
        if ($skipped > 0) {
            $message .= ", {$skipped} baris dilewati.";
        } else {
            $message .= '.';
        }

        return back()
            ->with('success', $message)
            ->with('import_errors', $import->getErrors());
    }

    public function previewWaImport(Request $request, WaliPhoneImportService $service): JsonResponse
    {
        $request->validate([
            'file' => ['required', 'file', 'mimes:xlsx,xls,csv', 'max:5120'],
        ]);

        $file = $request->file('file');
        $result = $service->preview($file->getRealPath(), $file->getClientOriginalExtension());

        if (! ($result['ok'] ?? false)) {
            return response()->json([
                'message' => $result['message'] ?? 'File tidak dapat diproses.',
            ], 422);
        }

        return response()->json($result);
    }

    public function applyWaImport(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'overwrite_existing' => ['sometimes', 'boolean'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.siswa_id' => ['required', 'integer', 'exists:siswa,id'],
            'items.*.no_hp_ortu' => ['required', 'string', 'regex:/^08[1-9][0-9]{7,11}$/'],
        ], [
            'items.required' => 'Pilih minimal satu siswa untuk diperbarui.',
            'items.min' => 'Pilih minimal satu siswa untuk diperbarui.',
            'items.*.no_hp_ortu.regex' => 'Format nomor WA harus diawali 08 dan valid.',
        ]);

        $overwrite = (bool) ($validated['overwrite_existing'] ?? false);
        $items = $validated['items'];
        $ids = array_values(array_unique(array_column($items, 'siswa_id')));

        $updated = 0;
        $skippedExisting = 0;
        $unchanged = 0;

        DB::transaction(function () use ($items, $ids, $overwrite, &$updated, &$skippedExisting, &$unchanged): void {
            $students = Siswa::query()->whereIn('id', $ids)->get()->keyBy('id');

            foreach ($items as $item) {
                $siswa = $students->get((int) $item['siswa_id']);
                if (! $siswa) {
                    continue;
                }

                $newPhone = (string) $item['no_hp_ortu'];
                $currentPhone = trim((string) ($siswa->no_hp_ortu ?? ''));

                if ($currentPhone === $newPhone) {
                    $unchanged++;
                    continue;
                }

                if ($currentPhone !== '' && ! $overwrite) {
                    $skippedExisting++;
                    continue;
                }

                $siswa->update(['no_hp_ortu' => $newPhone]);
                $updated++;
            }
        });

        $parts = ["{$updated} nomor WA siswa berhasil diperbarui"];
        if ($skippedExisting > 0) {
            $parts[] = "{$skippedExisting} dilewati karena sudah punya nomor";
        }
        if ($unchanged > 0) {
            $parts[] = "{$unchanged} sudah sama";
        }

        return redirect()->route('admin.siswa.index')
            ->with('success', implode(', ', $parts) . '.');
    }
}
