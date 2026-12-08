<?php

namespace Tests\Feature;

use App\Models\GuruPiket;
use App\Models\JadwalSlot;
use App\Models\JadwalVersi;
use App\Models\JamPelajaran;
use App\Models\Kelas;
use App\Models\Mapel;
use App\Models\TahunAjaran;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class GuruJadwalTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_is_redirected_to_login(): void
    {
        $response = $this->get(route('guru.jadwal.index'));

        $response->assertRedirect(route('login'));
    }

    public function test_non_guru_role_cannot_access_guru_jadwal(): void
    {
        $admin = User::factory()->create([
            'role' => 'admin',
            'aktif' => true,
        ]);

        $response = $this->actingAs($admin)->get(route('guru.jadwal.index'));

        // Middleware role:guru,guru_piket redirects or throws 403
        $this->assertTrue(in_array($response->status(), [302, 403]));
    }

    public function test_guru_can_access_jadwal_page_with_valid_props(): void
    {
        $guru = User::factory()->create([
            'role' => 'guru',
            'aktif' => true,
        ]);

        $tahunAjaran = TahunAjaran::create([
            'nama' => '2026/2027',
            'semester' => 'Ganjil',
            'tanggal_mulai' => '2026-07-01',
            'tanggal_selesai' => '2026-12-31',
            'aktif' => true,
        ]);

        $response = $this->actingAs($guru)->get(route('guru.jadwal.index'));

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Guru/Jadwal/Index')
            ->has('jadwalMingguan')
            ->has('jadwalHariIni')
            ->has('piketHariIni')
            ->has('tahunAjaranAktif')
            ->has('hariIniIso')
        );
    }

    public function test_only_slots_belonging_to_logged_in_guru_and_active_version_are_loaded(): void
    {
        $guruA = User::factory()->create(['role' => 'guru', 'aktif' => true]);
        $guruB = User::factory()->create(['role' => 'guru', 'aktif' => true]);

        $tahunAjaran = TahunAjaran::create([
            'nama' => '2026/2027',
            'semester' => 'Ganjil',
            'tanggal_mulai' => '2026-07-01',
            'tanggal_selesai' => '2026-12-31',
            'aktif' => true,
        ]);

        $versiAktif = JadwalVersi::create([
            'nama' => 'Jadwal Reguler V1',
            'berlaku_mulai' => '2026-07-01',
            'berlaku_sampai' => '2026-12-31',
            'status' => 'aktif',
        ]);

        $versiDraf = JadwalVersi::create([
            'nama' => 'Jadwal Uji Coba',
            'berlaku_mulai' => '2026-07-01',
            'berlaku_sampai' => '2026-12-31',
            'status' => 'draf',
        ]);

        $kelas = Kelas::create([
            'nama' => 'VII-A',
            'tingkat' => 7,
            'tahun_ajaran_id' => $tahunAjaran->id,
        ]);

        $mapelA = Mapel::create([
            'kode' => 'MAT01',
            'nama' => 'Matematika',
            'kelompok_kurikulum' => 'A',
        ]);

        $mapelB = Mapel::create([
            'kode' => 'IPA01',
            'nama' => 'Ilmu Pengetahuan Alam',
            'kelompok_kurikulum' => 'A',
        ]);

        $jam1 = JamPelajaran::create([
            'jam_ke' => 1,
            'mulai' => '07:00:00',
            'selesai' => '07:40:00',
            'kelompok_hari' => 'senin-kamis',
        ]);

        $jam2 = JamPelajaran::create([
            'jam_ke' => 2,
            'mulai' => '07:40:00',
            'selesai' => '08:20:00',
            'kelompok_hari' => 'senin-kamis',
        ]);

        // Slot 1: Guru A, versi aktif (Harus muncul)
        JadwalSlot::create([
            'versi_id' => $versiAktif->id,
            'hari' => 1,
            'jam_pelajaran_id' => $jam1->id,
            'kelas_id' => $kelas->id,
            'mapel_id' => $mapelA->id,
            'guru_id' => $guruA->id,
            'durasi' => 1,
        ]);

        // Slot 2: Guru B, versi aktif (Tidak boleh muncul untuk Guru A)
        JadwalSlot::create([
            'versi_id' => $versiAktif->id,
            'hari' => 1,
            'jam_pelajaran_id' => $jam2->id,
            'kelas_id' => $kelas->id,
            'mapel_id' => $mapelB->id,
            'guru_id' => $guruB->id,
            'durasi' => 1,
        ]);

        // Slot 3: Guru A, versi draf (Tidak boleh muncul karena status bukan aktif)
        JadwalSlot::create([
            'versi_id' => $versiDraf->id,
            'hari' => 2,
            'jam_pelajaran_id' => $jam1->id,
            'kelas_id' => $kelas->id,
            'mapel_id' => $mapelA->id,
            'guru_id' => $guruA->id,
            'durasi' => 1,
        ]);

        $response = $this->actingAs($guruA)->get(route('guru.jadwal.index'));

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Guru/Jadwal/Index')
            ->has('jadwalMingguan', 5)
            ->has('jadwalMingguan.1', 1)
            ->where('jadwalMingguan.1.0.mapel.kode', 'MAT01')
            ->has('jadwalMingguan.2', 0)
            ->missing('jadwalMingguan.6')
        );
    }

    public function test_piket_hari_ini_is_loaded_with_clean_wa_and_link(): void
    {
        Carbon::setTestNow(Carbon::create(2026, 11, 16, 8, 0, 0, config('absensi.timezone', 'Asia/Jakarta')));

        try {
            $guru = User::factory()->create(['role' => 'guru', 'aktif' => true]);
            $hariIniIso = Carbon::now()->dayOfWeekIso;

            $tahunAjaran = TahunAjaran::create([
                'nama' => '2026/2027',
                'semester' => 'Ganjil',
                'tanggal_mulai' => '2026-07-01',
                'tanggal_selesai' => '2026-12-31',
                'aktif' => true,
            ]);

            $guruPiket = User::factory()->create([
                'nama' => 'Pak Ahmad Piket',
                'role' => 'guru_piket',
                'no_wa' => '0812-3456-7890',
                'aktif' => true,
            ]);

            GuruPiket::create([
                'user_id' => $guruPiket->id,
                'hari' => $hariIniIso,
                'tahun_ajaran_id' => $tahunAjaran->id,
            ]);

            $response = $this->actingAs($guru)->get(route('guru.jadwal.index'));

            $response->assertStatus(200);
            $response->assertInertia(fn (Assert $page) => $page
                ->component('Guru/Jadwal/Index')
                ->has('piketHariIni', 1)
                ->where('piketHariIni.0.user.clean_wa', '6281234567890')
                ->where('piketHariIni.0.user.wa_link', 'https://wa.me/6281234567890')
            );
        } finally {
            Carbon::setTestNow();
        }
    }

    public function test_contiguous_multi_jp_slots_are_merged_into_single_block_card(): void
    {
        $tz = config('absensi.timezone', 'Asia/Jakarta');
        Carbon::setTestNow(Carbon::create(2026, 12, 8, 12, 16, 0, $tz)); // Selasa

        try {
            $guru = User::factory()->create(['role' => 'guru', 'aktif' => true]);

            $tahunAjaran = TahunAjaran::create([
                'nama' => '2026/2027',
                'semester' => 'Ganjil',
                'tanggal_mulai' => '2026-07-01',
                'tanggal_selesai' => '2026-12-31',
                'aktif' => true,
            ]);

            $versiAktif = JadwalVersi::create([
                'nama' => 'Jadwal Aktif',
                'berlaku_mulai' => '2026-07-01',
                'berlaku_sampai' => '2026-12-31',
                'status' => 'aktif',
            ]);

            $kelas = Kelas::create([
                'nama' => '8C',
                'tingkat' => 8,
                'tahun_ajaran_id' => $tahunAjaran->id,
                'sesi' => 'siang',
            ]);

            $mapel = Mapel::create([
                'kode' => 'CG',
                'nama' => 'Ceramah gufron',
                'kelompok_kurikulum' => 'A',
            ]);

            $times = [
                1 => ['12:05:00', '12:35:00'],
                2 => ['12:35:00', '13:05:00'],
                3 => ['13:05:00', '13:35:00'],
                4 => ['13:35:00', '14:05:00'],
            ];

            foreach ($times as $ke => [$mulai, $selesai]) {
                $jam = JamPelajaran::create([
                    'jam_ke' => $ke,
                    'sesi' => 'siang',
                    'hari' => 2,
                    'mulai' => $mulai,
                    'selesai' => $selesai,
                    'kelompok_hari' => 'senin-kamis',
                ]);

                JadwalSlot::create([
                    'versi_id' => $versiAktif->id,
                    'hari' => 2,
                    'jam_pelajaran_id' => $jam->id,
                    'kelas_id' => $kelas->id,
                    'mapel_id' => $mapel->id,
                    'guru_id' => $guru->id,
                    'durasi' => $ke === 1 ? 4 : 1,
                ]);
            }

            $response = $this->actingAs($guru)->get(route('guru.jadwal.index'));

            $response->assertStatus(200);
            $response->assertInertia(fn (Assert $page) => $page
                ->component('Guru/Jadwal/Index')
                ->has('jadwalHariIni', 1)
                ->where('jadwalHariIni.0.jumlah_jam', 4)
                ->where('jadwalHariIni.0.jam_ke_mulai', 1)
                ->where('jadwalHariIni.0.jam_ke_selesai', 4)
                ->where('jadwalHariIni.0.jam_pelajaran.mulai', '12:05:00')
                ->where('jadwalHariIni.0.jam_pelajaran.selesai', '14:05:00')
                ->has('jadwalMingguan.2', 1)
                ->where('jadwalMingguan.2.0.jumlah_jam', 4)
                ->where('jadwalMingguan.2.0.jam_ke_mulai', 1)
                ->where('jadwalMingguan.2.0.jam_ke_selesai', 4)
                ->where('jadwalMingguan.2.0.jam_pelajaran.mulai', '12:05:00')
                ->where('jadwalMingguan.2.0.jam_pelajaran.selesai', '14:05:00')
            );
        } finally {
            Carbon::setTestNow();
        }
    }
}

