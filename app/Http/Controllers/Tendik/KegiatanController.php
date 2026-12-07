<?php

namespace App\Http\Controllers\Tendik;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreTendikKegiatanRequest;
use App\Models\AbsenHarian;
use App\Models\TendikKegiatan;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class KegiatanController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $tz = config('absensi.timezone', 'Asia/Jakarta');
        $now = Carbon::now($tz);
        $todayStr = $now->toDateString();

        $tanggal = $this->resolveValidDate((string) $request->input('tanggal', $todayStr), $todayStr, $tz);
        $tanggalCarbon = Carbon::createFromFormat('Y-m-d', $tanggal, $tz);

        $kegiatanHariDipilih = TendikKegiatan::query()
            ->where('user_id', $user->id)
            ->whereDate('tanggal', $tanggal)
            ->orderByRaw('CASE WHEN waktu_mulai IS NULL THEN 1 ELSE 0 END')
            ->orderBy('waktu_mulai')
            ->orderBy('created_at')
            ->get()
            ->map(fn (TendikKegiatan $item) => $this->formatKegiatan($item, $tz))
            ->values();

        $absenTanggalDipilih = AbsenHarian::query()
            ->where('user_id', $user->id)
            ->whereDate('tanggal', $tanggal)
            ->first();

        $startOfMonth = $tanggalCarbon->copy()->startOfMonth()->toDateString();
        $endOfMonth = $tanggalCarbon->copy()->endOfMonth()->toDateString();

        $riwayatBulanIni = TendikKegiatan::query()
            ->where('user_id', $user->id)
            ->whereDate('tanggal', '>=', $startOfMonth)
            ->whereDate('tanggal', '<=', $endOfMonth)
            ->orderByDesc('tanggal')
            ->orderByRaw('CASE WHEN waktu_mulai IS NULL THEN 1 ELSE 0 END')
            ->orderBy('waktu_mulai')
            ->orderByDesc('created_at')
            ->get()
            ->map(fn (TendikKegiatan $item) => $this->formatKegiatan($item, $tz))
            ->values();

        $ringkasanBulan = [
            'bulan_label' => $this->formatBulanTahunIndo($tanggalCarbon),
            'total_kegiatan' => $riwayatBulanIni->count(),
            'total_hari_aktif' => $riwayatBulanIni->pluck('tanggal')->unique()->count(),
            'kegiatan_berlampiran' => $riwayatBulanIni->filter(fn (array $k) => $k['lampiran_url'] !== null)->count(),
            'kegiatan_hari_dipilih' => $kegiatanHariDipilih->count(),
        ];

        return Inertia::render('Tendik/Kegiatan/Index', [
            'tanggal' => $tanggal,
            'tanggalLabel' => $this->formatTanggalLengkapIndo($tanggalCarbon),
            'todayStr' => $todayStr,
            'absenTanggalDipilih' => $absenTanggalDipilih ? [
                'id' => $absenTanggalDipilih->id,
                'jam_masuk' => $absenTanggalDipilih->waktu_masuk
                    ? Carbon::parse($absenTanggalDipilih->waktu_masuk)->setTimezone($tz)->format('H:i').' WIB'
                    : '-',
                'jam_pulang' => $absenTanggalDipilih->waktu_pulang
                    ? Carbon::parse($absenTanggalDipilih->waktu_pulang)->setTimezone($tz)->format('H:i').' WIB'
                    : null,
                'status' => $absenTanggalDipilih->status,
            ] : null,
            'kegiatanList' => $kegiatanHariDipilih,
            'riwayatBulanIni' => $riwayatBulanIni,
            'ringkasanBulan' => $ringkasanBulan,
        ]);
    }

    public function store(StoreTendikKegiatanRequest $request): RedirectResponse
    {
        $user = $request->user();
        $data = $request->validated();

        $lampiranPath = null;
        $lampiranNama = null;
        $lampiranMime = null;

        if ($request->hasFile('lampiran')) {
            $file = $request->file('lampiran');
            $dir = 'tendik-kegiatan/'.$data['tanggal'];
            Storage::disk('public')->makeDirectory($dir);

            $ext = strtolower($file->getClientOriginalExtension() ?: $file->extension() ?: 'bin');
            $filename = sprintf('%d-%s.%s', $user->id, Str::uuid(), $ext);
            $lampiranPath = $file->storeAs($dir, $filename, 'public');
            $lampiranNama = $file->getClientOriginalName();
            $lampiranMime = $file->getClientMimeType() ?: $file->getMimeType();
        }

        TendikKegiatan::create([
            'user_id' => $user->id,
            'tanggal' => $data['tanggal'],
            'waktu_mulai' => $data['waktu_mulai'] ?? null,
            'waktu_selesai' => $data['waktu_selesai'] ?? null,
            'judul' => trim($data['judul']),
            'keterangan' => trim($data['keterangan']),
            'lampiran_path' => $lampiranPath,
            'lampiran_nama' => $lampiranNama,
            'lampiran_mime' => $lampiranMime,
        ]);

        if (($data['redirect_to'] ?? 'index') === 'dashboard') {
            return redirect()
                ->route('dashboard')
                ->with('success', 'Kegiatan harian berhasil ditambahkan.');
        }

        return redirect()
            ->route('tendik.kegiatan.index', ['tanggal' => $data['tanggal']])
            ->with('success', 'Kegiatan harian berhasil ditambahkan.');
    }

    public function update(StoreTendikKegiatanRequest $request, TendikKegiatan $kegiatan): RedirectResponse
    {
        $user = $request->user();

        if ($kegiatan->user_id !== $user->id) {
            abort(403, 'Anda tidak diizinkan mengubah kegiatan pegawai lain.');
        }

        $data = $request->validated();

        $lampiranPath = $kegiatan->lampiran_path;
        $lampiranNama = $kegiatan->lampiran_nama;
        $lampiranMime = $kegiatan->lampiran_mime;

        if (! empty($data['hapus_lampiran']) && $lampiranPath) {
            Storage::disk('public')->delete($lampiranPath);
            $lampiranPath = null;
            $lampiranNama = null;
            $lampiranMime = null;
        }

        if ($request->hasFile('lampiran')) {
            if ($lampiranPath) {
                Storage::disk('public')->delete($lampiranPath);
            }

            $file = $request->file('lampiran');
            $dir = 'tendik-kegiatan/'.$data['tanggal'];
            Storage::disk('public')->makeDirectory($dir);

            $ext = strtolower($file->getClientOriginalExtension() ?: $file->extension() ?: 'bin');
            $filename = sprintf('%d-%s.%s', $user->id, Str::uuid(), $ext);
            $lampiranPath = $file->storeAs($dir, $filename, 'public');
            $lampiranNama = $file->getClientOriginalName();
            $lampiranMime = $file->getClientMimeType() ?: $file->getMimeType();
        }

        $kegiatan->update([
            'tanggal' => $data['tanggal'],
            'waktu_mulai' => $data['waktu_mulai'] ?? null,
            'waktu_selesai' => $data['waktu_selesai'] ?? null,
            'judul' => trim($data['judul']),
            'keterangan' => trim($data['keterangan']),
            'lampiran_path' => $lampiranPath,
            'lampiran_nama' => $lampiranNama,
            'lampiran_mime' => $lampiranMime,
        ]);

        if (($data['redirect_to'] ?? 'index') === 'dashboard') {
            return redirect()
                ->route('dashboard')
                ->with('success', 'Kegiatan harian berhasil diperbarui.');
        }

        return redirect()
            ->route('tendik.kegiatan.index', ['tanggal' => $data['tanggal']])
            ->with('success', 'Kegiatan harian berhasil diperbarui.');
    }

    public function destroy(Request $request, TendikKegiatan $kegiatan): RedirectResponse
    {
        $user = $request->user();

        if ($kegiatan->user_id !== $user->id) {
            abort(403, 'Anda tidak diizinkan menghapus kegiatan pegawai lain.');
        }

        $tanggal = $kegiatan->tanggal?->toDateString() ?? Carbon::now(config('absensi.timezone', 'Asia/Jakarta'))->toDateString();

        if ($kegiatan->lampiran_path && Storage::disk('public')->exists($kegiatan->lampiran_path)) {
            Storage::disk('public')->delete($kegiatan->lampiran_path);
        }

        $kegiatan->delete();

        if ($request->input('redirect_to') === 'dashboard') {
            return redirect()
                ->route('dashboard')
                ->with('success', 'Kegiatan harian berhasil dihapus.');
        }

        return redirect()
            ->route('tendik.kegiatan.index', ['tanggal' => $tanggal])
            ->with('success', 'Kegiatan harian berhasil dihapus.');
    }

    public function lampiran(Request $request, TendikKegiatan $kegiatan): StreamedResponse
    {
        $user = $request->user();

        if ($kegiatan->user_id !== $user->id && ! in_array($user->role, ['admin', 'kepsek'], true)) {
            abort(403, 'Anda tidak memiliki akses ke lampiran kegiatan ini.');
        }

        if (! $kegiatan->lampiran_path || ! Storage::disk('public')->exists($kegiatan->lampiran_path)) {
            abort(404, 'Berkas lampiran tidak ditemukan.');
        }

        $ext = strtolower(pathinfo($kegiatan->lampiran_path, PATHINFO_EXTENSION));
        $mimeType = $kegiatan->lampiran_mime ?: match ($ext) {
            'png' => 'image/png',
            'webp' => 'image/webp',
            'pdf' => 'application/pdf',
            'doc' => 'application/msword',
            'docx' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            default => 'image/jpeg',
        };

        $downloadName = $kegiatan->lampiran_nama ?: basename($kegiatan->lampiran_path);
        $disposition = ($kegiatan->isImage() || $ext === 'pdf') ? 'inline' : 'attachment';

        return response()->stream(function () use ($kegiatan): void {
            $stream = Storage::disk('public')->readStream($kegiatan->lampiran_path);
            if ($stream !== false) {
                fpassthru($stream);
                fclose($stream);
            }
        }, 200, [
            'Content-Type' => $mimeType,
            'Content-Disposition' => $disposition.'; filename="'.str_replace('"', '', $downloadName).'"',
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    public function formatKegiatan(TendikKegiatan $item, string $tz): array
    {
        $tanggalCarbon = Carbon::parse($item->tanggal, $tz);

        return [
            'id' => $item->id,
            'user_id' => $item->user_id,
            'tanggal' => $tanggalCarbon->toDateString(),
            'tanggal_label' => $this->formatTanggalRingkasIndo($tanggalCarbon),
            'waktu_mulai' => $item->waktu_mulai ? substr((string) $item->waktu_mulai, 0, 5) : null,
            'waktu_selesai' => $item->waktu_selesai ? substr((string) $item->waktu_selesai, 0, 5) : null,
            'judul' => $item->judul,
            'keterangan' => $item->keterangan,
            'lampiran_nama' => $item->lampiran_nama,
            'lampiran_mime' => $item->lampiran_mime,
            'is_image' => $item->isImage(),
            'lampiran_url' => $item->lampiran_path ? route('tendik.kegiatan.lampiran', $item->id) : null,
            'created_at_label' => $item->created_at
                ? Carbon::parse($item->created_at)->setTimezone($tz)->format('H:i').' WIB'
                : null,
        ];
    }

    protected function resolveValidDate(string $input, string $fallback, string $tz): string
    {
        if (preg_match('/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/', $input)) {
            try {
                $parsed = Carbon::createFromFormat('Y-m-d', $input, $tz);
                if ($parsed && $parsed->format('Y-m-d') === $input) {
                    return $input;
                }
            } catch (\Throwable) {
                return $fallback;
            }
        }

        return $fallback;
    }

    protected function formatTanggalLengkapIndo(Carbon $dt): string
    {
        $hari = [
            1 => 'Senin', 2 => 'Selasa', 3 => 'Rabu', 4 => 'Kamis',
            5 => 'Jumat', 6 => 'Sabtu', 7 => 'Minggu',
        ][$dt->dayOfWeekIso] ?? '';

        $bulan = [
            1 => 'Januari', 2 => 'Februari', 3 => 'Maret', 4 => 'April',
            5 => 'Mei', 6 => 'Juni', 7 => 'Juli', 8 => 'Agustus',
            9 => 'September', 10 => 'Oktober', 11 => 'November', 12 => 'Desember',
        ][$dt->month] ?? '';

        return sprintf('%s, %02d %s %d', $hari, $dt->day, $bulan, $dt->year);
    }

    protected function formatTanggalRingkasIndo(Carbon $dt): string
    {
        $bulan = [
            1 => 'Jan', 2 => 'Feb', 3 => 'Mar', 4 => 'Apr', 5 => 'Mei', 6 => 'Jun',
            7 => 'Jul', 8 => 'Agu', 9 => 'Sep', 10 => 'Okt', 11 => 'Nov', 12 => 'Des',
        ][$dt->month] ?? '';

        return sprintf('%02d %s %d', $dt->day, $bulan, $dt->year);
    }

    protected function formatBulanTahunIndo(Carbon $dt): string
    {
        $bulan = [
            1 => 'Januari', 2 => 'Februari', 3 => 'Maret', 4 => 'April',
            5 => 'Mei', 6 => 'Juni', 7 => 'Juli', 8 => 'Agustus',
            9 => 'September', 10 => 'Oktober', 11 => 'November', 12 => 'Desember',
        ][$dt->month] ?? '';

        return $bulan.' '.$dt->year;
    }
}
