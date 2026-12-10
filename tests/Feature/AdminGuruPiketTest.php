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
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminGuruPiketTest extends TestCase
{
    use RefreshDatabase;

    protected User $admin;
    protected User $guruPiket;
    protected TahunAjaran $tahunAjaran;

    protected function setUp(): void
    {
        parent::setUp();

        // Setup Admin
        $this->admin = User::factory()->create([
            'role' => 'admin',
            'aktif' => true,
        ]);

        // Setup Tahun Ajaran Aktif
        $this->tahunAjaran = TahunAjaran::create([
            'nama' => '2026/2027',
            'semester' => 'Ganjil',
            'tanggal_mulai' => '2026-07-15',
            'tanggal_selesai' => '2026-12-20',
            'aktif' => true,
        ]);

        // Setup User dengan role guru_piket valid
        $this->guruPiket = User::factory()->create([
            'role' => 'guru_piket',
            'aktif' => true,
            'no_wa' => '081234567890',
        ]);
    }

    public function test_admin_can_view_guru_piket_page(): void
    {
        $response = $this->actingAs($this->admin)->get(route('admin.guru-piket.index'));

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->component('Admin/GuruPiket/Index')
            ->has('jadwalPiket')
            ->has('daftarGuruPiket')
            ->has('tahunAjaranAktif')
        );
    }

    public function test_non_admin_cannot_access_guru_piket_page(): void
    {
        $guruBiasa = User::factory()->create([
            'role' => 'guru',
            'aktif' => true,
        ]);

        $response = $this->actingAs($guruBiasa)->get(route('admin.guru-piket.index'));
        $response->assertStatus(403);
    }

    public function test_admin_can_assign_guru_piket(): void
    {
        $response = $this->actingAs($this->admin)->post(route('admin.guru-piket.store'), [
            'tahun_ajaran_id' => $this->tahunAjaran->id,
            'hari' => 1, // Senin
            'user_id' => $this->guruPiket->id,
        ]);

        $response->assertRedirect(route('admin.guru-piket.index', ['tahun_ajaran_id' => $this->tahunAjaran->id]));
        $this->assertDatabaseHas('guru_piket', [
            'tahun_ajaran_id' => $this->tahunAjaran->id,
            'hari' => 1,
            'user_id' => $this->guruPiket->id,
        ]);
    }

    public function test_cannot_assign_duplicate_guru_piket_on_same_day_and_academic_year(): void
    {
        GuruPiket::create([
            'tahun_ajaran_id' => $this->tahunAjaran->id,
            'hari' => 1,
            'user_id' => $this->guruPiket->id,
        ]);

        $response = $this->actingAs($this->admin)->post(route('admin.guru-piket.store'), [
            'tahun_ajaran_id' => $this->tahunAjaran->id,
            'hari' => 1,
            'user_id' => $this->guruPiket->id,
        ]);

        $response->assertSessionHasErrors('user_id');
        $this->assertCount(1, GuruPiket::where([
            'tahun_ajaran_id' => $this->tahunAjaran->id,
            'hari' => 1,
            'user_id' => $this->guruPiket->id,
        ])->get());
    }

    public function test_cannot_assign_non_teaching_role_to_piket(): void
    {
        $tendik = User::factory()->create([
            'role' => 'tendik',
            'aktif' => true,
            'no_wa' => '081234567899',
        ]);

        $response = $this->actingAs($this->admin)->post(route('admin.guru-piket.store'), [
            'tahun_ajaran_id' => $this->tahunAjaran->id,
            'hari' => 2,
            'user_id' => $tendik->id,
        ]);

        $response->assertSessionHasErrors('user_id');
        $this->assertDatabaseMissing('guru_piket', [
            'user_id' => $tendik->id,
        ]);
    }

    public function test_admin_can_assign_regular_guru_with_no_wa_to_piket(): void
    {
        $guruBiasa = User::factory()->create([
            'role' => 'guru',
            'aktif' => true,
            'no_wa' => '6281234567899',
        ]);

        $this->actingAs($this->admin)->post(route('admin.guru-piket.store'), [
            'tahun_ajaran_id' => $this->tahunAjaran->id,
            'hari' => 2,
            'sesi' => 'siang',
            'user_id' => $guruBiasa->id,
        ])->assertRedirect();

        $this->assertDatabaseHas('guru_piket', [
            'tahun_ajaran_id' => $this->tahunAjaran->id,
            'hari' => 2,
            'sesi' => 'siang',
            'user_id' => $guruBiasa->id,
        ]);
    }

    public function test_cannot_assign_same_guru_more_than_once_per_week(): void
    {
        $guruBiasa = User::factory()->create([
            'role' => 'guru',
            'aktif' => true,
            'no_wa' => '6281234567801',
        ]);

        $this->actingAs($this->admin)->post(route('admin.guru-piket.store'), [
            'tahun_ajaran_id' => $this->tahunAjaran->id,
            'hari' => 1,
            'sesi' => 'pagi',
            'user_id' => $guruBiasa->id,
        ])->assertRedirect();

        $this->actingAs($this->admin)->post(route('admin.guru-piket.store'), [
            'tahun_ajaran_id' => $this->tahunAjaran->id,
            'hari' => 3,
            'sesi' => 'siang',
            'user_id' => $guruBiasa->id,
        ])->assertSessionHasErrors('user_id');

        $this->assertCount(1, GuruPiket::where('user_id', $guruBiasa->id)->get());
    }

    public function test_cannot_assign_guru_piket_when_conflicting_with_teaching_shift(): void
    {
        $guruNgajar = User::factory()->create([
            'role' => 'guru',
            'aktif' => true,
            'no_wa' => '6281234567802',
        ]);

        $versi = JadwalVersi::create([
            'nama' => 'Versi Aktif',
            'berlaku_mulai' => '2026-07-01',
            'berlaku_sampai' => '2026-12-31',
            'status' => 'aktif',
        ]);
        $kelas = Kelas::create([
            'nama' => 'VIII-A',
            'tingkat' => 8,
            'tahun_ajaran_id' => $this->tahunAjaran->id,
        ]);
        $mapel = Mapel::create(['kode' => 'IPA', 'nama' => 'IPA', 'kelompok_kurikulum' => 'A']);
        $jamPagi = JamPelajaran::create([
            'jam_ke' => 1,
            'sesi' => 'pagi',
            'hari' => 2,
            'mulai' => '07:00:00',
            'selesai' => '07:45:00',
            'kelompok_hari' => 'senin-kamis',
        ]);

        JadwalSlot::create([
            'versi_id' => $versi->id,
            'hari' => 2,
            'jam_pelajaran_id' => $jamPagi->id,
            'kelas_id' => $kelas->id,
            'mapel_id' => $mapel->id,
            'guru_id' => $guruNgajar->id,
        ]);

        // Selasa Pagi bentrok dengan jadwal mengajar -> ditolak
        $this->actingAs($this->admin)->post(route('admin.guru-piket.store'), [
            'tahun_ajaran_id' => $this->tahunAjaran->id,
            'hari' => 2,
            'sesi' => 'pagi',
            'user_id' => $guruNgajar->id,
        ])->assertSessionHasErrors('user_id');

        // Selasa Siang tidak ada jadwal mengajar -> diperbolehkan
        $this->actingAs($this->admin)->post(route('admin.guru-piket.store'), [
            'tahun_ajaran_id' => $this->tahunAjaran->id,
            'hari' => 2,
            'sesi' => 'siang',
            'user_id' => $guruNgajar->id,
        ])->assertRedirect();

        $this->assertDatabaseHas('guru_piket', [
            'user_id' => $guruNgajar->id,
            'hari' => 2,
            'sesi' => 'siang',
        ]);
    }

    public function test_cannot_assign_inactive_guru_piket(): void
    {
        $inactiveGuru = User::factory()->create([
            'role' => 'guru_piket',
            'aktif' => false,
            'no_wa' => '081234567888',
        ]);

        $response = $this->actingAs($this->admin)->post(route('admin.guru-piket.store'), [
            'tahun_ajaran_id' => $this->tahunAjaran->id,
            'hari' => 3,
            'user_id' => $inactiveGuru->id,
        ]);

        $response->assertSessionHasErrors('user_id');
        $this->assertDatabaseMissing('guru_piket', [
            'user_id' => $inactiveGuru->id,
        ]);
    }

    public function test_cannot_assign_guru_piket_without_no_wa(): void
    {
        $noWaGuru = User::factory()->create([
            'role' => 'guru_piket',
            'aktif' => true,
            'no_wa' => null,
        ]);

        $response = $this->actingAs($this->admin)->post(route('admin.guru-piket.store'), [
            'tahun_ajaran_id' => $this->tahunAjaran->id,
            'hari' => 4,
            'user_id' => $noWaGuru->id,
        ]);

        $response->assertSessionHasErrors('user_id');
        $this->assertDatabaseMissing('guru_piket', [
            'user_id' => $noWaGuru->id,
        ]);
    }

    public function test_cannot_assign_guru_piket_on_saturday_or_sunday(): void
    {
        foreach ([6, 7] as $weekendDay) {
            $response = $this->actingAs($this->admin)->post(route('admin.guru-piket.store'), [
                'tahun_ajaran_id' => $this->tahunAjaran->id,
                'hari' => $weekendDay,
                'user_id' => $this->guruPiket->id,
            ]);

            $response->assertSessionHasErrors('hari');
            $this->assertDatabaseMissing('guru_piket', [
                'tahun_ajaran_id' => $this->tahunAjaran->id,
                'hari' => $weekendDay,
                'user_id' => $this->guruPiket->id,
            ]);
        }
    }

    public function test_admin_can_delete_guru_piket_assignment(): void
    {
        $piket = GuruPiket::create([
            'tahun_ajaran_id' => $this->tahunAjaran->id,
            'hari' => 1,
            'user_id' => $this->guruPiket->id,
        ]);

        $response = $this->actingAs($this->admin)->delete(route('admin.guru-piket.destroy', $piket->id));

        $response->assertRedirect(route('admin.guru-piket.index', ['tahun_ajaran_id' => $this->tahunAjaran->id]));
        $this->assertDatabaseMissing('guru_piket', [
            'id' => $piket->id,
        ]);
    }

    public function test_admin_can_assign_pagi_and_siang_piket_on_same_day(): void
    {
        $guruSiang = User::factory()->create([
            'role' => 'guru_piket',
            'aktif' => true,
            'no_wa' => '081299988877',
        ]);

        $this->actingAs($this->admin)->post(route('admin.guru-piket.store'), [
            'tahun_ajaran_id' => $this->tahunAjaran->id,
            'hari' => 1,
            'sesi' => 'pagi',
            'user_id' => $this->guruPiket->id,
        ])->assertRedirect();

        $this->actingAs($this->admin)->post(route('admin.guru-piket.store'), [
            'tahun_ajaran_id' => $this->tahunAjaran->id,
            'hari' => 1,
            'sesi' => 'siang',
            'user_id' => $guruSiang->id,
        ])->assertRedirect();

        $this->assertDatabaseHas('guru_piket', [
            'hari' => 1,
            'sesi' => 'pagi',
            'user_id' => $this->guruPiket->id,
        ]);

        $this->assertDatabaseHas('guru_piket', [
            'hari' => 1,
            'sesi' => 'siang',
            'user_id' => $guruSiang->id,
        ]);

        // Duplicate same user + same shift must fail
        $this->actingAs($this->admin)->post(route('admin.guru-piket.store'), [
            'tahun_ajaran_id' => $this->tahunAjaran->id,
            'hari' => 1,
            'sesi' => 'siang',
            'user_id' => $guruSiang->id,
        ])->assertSessionHasErrors('user_id');
    }
}

