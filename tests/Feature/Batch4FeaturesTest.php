<?php

namespace Tests\Feature;

use App\Http\Controllers\Admin\JadwalController;
use App\Models\HariLibur;
use App\Models\JadwalSlot;
use App\Models\JadwalVersi;
use App\Models\JamPelajaran;
use App\Models\Kelas;
use App\Models\Mapel;
use App\Models\Sesi;
use App\Models\TahunAjaran;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Tests\TestCase;

class Batch4FeaturesTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_generate_time_slots_with_break_and_prevent_overlap(): void
    {
        $admin = User::factory()->create(['role' => 'admin', 'aktif' => true]);

        $response = $this->actingAs($admin)->post(route('jam-pelajaran.generate'), [
            'kelompok_hari' => 'jumat',
            'sesi' => 'pagi',
            'jam_mulai_awal' => '07:00',
            'jumlah_jam' => 4,
            'durasi_menit' => 40,
            'sisip_istirahat' => true,
            'istirahat_setelah_jam' => 2,
            'durasi_istirahat' => 20,
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('jam_pelajaran', ['hari' => 5, 'jam_ke' => 1, 'mulai' => '07:00', 'selesai' => '07:40']);
        $this->assertDatabaseHas('jam_pelajaran', ['hari' => 5, 'jam_ke' => 2, 'mulai' => '07:40', 'selesai' => '08:20']);
        // Setelah jam ke-2 ada istirahat 20 menit -> jam ke-3 mulai 08:40
        $this->assertDatabaseHas('jam_pelajaran', ['hari' => 5, 'jam_ke' => 3, 'mulai' => '08:40', 'selesai' => '09:20']);
        $this->assertDatabaseHas('jam_pelajaran', ['hari' => 5, 'jam_ke' => 4, 'mulai' => '09:20', 'selesai' => '10:00']);

        // Percobaan generate ulang pada hari/sesi yang sama harus ditolak (anti-overlap/duplikasi)
        $overlapResp = $this->actingAs($admin)->post(route('jam-pelajaran.generate'), [
            'kelompok_hari' => 'jumat',
            'sesi' => 'pagi',
            'jam_mulai_awal' => '07:15',
            'jumlah_jam' => 2,
            'durasi_menit' => 30,
        ]);
        $overlapResp->assertSessionHasErrors();
    }

    public function test_auto_generate_daily_sessions_skips_holidays_and_prevents_duplicates(): void
    {
        Cache::flush();

        $ta = TahunAjaran::create([
            'nama' => '2026/2027',
            'semester' => 'Ganjil',
            'tanggal_mulai' => '2026-07-15',
            'tanggal_selesai' => '2026-12-20',
            'aktif' => true,
        ]);

        $guru = User::factory()->create(['role' => 'guru', 'aktif' => true]);
        $kelas = Kelas::create(['nama' => 'VII-A', 'tingkat' => 7, 'tahun_ajaran_id' => $ta->id]);
        $mapel = Mapel::create(['kode' => 'BIN', 'nama' => 'Bahasa Indonesia']);

        // Set tanggal test ke hari kerja (Rabu)
        Carbon::setTestNow(Carbon::parse('2026-12-02 08:00:00', 'Asia/Jakarta'));

        $jam = JamPelajaran::create([
            'sesi' => 'pagi',
            'hari' => 3,
            'kelompok_hari' => 'senin-kamis',
            'jam_ke' => 1,
            'mulai' => '07:00',
            'selesai' => '07:40',
            'jenis_kegiatan' => 'kbm',
        ]);

        $versi = JadwalVersi::create([
            'nama' => 'Jadwal Aktif',
            'berlaku_mulai' => '2026-07-15',
            'berlaku_sampai' => '2026-12-20',
            'status' => 'aktif',
        ]);

        JadwalSlot::create([
            'versi_id' => $versi->id,
            'hari' => 3,
            'jam_pelajaran_id' => $jam->id,
            'kelas_id' => $kelas->id,
            'mapel_id' => $mapel->id,
            'guru_id' => $guru->id,
            'durasi' => 1,
        ]);

        // 1. Jika hari terdaftar sebagai hari libur, tidak boleh men-generate sesi
        HariLibur::create(['tanggal' => '2026-12-02', 'keterangan' => 'Libur Tes']);
        JadwalController::ensureTodaySessionsGenerated();
        $this->assertEquals(0, Sesi::count());

        // 2. Hapus hari libur & flush cache, lalu panggil lagi -> harus men-generate 1 sesi
        HariLibur::whereDate('tanggal', '2026-12-02')->delete();
        Cache::flush();
        JadwalController::ensureTodaySessionsGenerated();
        $this->assertEquals(1, Sesi::count());

        // 3. Panggil ulang setelah flush cache -> tetap 1 (tidak duplikat)
        Cache::flush();
        JadwalController::ensureTodaySessionsGenerated();
        $this->assertEquals(1, Sesi::count());

        Carbon::setTestNow();
    }

    public function test_mapel_page_returns_all_jam_pelajaran_slots_and_integer_selected_hari(): void
    {
        $admin = User::factory()->create(['role' => 'admin', 'aktif' => true]);

        JamPelajaran::create([
            'sesi' => 'pagi',
            'hari' => 1,
            'kelompok_hari' => 'senin-kamis',
            'jam_ke' => 1,
            'mulai' => '07:00',
            'selesai' => '07:40',
            'jenis_kegiatan' => 'kbm',
        ]);
        JamPelajaran::create([
            'sesi' => 'siang',
            'hari' => 3,
            'kelompok_hari' => 'senin-kamis',
            'jam_ke' => 1,
            'mulai' => '13:00',
            'selesai' => '13:40',
            'jenis_kegiatan' => 'kbm',
        ]);

        $response = $this->actingAs($admin)->get('/mapel?tab=jam&sesi=pagi&hari=1');
        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->component('Admin/Mapel/Index')
            ->has('jamPelajaran', 2)
            ->where('selectedHari', 1)
            ->where('selectedSesi', 'pagi')
        );
    }

    public function test_store_and_apply_week_jam_pelajaran_validates_per_day_overlap(): void
    {
        $admin = User::factory()->create(['role' => 'admin', 'aktif' => true]);

        // Buat slot di hari Rabu (hari = 3) jam 09:00-09:30
        JamPelajaran::create([
            'sesi' => 'pagi',
            'hari' => 3,
            'kelompok_hari' => 'senin-kamis',
            'jam_ke' => 4,
            'mulai' => '09:00',
            'selesai' => '09:30',
            'jenis_kegiatan' => 'kbm',
        ]);

        // Simpan istirahat 09:10-09:25 dengan cakupan seminggu -> harus ditolak karena bentrok di Rabu
        $response = $this->actingAs($admin)->post('/jam-pelajaran', [
            'sesi' => 'pagi',
            'hari' => 1,
            'jam_ke' => 5,
            'mulai' => '09:10',
            'selesai' => '09:25',
            'jenis_kegiatan' => 'istirahat',
            'cakupan_hari' => 'seminggu',
        ]);
        $response->assertSessionHasErrors('mulai');
        $this->assertEquals(1, JamPelajaran::count());

        // Buat istirahat 09:35-09:55 hanya di Senin (single) -> berhasil
        $ok = $this->actingAs($admin)->post('/jam-pelajaran', [
            'sesi' => 'pagi',
            'hari' => 1,
            'jam_ke' => 5,
            'mulai' => '09:35',
            'selesai' => '09:55',
            'jenis_kegiatan' => 'istirahat',
            'cakupan_hari' => 'single',
        ]);
        $ok->assertSessionHasNoErrors();
        $istirahat = JamPelajaran::where('jenis_kegiatan', 'istirahat')->firstOrFail();

        // Terapkan ke 1 minggu -> harus berhasil untuk semua hari Senin-Jumat (total 1 + 5 = 6 slot)
        $apply = $this->actingAs($admin)->post("/jam-pelajaran/{$istirahat->id}/apply-week");
        $apply->assertSessionHasNoErrors();
        $this->assertEquals(5, JamPelajaran::where('jenis_kegiatan', 'istirahat')->count());
    }
}
