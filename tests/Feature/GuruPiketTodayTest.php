<?php

namespace Tests\Feature;

use App\Models\GuruPiket;
use App\Models\JamPelajaran;
use App\Models\Kelas;
use App\Models\KodePengganti;
use App\Models\Mapel;
use App\Models\Sesi;
use App\Models\TahunAjaran;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class GuruPiketTodayTest extends TestCase
{
    use RefreshDatabase;

    protected User $guru;
    protected TahunAjaran $tahunAjaran;

    protected function setUp(): void
    {
        parent::setUp();

        Carbon::setTestNow(Carbon::create(2026, 11, 16, 8, 0, 0, config('absensi.timezone', 'Asia/Jakarta')));

        $this->guru = User::factory()->create([
            'role' => 'guru',
            'aktif' => true,
        ]);

        $this->tahunAjaran = TahunAjaran::create([
            'nama' => '2026/2027',
            'semester' => 'Ganjil',
            'tanggal_mulai' => '2026-07-15',
            'tanggal_selesai' => '2026-12-20',
            'aktif' => true,
        ]);
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();

        parent::tearDown();
    }

    public function test_only_assigned_guru_piket_for_today_and_active_year_appears_on_guru_dashboard(): void
    {
        $todayIso = Carbon::now()->dayOfWeekIso;
        $otherDayIso = $todayIso === 5 ? 1 : $todayIso + 1;

        // Guru Piket bertugas hari ini
        $piketToday = User::factory()->create([
            'nama' => 'Guru Piket Hari Ini',
            'role' => 'guru_piket',
            'aktif' => true,
            'no_wa' => '081234567890',
        ]);
        GuruPiket::create([
            'tahun_ajaran_id' => $this->tahunAjaran->id,
            'hari' => $todayIso,
            'user_id' => $piketToday->id,
        ]);

        // Guru Piket bertugas di hari lain
        $piketOtherDay = User::factory()->create([
            'nama' => 'Guru Piket Hari Lain',
            'role' => 'guru_piket',
            'aktif' => true,
            'no_wa' => '081987654321',
        ]);
        GuruPiket::create([
            'tahun_ajaran_id' => $this->tahunAjaran->id,
            'hari' => $otherDayIso,
            'user_id' => $piketOtherDay->id,
        ]);

        // Guru Piket di hari ini tapi tahun ajaran tidak aktif
        $tahunLama = TahunAjaran::create([
            'nama' => '2025/2026',
            'semester' => 'Genap',
            'tanggal_mulai' => '2026-01-05',
            'tanggal_selesai' => '2026-06-20',
            'aktif' => false,
        ]);
        $piketOldTa = User::factory()->create([
            'nama' => 'Guru Piket TA Lama',
            'role' => 'guru_piket',
            'aktif' => true,
            'no_wa' => '081222333444',
        ]);
        GuruPiket::create([
            'tahun_ajaran_id' => $tahunLama->id,
            'hari' => $todayIso,
            'user_id' => $piketOldTa->id,
        ]);

        $response = $this->actingAs($this->guru)->get(route('dashboard'));

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->component('Guru/Dashboard')
            ->has('piketHariIni', 1)
            ->where('piketHariIni.0.id', $piketToday->id)
            ->where('piketHariIni.0.nama', 'Guru Piket Hari Ini')
            ->where('piketHariIni.0.wa_phone', '6281234567890')
        );
    }

    public function test_inactive_guru_piket_or_missing_wa_does_not_appear(): void
    {
        $todayIso = Carbon::now()->dayOfWeekIso;

        // Inactive piket
        $inactivePiket = User::factory()->create([
            'role' => 'guru_piket',
            'aktif' => false,
            'no_wa' => '081234567891',
        ]);
        GuruPiket::create([
            'tahun_ajaran_id' => $this->tahunAjaran->id,
            'hari' => $todayIso,
            'user_id' => $inactivePiket->id,
        ]);

        // Missing no_wa
        $noWaPiket = User::factory()->create([
            'role' => 'guru_piket',
            'aktif' => true,
            'no_wa' => null,
        ]);
        GuruPiket::create([
            'tahun_ajaran_id' => $this->tahunAjaran->id,
            'hari' => $todayIso,
            'user_id' => $noWaPiket->id,
        ]);

        $response = $this->actingAs($this->guru)->get(route('dashboard'));

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->component('Guru/Dashboard')
            ->has('piketHariIni', 0)
        );
    }

    public function test_multitasking_guru_can_be_wali_kelas_piket_today_and_claim_replacement_code(): void
    {
        $todayIso = Carbon::now()->dayOfWeekIso;
        $todayDate = Carbon::now()->toDateString();

        $guruMultitasking = User::factory()->create([
            'nama' => 'Fawwaz Multitasking',
            'role' => 'guru',
            'aktif' => true,
            'no_wa' => '081233344455',
        ]);

        $kelasWali = Kelas::create([
            'nama' => 'VIII-A',
            'tingkat' => 8,
            'tahun_ajaran_id' => $this->tahunAjaran->id,
            'wali_kelas_id' => $guruMultitasking->id,
        ]);

        GuruPiket::create([
            'tahun_ajaran_id' => $this->tahunAjaran->id,
            'hari' => $todayIso,
            'sesi' => 'siang',
            'user_id' => $guruMultitasking->id,
        ]);

        // Guru biasa tanpa tugas piket ditolak di /piket/dashboard
        $this->actingAs($this->guru)
            ->get(route('piket.dashboard'))
            ->assertForbidden();

        // Guru multitasking melihat waliKelasList, jadwalPiketSaya, isTugasPiketHariIni di Guru/Dashboard
        $this->actingAs($guruMultitasking)
            ->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Guru/Dashboard')
                ->where('waliKelasList.0.id', $kelasWali->id)
                ->where('isTugasPiketHariIni', true)
                ->has('jadwalPiketSaya', 1)
            );

        // Guru multitasking bisa membuka /piket/dashboard
        $this->actingAs($guruMultitasking)
            ->get(route('piket.dashboard'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Piket/Dashboard')
                ->where('isTugasPiketHariIni', true)
            );

        // Guru multitasking bisa klaim kode pengganti milik guru lain hari ini
        $mapel = Mapel::create(['kode' => 'IPS', 'nama' => 'IPS', 'kelompok_kurikulum' => 'A']);
        $jam = JamPelajaran::create([
            'jam_ke' => 1,
            'mulai' => '07:30:00',
            'selesai' => '08:15:00',
            'kelompok_hari' => 'senin-kamis',
        ]);
        $sesiGuruLain = Sesi::create([
            'tanggal' => $todayDate,
            'kelas_id' => $kelasWali->id,
            'jam_pelajaran_id' => $jam->id,
            'mapel_id' => $mapel->id,
            'guru_id' => $this->guru->id,
            'status' => 'terjadwal',
        ]);
        KodePengganti::create([
            'sesi_id' => $sesiGuruLain->id,
            'kode' => '456789',
            'dibuat_oleh' => $this->guru->id,
            'berlaku_sampai' => Carbon::now()->addHours(2),
            'status' => 'aktif',
        ]);

        $this->actingAs($guruMultitasking)
            ->post(route('piket.klaim-kode'), ['kode' => '456789'])
            ->assertRedirect(route('guru.absen-sesi.show', $sesiGuruLain->id));

        $this->assertDatabaseHas('sesi', [
            'id' => $sesiGuruLain->id,
            'guru_pengganti_id' => $guruMultitasking->id,
            'status' => 'digantikan',
        ]);
    }
}

