<?php

use App\Http\Controllers\AbsenHarianController;
use App\Http\Controllers\Guru\AbsenSesiController;
use App\Http\Controllers\Guru\JadwalSayaController;
use App\Http\Controllers\Guru\WaliKelasController;
use App\Http\Controllers\Tendik\KegiatanController as TendikKegiatanController;
use App\Http\Controllers\Tendik\RekapTendikController;
use App\Http\Controllers\Admin\BeritaController;
use App\Http\Controllers\Admin\SiswaController;
use App\Http\Controllers\Admin\GuruPiketController;
use App\Http\Controllers\Admin\JadwalController;
use App\Http\Controllers\Admin\NotifikasiWaController;
use App\Http\Controllers\Admin\LandingPageController as AdminLandingPageController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\JamPelajaranController;
use App\Http\Controllers\KelasController;
use App\Http\Controllers\KodePenggantiController;
use App\Http\Controllers\KonfirmasiOrtuController;
use App\Http\Controllers\LandingPageController;
use App\Http\Controllers\MapelController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\RekapAbsensiSiswaController;
use App\Http\Controllers\TahunAjaranController;
use App\Http\Controllers\UserController;
use Illuminate\Foundation\Application;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', [LandingPageController::class, 'index'])->name('welcome');
Route::get('/profil', [LandingPageController::class, 'profil'])->name('profil');
Route::get('/berita', [LandingPageController::class, 'berita'])->name('berita');
Route::get('/galeri', [LandingPageController::class, 'galeri'])->name('galeri');
Route::get('/kontak', [LandingPageController::class, 'kontak'])->name('kontak');
Route::get('/sitemap.xml', [LandingPageController::class, 'sitemap'])->name('sitemap');

// T13 — Konfirmasi Orang Tua (Link Token Publik Tanpa Login)
Route::middleware('throttle:60,1')->get('/konfirmasi/{token}', [KonfirmasiOrtuController::class, 'show'])->name('konfirmasi.show');
Route::middleware('throttle:15,1')->post('/konfirmasi/{token}', [KonfirmasiOrtuController::class, 'store'])->name('konfirmasi.store');
Route::middleware('throttle:60,1')->get('/bukti-absen/{path}', function (string $path) {
    $decoded = str_replace('\\', '/', rawurldecode($path));
    $segments = array_values(array_filter(explode('/', $decoded), fn (string $s) => $s !== '' && $s !== '.'));

    if (empty($segments) || in_array('..', $segments, true)) {
        abort(404, 'Berkas bukti tidak ditemukan.');
    }

    if ($segments[0] !== 'bukti_absen') {
        array_unshift($segments, 'bukti_absen');
    }

    $cleanPath = implode('/', $segments);

    if (! \Illuminate\Support\Facades\Storage::disk('public')->exists($cleanPath)) {
        abort(404, 'Berkas bukti tidak ditemukan.');
    }

    return \Illuminate\Support\Facades\Storage::disk('public')->response($cleanPath);
})->where('path', '.*')->name('bukti-absen.show');

// Fallback penyajian file uploads (Berita, Landing Media, Guru) untuk hosting root tanpa docroot /public
Route::get('/uploads/{path}', function (string $path) {
    $decoded = str_replace('\\', '/', rawurldecode($path));
    $segments = array_values(array_filter(explode('/', $decoded), fn (string $s) => $s !== '' && $s !== '.'));

    if (
        count($segments) < 2
        || in_array('..', $segments, true)
        || ! in_array($segments[0], ['berita', 'landing', 'guru', 'siswa', 'kepsek'], true)
    ) {
        abort(404);
    }

    $baseDir = realpath(public_path('uploads'));
    $fullPath = $baseDir ? realpath($baseDir.DIRECTORY_SEPARATOR.implode(DIRECTORY_SEPARATOR, $segments)) : false;

    if (! $baseDir || ! $fullPath || ! str_starts_with($fullPath, $baseDir.DIRECTORY_SEPARATOR) || ! is_file($fullPath)) {
        abort(404);
    }

    return response()->file($fullPath, [
        'Cache-Control' => 'public, max-age=604800',
    ]);
})->where('path', '.*')->name('uploads.show');

Route::get('/dashboard', [DashboardController::class, 'index'])
    ->middleware(['auth', 'verified'])
    ->name('dashboard');

Route::middleware('auth')->group(function () {
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile/photo', [ProfileController::class, 'destroyPhoto'])->name('profile.photo.destroy');
    Route::get('/profile/photo/{user}', [ProfileController::class, 'photo'])->name('profile.photo.show');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');

    Route::post('/sesi/{sesi}/generate-kode', [KodePenggantiController::class, 'generate'])->name('sesi.generate-kode');
    Route::post('/piket/klaim-kode', [KodePenggantiController::class, 'klaim'])->name('piket.klaim-kode');
    Route::get('/absen-harian/{absenHarian}/foto', [AbsenHarianController::class, 'foto'])->name('absen-harian.foto');
    Route::get('/tendik/kegiatan/{kegiatan}/lampiran', [TendikKegiatanController::class, 'lampiran'])->name('tendik.kegiatan.lampiran');
});

Route::middleware(['auth', 'role:guru'])->group(function () {
    Route::get('/guru/jadwal', [JadwalSayaController::class, 'index'])->name('guru.jadwal.index');
    Route::get('/guru/wali-kelas', [WaliKelasController::class, 'index'])->name('guru.wali-kelas.index');
    Route::get('/piket/dashboard', [DashboardController::class, 'piketDashboard'])->name('piket.dashboard');
});

Route::middleware(['auth', 'role:guru,tendik'])->group(function () {
    Route::get('/absen-harian', [AbsenHarianController::class, 'index'])->name('absen-harian.index');
    Route::post('/absen-harian', [AbsenHarianController::class, 'store'])->name('absen-harian.store');
    Route::post('/absen-harian/pulang', [AbsenHarianController::class, 'pulang'])->name('absen-harian.pulang');
});

Route::middleware(['auth', 'role:tendik'])->group(function () {
    Route::get('/tendik/kegiatan', [TendikKegiatanController::class, 'index'])->name('tendik.kegiatan.index');
    Route::post('/tendik/kegiatan', [TendikKegiatanController::class, 'store'])->name('tendik.kegiatan.store');
    Route::post('/tendik/kegiatan/{kegiatan}', [TendikKegiatanController::class, 'update'])->name('tendik.kegiatan.update');
    Route::patch('/tendik/kegiatan/{kegiatan}', [TendikKegiatanController::class, 'update']);
    Route::delete('/tendik/kegiatan/{kegiatan}', [TendikKegiatanController::class, 'destroy'])->name('tendik.kegiatan.destroy');
});

Route::middleware(['auth', 'role:tendik,admin,kepsek'])->group(function () {
    Route::get('/tendik/rekap', [RekapTendikController::class, 'index'])->name('tendik.rekap.index');
});

Route::middleware(['auth', 'role:guru,admin'])->group(function () {
    // T10 — Absen Siswa per Sesi
    Route::get('/guru/absen-kelas', [AbsenSesiController::class, 'index'])->name('guru.absen-sesi.index');
    Route::get('/guru/sesi/{sesi}/absen', [AbsenSesiController::class, 'show'])->name('guru.absen-sesi.show');
    Route::post('/guru/sesi/{sesi}/absen', [AbsenSesiController::class, 'store'])->name('guru.absen-sesi.store');
});

Route::middleware(['auth', 'role:admin,kepsek'])->group(function () {
    Route::get('/rekap-absen-harian', [AbsenHarianController::class, 'rekap'])->name('absen-harian.rekap');
});

Route::middleware(['auth', 'admin'])->group(function () {
    Route::get('/users', [UserController::class, 'index'])->name('users.index');
    Route::post('/users', [UserController::class, 'store'])->name('users.store');
    Route::patch('/users/{user}', [UserController::class, 'update'])->name('users.update');
    Route::patch('/users/{user}/toggle-status', [UserController::class, 'toggleStatus'])->name('users.toggle-status');
    Route::delete('/users/{user}', [UserController::class, 'destroy'])->name('users.destroy');

    Route::get('/tahun-ajaran', [TahunAjaranController::class, 'index'])->name('tahun-ajaran.index');
    Route::post('/tahun-ajaran', [TahunAjaranController::class, 'store'])->name('tahun-ajaran.store');
    Route::patch('/tahun-ajaran/{tahunAjaran}', [TahunAjaranController::class, 'update'])->name('tahun-ajaran.update');
    Route::patch('/tahun-ajaran/{tahunAjaran}/aktif', [TahunAjaranController::class, 'activate'])->name('tahun-ajaran.activate');
    Route::delete('/tahun-ajaran/{tahunAjaran}', [TahunAjaranController::class, 'destroy'])->name('tahun-ajaran.destroy');

    Route::get('/kelas', [KelasController::class, 'index'])->name('kelas.index');
    Route::post('/kelas', [KelasController::class, 'store'])->name('kelas.store');
    Route::patch('/kelas/{kelas}', [KelasController::class, 'update'])->name('kelas.update');
    Route::delete('/kelas/{kelas}', [KelasController::class, 'destroy'])->name('kelas.destroy');

    Route::get('/mapel', [MapelController::class, 'index'])->name('mapel.index');
    Route::post('/mapel', [MapelController::class, 'store'])->name('mapel.store');
    Route::patch('/mapel/{mapel}', [MapelController::class, 'update'])->name('mapel.update');
    Route::delete('/mapel/{mapel}', [MapelController::class, 'destroy'])->name('mapel.destroy');

    Route::post('/jam-pelajaran', [JamPelajaranController::class, 'store'])->name('jam-pelajaran.store');
    Route::post('/jam-pelajaran/generate', [JamPelajaranController::class, 'generate'])->name('jam-pelajaran.generate');
    Route::post('/jam-pelajaran/{jamPelajaran}/apply-week', [JamPelajaranController::class, 'applyWeek'])->name('jam-pelajaran.apply-week');
    Route::patch('/jam-pelajaran/{jamPelajaran}', [JamPelajaranController::class, 'update'])->name('jam-pelajaran.update');
    Route::delete('/jam-pelajaran/{jamPelajaran}', [JamPelajaranController::class, 'destroy'])->name('jam-pelajaran.destroy');

    // Route aliases for English naming
    Route::get('/subjects', [MapelController::class, 'index'])->name('subjects.index');
    Route::post('/subjects', [MapelController::class, 'store'])->name('subjects.store');
    Route::patch('/subjects/{mapel}', [MapelController::class, 'update'])->name('subjects.update');
    Route::delete('/subjects/{mapel}', [MapelController::class, 'destroy'])->name('subjects.destroy');

    Route::post('/time-slots', [JamPelajaranController::class, 'store'])->name('time-slots.store');
    Route::patch('/time-slots/{jamPelajaran}', [JamPelajaranController::class, 'update'])->name('time-slots.update');
    Route::delete('/time-slots/{jamPelajaran}', [JamPelajaranController::class, 'destroy'])->name('time-slots.destroy');

    Route::get('/admin/siswa', [SiswaController::class, 'index'])->name('admin.siswa.index');
    Route::get('/admin/siswa/export', [SiswaController::class, 'export'])->name('admin.siswa.export');
    Route::get('/admin/siswa/template', [SiswaController::class, 'template'])->name('admin.siswa.template');
    Route::post('/admin/siswa', [SiswaController::class, 'store'])->name('admin.siswa.store');
    Route::patch('/admin/siswa/{siswa}', [SiswaController::class, 'update'])->name('admin.siswa.update');
    Route::patch('/admin/siswa/{siswa}/toggle-status', [SiswaController::class, 'toggleStatus'])->name('admin.siswa.toggle-status');
    Route::delete('/admin/siswa/{siswa}', [SiswaController::class, 'destroy'])->name('admin.siswa.destroy');
    Route::post('/admin/siswa/import', [SiswaController::class, 'import'])->name('admin.siswa.import');
    Route::post('/admin/siswa/import-wa/preview', [SiswaController::class, 'previewWaImport'])->name('admin.siswa.import-wa.preview');
    Route::post('/admin/siswa/import-wa/apply', [SiswaController::class, 'applyWaImport'])->name('admin.siswa.import-wa.apply');

    Route::get('/admin/berita', [BeritaController::class, 'index'])->name('admin.berita.index');
    Route::post('/admin/berita', [BeritaController::class, 'store'])->name('admin.berita.store');
    Route::post('/admin/berita/{berita}', [BeritaController::class, 'update'])->name('admin.berita.update');
    Route::patch('/admin/berita/{berita}', [BeritaController::class, 'update']);
    Route::patch('/admin/berita/{berita}/toggle-pin', [BeritaController::class, 'togglePin'])->name('admin.berita.toggle-pin');
    Route::delete('/admin/berita/{berita}', [BeritaController::class, 'destroy'])->name('admin.berita.destroy');

    Route::get('/admin/guru-piket', [GuruPiketController::class, 'index'])->name('admin.guru-piket.index');
    Route::post('/admin/guru-piket', [GuruPiketController::class, 'store'])->name('admin.guru-piket.store');
    Route::delete('/admin/guru-piket/{guruPiket}', [GuruPiketController::class, 'destroy'])->name('admin.guru-piket.destroy');

    // Jadwal Mengajar & Versi Routes
    Route::get('/jadwal', [JadwalController::class, 'index'])->name('jadwal.index');
    Route::post('/jadwal/versi', [JadwalController::class, 'storeVersion'])->name('jadwal.versi.store');
    Route::patch('/jadwal/versi/{jadwalVersi}', [JadwalController::class, 'updateVersion'])->name('jadwal.versi.update');
    Route::patch('/jadwal/versi/{jadwalVersi}/publish', [JadwalController::class, 'publishVersion'])->name('jadwal.versi.publish');
    Route::post('/jadwal/versi/{jadwalVersi}/copy', [JadwalController::class, 'copyVersion'])->name('jadwal.versi.copy');
    Route::delete('/jadwal/versi/{jadwalVersi}', [JadwalController::class, 'destroyVersion'])->name('jadwal.versi.destroy');

    Route::post('/jadwal/versi/{jadwalVersi}/slot', [JadwalController::class, 'storeSlot'])->name('jadwal.slot.store');
    Route::delete('/jadwal/slot/{jadwalSlot}', [JadwalController::class, 'destroySlot'])->name('jadwal.slot.destroy');
    Route::post('/jadwal/versi/{jadwalVersi}/bulk-copy', [JadwalController::class, 'bulkCopySlots'])->name('jadwal.slot.bulk-copy');
    Route::post('/jadwal/versi/{jadwalVersi}/import', [JadwalController::class, 'import'])->name('jadwal.import');

    Route::post('/jadwal/generate-sesi', [JadwalController::class, 'generateSesi'])->name('jadwal.generate-sesi');

    // Rekap Absensi Siswa (Admin)
    Route::get('/admin/rekap-absensi/siswa', [RekapAbsensiSiswaController::class, 'index'])->name('admin.rekap-absensi.siswa');

    // Log Notifikasi WhatsApp (Admin - T14)
    Route::get('/admin/notifikasi-wa', [NotifikasiWaController::class, 'index'])->name('admin.notifikasi-wa.index');
    Route::post('/admin/notifikasi-wa/{notifikasiWa}/retry', [NotifikasiWaController::class, 'retry'])->name('admin.notifikasi-wa.retry');

    // CMS Landing Page & Informasi Guru (Admin)
    Route::get('/admin/landing-page', [AdminLandingPageController::class, 'index'])->name('admin.landing-page.index');
    Route::post('/admin/landing-page/media', [AdminLandingPageController::class, 'storeMedia'])->name('admin.landing-page.media.store');
    Route::post('/admin/landing-page/media/{landingMedia}', [AdminLandingPageController::class, 'updateMedia'])->name('admin.landing-page.media.update');
    Route::delete('/admin/landing-page/media/{landingMedia}', [AdminLandingPageController::class, 'destroyMedia'])->name('admin.landing-page.media.destroy');
    Route::post('/admin/landing-page/guru', [AdminLandingPageController::class, 'storeGuru'])->name('admin.landing-page.guru.store');
    Route::post('/admin/landing-page/guru/{landingGuru}', [AdminLandingPageController::class, 'updateGuru'])->name('admin.landing-page.guru.update');
    Route::delete('/admin/landing-page/guru/{landingGuru}', [AdminLandingPageController::class, 'destroyGuru'])->name('admin.landing-page.guru.destroy');
});

Route::middleware(['auth', 'role:kepsek'])->group(function () {
    // Rekap Absensi Siswa (Kepsek - Read Only)
    Route::get('/kepsek/rekap-absensi/siswa', [RekapAbsensiSiswaController::class, 'index'])->name('kepsek.rekap-absensi.siswa');
});

require __DIR__.'/auth.php';
