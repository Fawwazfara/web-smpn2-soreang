<?php

namespace Tests\Feature;

use App\Models\JamPelajaran;
use App\Models\Kelas;
use App\Models\KodePengganti;
use App\Models\Mapel;
use App\Models\Sesi;
use App\Models\TahunAjaran;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class KodePenggantiTest extends TestCase
{
    use RefreshDatabase;

    protected User $guruPemilik;
    protected User $guruLain;
    protected User $guruPiket;
    protected TahunAjaran $tahunAjaran;
    protected Kelas $kelas;
    protected JamPelajaran $jamPelajaran;
    protected Mapel $mapel;
    protected Sesi $sesi;

    protected function setUp(): void
    {
        parent::setUp();

        $this->tahunAjaran = TahunAjaran::create([
            'nama' => '2026/2027',
            'semester' => 'Ganjil',
            'tanggal_mulai' => '2026-07-15',
            'tanggal_selesai' => '2026-12-20',
            'aktif' => true,
        ]);

        $this->guruPemilik = User::factory()->create([
            'role' => 'guru',
            'aktif' => true,
        ]);

        $this->guruLain = User::factory()->create([
            'role' => 'guru',
            'aktif' => true,
        ]);

        $this->guruPiket = User::factory()->create([
            'role' => 'guru',
            'aktif' => true,
            'no_wa' => '081234567890',
        ]);

        \App\Models\GuruPiket::create([
            'tahun_ajaran_id' => $this->tahunAjaran->id,
            'hari' => Carbon::today()->dayOfWeekIso,
            'user_id' => $this->guruPiket->id,
        ]);

        $this->kelas = Kelas::create([
            'nama' => 'VII-B',
            'tingkat' => 7,
            'tahun_ajaran_id' => $this->tahunAjaran->id,
        ]);

        $this->jamPelajaran = JamPelajaran::create([
            'jam_ke' => 2,
            'mulai' => '08:30:00',
            'selesai' => '23:59:59', // Masih berlaku untuk hari ini
            'kelompok_hari' => 'senin-kamis',
        ]);

        $this->mapel = Mapel::create([
            'kode' => 'IPA-7',
            'nama' => 'Ilmu Pengetahuan Alam',
            'kelompok_kurikulum' => 'Umum',
        ]);

        $this->sesi = Sesi::create([
            'tanggal' => Carbon::today()->toDateString(),
            'kelas_id' => $this->kelas->id,
            'jam_pelajaran_id' => $this->jamPelajaran->id,
            'mapel_id' => $this->mapel->id,
            'guru_id' => $this->guruPemilik->id,
            'status' => 'terjadwal',
        ]);
    }

    public function test_only_session_owner_can_generate_replacement_code(): void
    {
        // Guru lain mencoba generate kode untuk sesi milik guruPemilik
        $response = $this->actingAs($this->guruLain)->post(route('sesi.generate-kode', $this->sesi->id));
        $response->assertStatus(403);

        // Guru pemilik berhasil generate kode
        $responseOwner = $this->actingAs($this->guruPemilik)->post(route('sesi.generate-kode', $this->sesi->id));
        $responseOwner->assertSessionHas('generated_kode');

        $this->assertDatabaseHas('kode_pengganti', [
            'sesi_id' => $this->sesi->id,
            'dibuat_oleh' => $this->guruPemilik->id,
            'status' => 'aktif',
        ]);
    }

    public function test_generated_code_format_is_exactly_6_numeric_digits(): void
    {
        $this->actingAs($this->guruPemilik)->post(route('sesi.generate-kode', $this->sesi->id));

        $kodeRecord = KodePengganti::where('sesi_id', $this->sesi->id)->first();
        $this->assertNotNull($kodeRecord);
        $this->assertEquals(6, strlen($kodeRecord->kode));
        $this->assertMatchesRegularExpression('/^[0-9]{6}$/', $kodeRecord->kode);
    }

    public function test_expired_code_cannot_be_claimed(): void
    {
        // Kode yang berlaku_sampai-nya sudah lewat
        $expiredKode = KodePengganti::create([
            'sesi_id' => $this->sesi->id,
            'kode' => '123456',
            'dibuat_oleh' => $this->guruPemilik->id,
            'berlaku_sampai' => Carbon::now()->subMinutes(10),
            'status' => 'aktif',
        ]);

        $response = $this->actingAs($this->guruPiket)->post(route('piket.klaim-kode'), [
            'kode' => '123456',
        ]);

        $response->assertSessionHasErrors('kode');
        $this->assertDatabaseHas('kode_pengganti', [
            'id' => $expiredKode->id,
            'status' => 'aktif',
            'diklaim_oleh' => null,
        ]);
    }

    public function test_guru_piket_can_claim_valid_code_and_unlock_session(): void
    {
        $validKode = KodePengganti::create([
            'sesi_id' => $this->sesi->id,
            'kode' => '654321',
            'dibuat_oleh' => $this->guruPemilik->id,
            'berlaku_sampai' => Carbon::now()->addHours(2),
            'status' => 'aktif',
        ]);

        $response = $this->actingAs($this->guruPiket)->post(route('piket.klaim-kode'), [
            'kode' => '654321',
        ]);

        $response->assertSessionHas('success');

        // Status kode menjadi terpakai
        $this->assertDatabaseHas('kode_pengganti', [
            'id' => $validKode->id,
            'kode' => '654321',
            'status' => 'terpakai',
            'diklaim_oleh' => $this->guruPiket->id,
        ]);

        // Sesi tercatat memiliki guru_pengganti_id dan status digantikan
        $this->assertDatabaseHas('sesi', [
            'id' => $this->sesi->id,
            'guru_pengganti_id' => $this->guruPiket->id,
            'status' => 'digantikan',
        ]);
    }

    public function test_code_cannot_be_claimed_twice_single_use(): void
    {
        $singleUseKode = KodePengganti::create([
            'sesi_id' => $this->sesi->id,
            'kode' => '999888',
            'dibuat_oleh' => $this->guruPemilik->id,
            'diklaim_oleh' => $this->guruPiket->id,
            'berlaku_sampai' => Carbon::now()->addHours(1),
            'diklaim_pada' => Carbon::now(),
            'status' => 'terpakai',
        ]);

        $anotherPiket = User::factory()->create([
            'role' => 'guru',
            'aktif' => true,
            'no_wa' => '081299998888',
        ]);
        \App\Models\GuruPiket::create([
            'tahun_ajaran_id' => $this->tahunAjaran->id,
            'hari' => Carbon::today()->dayOfWeekIso,
            'user_id' => $anotherPiket->id,
        ]);

        $response = $this->actingAs($anotherPiket)->post(route('piket.klaim-kode'), [
            'kode' => '999888',
        ]);

        $response->assertSessionHasErrors('kode');
    }

    public function test_regenerating_code_invalidates_previous_active_code_as_kadaluarsa(): void
    {
        $this->actingAs($this->guruPemilik)->post(route('sesi.generate-kode', $this->sesi->id));
        $firstKode = KodePengganti::where('sesi_id', $this->sesi->id)->first();
        $this->assertNotNull($firstKode);
        $this->assertEquals('aktif', $firstKode->status);

        $this->actingAs($this->guruPemilik)->post(route('sesi.generate-kode', $this->sesi->id));

        $this->assertDatabaseHas('kode_pengganti', [
            'id' => $firstKode->id,
            'status' => 'kadaluarsa',
        ]);

        $activeCount = KodePengganti::where('sesi_id', $this->sesi->id)
            ->where('status', 'aktif')
            ->count();
        $this->assertEquals(1, $activeCount);
    }

    public function test_code_is_only_valid_for_its_own_session_and_cannot_unlock_another_session(): void
    {
        $kelasLain = Kelas::create([
            'nama' => 'VIII-C',
            'tingkat' => 8,
            'tahun_ajaran_id' => $this->tahunAjaran->id,
        ]);

        $sesiLain = Sesi::create([
            'tanggal' => Carbon::today()->toDateString(),
            'kelas_id' => $kelasLain->id,
            'jam_pelajaran_id' => $this->jamPelajaran->id,
            'mapel_id' => $this->mapel->id,
            'guru_id' => $this->guruLain->id,
            'status' => 'terjadwal',
        ]);

        $validKode = KodePengganti::create([
            'sesi_id' => $this->sesi->id,
            'kode' => '777888',
            'dibuat_oleh' => $this->guruPemilik->id,
            'berlaku_sampai' => Carbon::now()->addHours(2),
            'status' => 'aktif',
        ]);

        // Coba klaim kode milik $this->sesi untuk membuka $sesiLain
        $mismatchResponse = $this->actingAs($this->guruPiket)->post(route('piket.klaim-kode'), [
            'kode' => '777888',
            'sesi_id' => $sesiLain->id,
        ]);

        $mismatchResponse->assertSessionHasErrors('kode');
        $this->assertNull($sesiLain->fresh()->guru_pengganti_id);
        $this->assertNull($this->sesi->fresh()->guru_pengganti_id);
        $this->assertEquals('aktif', $validKode->fresh()->status);

        // Klaim untuk sesi yang benar berhasil dan hanya membuka sesi tersebut
        $validResponse = $this->actingAs($this->guruPiket)->post(route('piket.klaim-kode'), [
            'kode' => '777888',
            'sesi_id' => $this->sesi->id,
        ]);

        $validResponse->assertSessionHas('success');
        $this->assertEquals($this->guruPiket->id, $this->sesi->fresh()->guru_pengganti_id);
        $this->assertNull($sesiLain->fresh()->guru_pengganti_id);
    }

    public function test_claim_code_is_rate_limited_after_five_failed_attempts(): void
    {
        $validKode = KodePengganti::create([
            'sesi_id' => $this->sesi->id,
            'kode' => '112233',
            'dibuat_oleh' => $this->guruPemilik->id,
            'berlaku_sampai' => Carbon::now()->addHours(2),
            'status' => 'aktif',
        ]);

        // 5 percobaan salah berturut-turut
        for ($i = 0; $i < 5; $i++) {
            $res = $this->actingAs($this->guruPiket)->post(route('piket.klaim-kode'), [
                'kode' => '00000'.$i,
            ]);
            $res->assertSessionHasErrors('kode');
        }

        // Percobaan ke-6 diblokir oleh rate limiter meskipun kodenya benar
        $blockedResponse = $this->actingAs($this->guruPiket)->post(route('piket.klaim-kode'), [
            'kode' => '112233',
        ]);

        $blockedResponse->assertSessionHasErrors('kode');
        $this->assertEquals('aktif', $validKode->fresh()->status);
        $this->assertNull($this->sesi->fresh()->guru_pengganti_id);
    }

    public function test_cannot_generate_replacement_code_when_same_day_session_has_ended(): void
    {
        $tz = config('absensi.timezone', 'Asia/Jakarta');
        Carbon::setTestNow(Carbon::create(2026, 12, 14, 16, 22, 0, $tz));

        try {
            $jamPagi = JamPelajaran::create([
                'jam_ke' => 3,
                'mulai' => '07:20:00',
                'selesai' => '08:20:00',
                'kelompok_hari' => 'senin-kamis',
            ]);

            $sesiPagi = Sesi::create([
                'tanggal' => '2026-12-14',
                'kelas_id' => $this->kelas->id,
                'jam_pelajaran_id' => $jamPagi->id,
                'mapel_id' => $this->mapel->id,
                'guru_id' => $this->guruPemilik->id,
                'status' => 'terjadwal',
            ]);

            $response = $this->actingAs($this->guruPemilik)->post(route('sesi.generate-kode', $sesiPagi->id));

            $response->assertSessionHas('error');
            $response->assertSessionMissing('generated_kode');
            $this->assertDatabaseMissing('kode_pengganti', ['sesi_id' => $sesiPagi->id]);
        } finally {
            Carbon::setTestNow();
        }
    }

    public function test_generate_replacement_code_uses_merged_block_end_time(): void
    {
        $tz = config('absensi.timezone', 'Asia/Jakarta');
        Carbon::setTestNow(Carbon::create(2026, 12, 14, 8, 0, 0, $tz));

        try {
            $jam1 = JamPelajaran::create([
                'jam_ke' => 10,
                'mulai' => '07:20:00',
                'selesai' => '07:50:00',
                'kelompok_hari' => 'senin-kamis',
                'sesi' => 'pagi',
            ]);

            $jam2 = JamPelajaran::create([
                'jam_ke' => 11,
                'mulai' => '07:50:00',
                'selesai' => '08:20:00',
                'kelompok_hari' => 'senin-kamis',
                'sesi' => 'pagi',
            ]);

            $sesi1 = Sesi::create([
                'tanggal' => '2026-12-14',
                'kelas_id' => $this->kelas->id,
                'jam_pelajaran_id' => $jam1->id,
                'mapel_id' => $this->mapel->id,
                'guru_id' => $this->guruPemilik->id,
                'status' => 'terjadwal',
            ]);

            Sesi::create([
                'tanggal' => '2026-12-14',
                'kelas_id' => $this->kelas->id,
                'jam_pelajaran_id' => $jam2->id,
                'mapel_id' => $this->mapel->id,
                'guru_id' => $this->guruPemilik->id,
                'status' => 'terjadwal',
            ]);

            $response = $this->actingAs($this->guruPemilik)->post(route('sesi.generate-kode', $sesi1->id));

            $response->assertSessionHas('generated_kode');
            $kodeRecord = KodePengganti::where('sesi_id', $sesi1->id)->firstOrFail();
            $this->assertEquals('2026-12-14 08:20:00', $kodeRecord->berlaku_sampai->timezone($tz)->format('Y-m-d H:i:s'));
        } finally {
            Carbon::setTestNow();
        }
    }

    public function test_guru_dashboard_enriches_sesi_hari_ini_with_attendance_and_time_status(): void
    {
        $tz = config('absensi.timezone', 'Asia/Jakarta');
        Carbon::setTestNow(Carbon::create(2026, 12, 14, 16, 20, 0, $tz));

        try {
            $guruTest = User::factory()->create([
                'role' => 'guru',
                'aktif' => true,
            ]);

            $jamSelesai = JamPelajaran::create([
                'jam_ke' => 1,
                'mulai' => '07:20:00',
                'selesai' => '08:20:00',
                'kelompok_hari' => 'senin-kamis',
                'sesi' => 'pagi',
            ]);

            $jamBerlangsung = JamPelajaran::create([
                'jam_ke' => 5,
                'mulai' => '16:00:00',
                'selesai' => '16:30:00',
                'kelompok_hari' => 'senin-kamis',
                'sesi' => 'siang',
            ]);

            $jamBelum = JamPelajaran::create([
                'jam_ke' => 9,
                'mulai' => '16:45:00',
                'selesai' => '17:15:00',
                'kelompok_hari' => 'senin-kamis',
                'sesi' => 'siang',
            ]);

            Sesi::create([
                'tanggal' => '2026-12-14',
                'kelas_id' => $this->kelas->id,
                'jam_pelajaran_id' => $jamSelesai->id,
                'mapel_id' => $this->mapel->id,
                'guru_id' => $guruTest->id,
                'status' => 'terjadwal',
            ]);

            Sesi::create([
                'tanggal' => '2026-12-14',
                'kelas_id' => $this->kelas->id,
                'jam_pelajaran_id' => $jamBerlangsung->id,
                'mapel_id' => $this->mapel->id,
                'guru_id' => $guruTest->id,
                'status' => 'terjadwal',
            ]);

            Sesi::create([
                'tanggal' => '2026-12-14',
                'kelas_id' => $this->kelas->id,
                'jam_pelajaran_id' => $jamBelum->id,
                'mapel_id' => $this->mapel->id,
                'guru_id' => $guruTest->id,
                'status' => 'terjadwal',
            ]);

            $this->actingAs($guruTest)
                ->get(route('dashboard'))
                ->assertOk()
                ->assertInertia(fn (Assert $page) => $page
                    ->component('Guru/Dashboard')
                    ->has('sesiHariIni', 3)
                    ->where('sesiHariIni.0.status_waktu', 'selesai')
                    ->where('sesiHariIni.0.bisa_absen', false)
                    ->where('sesiHariIni.0.status_absen', 'terlewat')
                    ->where('sesiHariIni.1.status_waktu', 'sedang_berlangsung')
                    ->where('sesiHariIni.1.bisa_absen', true)
                    ->where('sesiHariIni.1.status_absen', 'bisa_mulai')
                    ->where('sesiHariIni.2.status_waktu', 'belum_mulai')
                    ->where('sesiHariIni.2.bisa_absen', false)
                    ->where('sesiHariIni.2.status_absen', 'belum_jamnya')
                );
        } finally {
            Carbon::setTestNow();
        }
    }
}

