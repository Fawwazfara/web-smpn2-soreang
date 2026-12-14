<?php

namespace Tests\Feature;

use App\Http\Controllers\Admin\JadwalController;
use App\Models\AbsenSiswa;
use App\Models\JadwalVersi;
use App\Models\JamPelajaran;
use App\Models\Kelas;
use App\Models\Mapel;
use App\Models\Sesi;
use App\Models\Siswa;
use App\Models\TahunAjaran;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AbsenSesiTest extends TestCase
{
    use RefreshDatabase;

    protected User $guru;
    protected User $guruLain;
    protected User $admin;
    protected Sesi $sesi;
    protected Kelas $kelas;
    protected Siswa $siswa1;
    protected Siswa $siswa2;

    protected function setUp(): void
    {
        parent::setUp();

        Carbon::setTestNow(Carbon::today(config('absensi.timezone', 'Asia/Jakarta'))->setTime(7, 15));

        $ta = TahunAjaran::create([
            'nama'           => '2026/2027',
            'semester'       => 'Ganjil',
            'tanggal_mulai'  => '2026-07-15',
            'tanggal_selesai'=> '2026-12-20',
            'aktif'          => true,
        ]);

        $this->guru = User::factory()->create(['role' => 'guru', 'aktif' => true]);
        $this->guruLain = User::factory()->create(['role' => 'guru', 'aktif' => true]);
        $this->admin = User::factory()->create(['role' => 'admin', 'aktif' => true]);

        $this->kelas = Kelas::create([
            'nama'           => 'VIII-A',
            'tingkat'        => 8,
            'tahun_ajaran_id'=> $ta->id,
        ]);

        $mapel = Mapel::create(['kode_mapel' => 'MTK', 'nama_mapel' => 'Matematika', 'kelompok_kurikulum' => 'A']);

        $jam = JamPelajaran::create([
            'jam_ke'       => 1,
            'waktu_mulai'  => '07:00',
            'waktu_selesai'=> '07:45',
            'kelompok_hari'=> 'senin-kamis',
        ]);

        $this->sesi = Sesi::create([
            'tanggal'        => now()->toDateString(),
            'kelas_id'       => $this->kelas->id,
            'jam_pelajaran_id'=> $jam->id,
            'mapel_id'       => $mapel->id,
            'guru_id'        => $this->guru->id,
            'status'         => 'terjadwal',
        ]);

        $this->siswa1 = Siswa::create(['nis' => '001', 'nama' => 'Andi', 'kelas_id' => $this->kelas->id, 'aktif' => true]);
        $this->siswa2 = Siswa::create(['nis' => '002', 'nama' => 'Budi', 'kelas_id' => $this->kelas->id, 'aktif' => true]);
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    public function test_guru_can_view_absen_sesi_show_page(): void
    {
        $response = $this->actingAs($this->guru)
            ->get(route('guru.absen-sesi.show', $this->sesi));

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page->component('Guru/AbsenSiswa/Index'));
    }

    public function test_guru_lain_cannot_view_absen_sesi(): void
    {
        $response = $this->actingAs($this->guruLain)
            ->get(route('guru.absen-sesi.show', $this->sesi));

        $response->assertStatus(403);
    }

    public function test_admin_can_view_absen_sesi(): void
    {
        $response = $this->actingAs($this->admin)
            ->get(route('guru.absen-sesi.show', $this->sesi));

        $response->assertStatus(200);
    }

    public function test_guru_can_store_absen(): void
    {
        $response = $this->actingAs($this->guru)
            ->post(route('guru.absen-sesi.store', $this->sesi), [
                'absen' => [
                    ['siswa_id' => $this->siswa1->id, 'status' => 'H', 'catatan' => ''],
                    ['siswa_id' => $this->siswa2->id, 'status' => 'A', 'catatan' => 'tanpa keterangan'],
                ],
                'jurnal_kbm' => 'Pembahasan bab 3',
            ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('absen_siswa', ['sesi_id' => $this->sesi->id, 'siswa_id' => $this->siswa1->id, 'status' => 'H']);
        $this->assertDatabaseHas('absen_siswa', ['sesi_id' => $this->sesi->id, 'siswa_id' => $this->siswa2->id, 'status' => 'A']);
    }

    public function test_status_sakit_generates_konfirmasi_token(): void
    {
        $this->actingAs($this->guru)
            ->post(route('guru.absen-sesi.store', $this->sesi), [
                'absen' => [
                    ['siswa_id' => $this->siswa1->id, 'status' => 'S', 'catatan' => 'Sakit demam'],
                ],
            ]);

        $absen = AbsenSiswa::where('sesi_id', $this->sesi->id)->where('siswa_id', $this->siswa1->id)->first();
        $this->assertNotNull($absen->konfirmasi_token);
        $this->assertEquals('menunggu', $absen->status_konfirmasi);
        $this->assertNotNull($absen->token_berlaku_sampai);
        $this->assertTrue($absen->token_berlaku_sampai->isFuture());
    }

    public function test_status_izin_generates_konfirmasi_token(): void
    {
        $this->actingAs($this->guru)
            ->post(route('guru.absen-sesi.store', $this->sesi), [
                'absen' => [
                    ['siswa_id' => $this->siswa2->id, 'status' => 'I', 'catatan' => 'Dispensasi lomba'],
                ],
            ]);

        $absen = AbsenSiswa::where('sesi_id', $this->sesi->id)->where('siswa_id', $this->siswa2->id)->first();
        $this->assertNotNull($absen->konfirmasi_token);
        $this->assertEquals('menunggu', $absen->status_konfirmasi);
    }

    public function test_status_alfa_generates_konfirmasi_token(): void
    {
        $this->actingAs($this->guru)
            ->post(route('guru.absen-sesi.store', $this->sesi), [
                'absen' => [
                    ['siswa_id' => $this->siswa1->id, 'status' => 'A', 'catatan' => 'Tanpa keterangan'],
                ],
            ]);

        $absen = AbsenSiswa::where('sesi_id', $this->sesi->id)->where('siswa_id', $this->siswa1->id)->first();
        $this->assertNotNull($absen->konfirmasi_token);
        $this->assertEquals('menunggu', $absen->status_konfirmasi);
        $this->assertNotNull($absen->token_berlaku_sampai);
        $this->assertTrue($absen->token_berlaku_sampai->isFuture());
    }

    public function test_existing_token_is_preserved_on_re_mark_si(): void
    {
        // First mark as S
        $this->actingAs($this->guru)
            ->post(route('guru.absen-sesi.store', $this->sesi), [
                'absen' => [['siswa_id' => $this->siswa1->id, 'status' => 'S', 'catatan' => '']],
            ]);

        $firstToken = AbsenSiswa::where('sesi_id', $this->sesi->id)->where('siswa_id', $this->siswa1->id)->value('konfirmasi_token');

        // Re-mark as I — token should be preserved (still valid)
        $this->actingAs($this->guru)
            ->post(route('guru.absen-sesi.store', $this->sesi), [
                'absen' => [['siswa_id' => $this->siswa1->id, 'status' => 'I', 'catatan' => '']],
            ]);

        $secondToken = AbsenSiswa::where('sesi_id', $this->sesi->id)->where('siswa_id', $this->siswa1->id)->value('konfirmasi_token');
        $this->assertEquals($firstToken, $secondToken);
    }

    public function test_marking_hadir_clears_token(): void
    {
        // Mark S first
        $this->actingAs($this->guru)
            ->post(route('guru.absen-sesi.store', $this->sesi), [
                'absen' => [['siswa_id' => $this->siswa1->id, 'status' => 'S', 'catatan' => '']],
            ]);

        // Then mark H
        $this->actingAs($this->guru)
            ->post(route('guru.absen-sesi.store', $this->sesi), [
                'absen' => [['siswa_id' => $this->siswa1->id, 'status' => 'H', 'catatan' => '']],
            ]);

        $absen = AbsenSiswa::where('sesi_id', $this->sesi->id)->where('siswa_id', $this->siswa1->id)->first();
        $this->assertNull($absen->konfirmasi_token);
    }

    public function test_guru_pengganti_can_store_absen(): void
    {
        $this->sesi->update(['guru_pengganti_id' => $this->guruLain->id]);

        $response = $this->actingAs($this->guruLain)
            ->post(route('guru.absen-sesi.store', $this->sesi), [
                'absen' => [
                    ['siswa_id' => $this->siswa1->id, 'status' => 'H', 'catatan' => ''],
                ],
            ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('absen_siswa', ['sesi_id' => $this->sesi->id, 'status' => 'H']);
    }

    public function test_guru_lain_cannot_store_absen(): void
    {
        $response = $this->actingAs($this->guruLain)
            ->post(route('guru.absen-sesi.store', $this->sesi), [
                'absen' => [['siswa_id' => $this->siswa1->id, 'status' => 'H', 'catatan' => '']],
            ]);

        $response->assertStatus(403);
    }

    public function test_unauthenticated_user_cannot_access_absen(): void
    {
        $this->get(route('guru.absen-sesi.show', $this->sesi))->assertRedirect('/login');
        $this->post(route('guru.absen-sesi.store', $this->sesi))->assertRedirect('/login');
    }

    public function test_newly_saved_multi_jp_slot_for_today_immediately_generates_single_merged_card(): void
    {
        $tz = config('absensi.timezone', 'Asia/Jakarta');
        Carbon::setTestNow(Carbon::create(2026, 12, 8, 12, 16, 0, $tz)); // Selasa

        try {
            $guruBaru = User::factory()->create(['role' => 'guru', 'aktif' => true]);
            $taAktif = TahunAjaran::where('aktif', true)->firstOrFail();

            $versiAktif = JadwalVersi::create([
                'nama' => 'Versi Aktif Test',
                'berlaku_mulai' => '2026-07-01',
                'berlaku_sampai' => '2026-12-31',
                'status' => 'aktif',
            ]);

            $kelasKosong = Kelas::create([
                'nama' => '8C',
                'tingkat' => 8,
                'tahun_ajaran_id' => $taAktif->id,
                'sesi' => 'siang',
            ]);

            $mapel = Mapel::create([
                'kode' => 'CG',
                'nama' => 'Ceramah gufron',
                'kelompok_kurikulum' => 'A',
            ]);

            $jamIds = [];
            $times = [
                1 => ['12:05:00', '12:35:00'],
                2 => ['12:35:00', '13:05:00'],
                3 => ['13:05:00', '13:35:00'],
                4 => ['13:35:00', '14:05:00'],
            ];
            foreach ($times as $ke => [$mulai, $selesai]) {
                $jamIds[$ke] = JamPelajaran::create([
                    'jam_ke' => $ke,
                    'sesi' => 'siang',
                    'hari' => 2,
                    'mulai' => $mulai,
                    'selesai' => $selesai,
                    'kelompok_hari' => 'senin-kamis',
                ])->id;
            }

            // Simulate cache already warmed before Admin adds today's slot
            JadwalController::ensureTodaySessionsGenerated();

            $this->actingAs($this->admin)->post(route('jadwal.slot.store', $versiAktif->id), [
                'hari' => 2,
                'jam_pelajaran_id' => $jamIds[1],
                'kelas_id' => $kelasKosong->id,
                'mapel_id' => $mapel->id,
                'guru_id' => $guruBaru->id,
                'durasi' => 4,
            ])->assertRedirect();

            $indexResponse = $this->actingAs($guruBaru)->get(route('guru.absen-sesi.index'));
            $indexResponse->assertStatus(200);
            $indexResponse->assertInertia(fn (Assert $page) => $page
                ->component('Guru/AbsenSiswa/Index')
                ->where('sesi', null)
                ->has('siswas', 0)
                ->has('sesiBerjalan', 1)
                ->where('sesiBerjalan.0.jumlah_jam', 4)
                ->where('sesiBerjalan.0.jam_ke_mulai', 1)
                ->where('sesiBerjalan.0.jam_ke_selesai', 4)
                ->where('sesiBerjalan.0.jam_pelajaran.mulai', '12:05:00')
                ->where('sesiBerjalan.0.jam_pelajaran.selesai', '14:05:00')
                ->where('sesiBerjalan.0.status_absen', 'bisa_mulai')
            );

            $firstBlockId = $indexResponse->viewData('page')['props']['sesiBerjalan'][0]['id'];
            $showResponse = $this->actingAs($guruBaru)->get(route('guru.absen-sesi.show', $firstBlockId));
            $showResponse->assertStatus(200);
            $showResponse->assertInertia(fn (Assert $page) => $page
                ->component('Guru/AbsenSiswa/Index')
                ->has('sesiBerjalan', 1)
                ->where('sesi.jumlah_jam', 4)
                ->where('sesi.jam_ke_mulai', 1)
                ->where('sesi.jam_ke_selesai', 4)
            );
        } finally {
            Carbon::setTestNow();
        }
    }

    public function test_contiguous_sessions_share_attendance_view_and_merge_to_one_card(): void
    {
        $tz = config('absensi.timezone', 'Asia/Jakarta');
        $today = Carbon::now($tz)->toDateString();

        $jam2 = JamPelajaran::create([
            'jam_ke' => 2,
            'sesi' => 'pagi',
            'mulai' => '07:45:00',
            'selesai' => '08:30:00',
            'kelompok_hari' => 'senin-kamis',
        ]);

        $sesi2 = Sesi::create([
            'tanggal' => $today,
            'kelas_id' => $this->kelas->id,
            'jam_pelajaran_id' => $jam2->id,
            'mapel_id' => $this->sesi->mapel_id,
            'guru_id' => $this->guru->id,
            'status' => 'terjadwal',
        ]);

        // Ensure first session matches block date if setUp ran on UTC boundary
        $this->sesi->update(['tanggal' => $today]);

        $this->actingAs($this->guru)->post(route('guru.absen-sesi.store', $this->sesi), [
            'absen' => [
                ['siswa_id' => $this->siswa1->id, 'status' => 'H', 'catatan' => ''],
                ['siswa_id' => $this->siswa2->id, 'status' => 'S', 'catatan' => 'Demam'],
            ],
            'jurnal_kbm' => 'Materi pecahan',
        ])->assertRedirect();

        // Visiting continuation session still shows only 1 block card and loads saved attendance from Jam ke-1
        $this->actingAs($this->guru)
            ->get(route('guru.absen-sesi.show', $sesi2))
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page) => $page
                ->component('Guru/AbsenSiswa/Index')
                ->has('sesiBerjalan', 1)
                ->where('sesiBerjalan.0.id', $this->sesi->id)
                ->where('sesiBerjalan.0.jumlah_jam', 2)
                ->where('sesi.id', $this->sesi->id)
                ->where("absenMap.{$this->siswa1->id}.status", 'H')
                ->where("absenMap.{$this->siswa2->id}.status", 'S')
            );
    }

    public function test_index_shows_all_classes_with_status_flags_without_loading_students(): void
    {
        $tz = config('absensi.timezone', 'Asia/Jakarta');
        $today = Carbon::now($tz)->toDateString();
        $ta = TahunAjaran::where('aktif', true)->firstOrFail();

        $kelasB = Kelas::create(['nama' => 'VIII-B', 'tingkat' => 8, 'tahun_ajaran_id' => $ta->id]);
        $kelasC = Kelas::create(['nama' => 'VIII-C', 'tingkat' => 8, 'tahun_ajaran_id' => $ta->id]);

        $jamOngoing = JamPelajaran::create([
            'jam_ke' => 2,
            'mulai' => '07:05:00',
            'selesai' => '07:45:00',
            'kelompok_hari' => 'senin-kamis',
        ]);
        $jamFuture = JamPelajaran::create([
            'jam_ke' => 5,
            'mulai' => '10:30:00',
            'selesai' => '11:15:00',
            'kelompok_hari' => 'senin-kamis',
        ]);

        // Sesi 1 (07:00) sudah diabsen
        AbsenSiswa::create([
            'sesi_id' => $this->sesi->id,
            'siswa_id' => $this->siswa1->id,
            'status' => 'H',
            'dicatat_oleh' => $this->guru->id,
            'waktu' => now(),
        ]);

        // Sesi 2 (07:45-08:30) sedang berlangsung dan belum diabsen
        Sesi::create([
            'tanggal' => $today,
            'kelas_id' => $kelasB->id,
            'jam_pelajaran_id' => $jamOngoing->id,
            'mapel_id' => $this->sesi->mapel_id,
            'guru_id' => $this->guru->id,
            'status' => 'terjadwal',
        ]);

        // Sesi 3 (10:30-11:15) belum jamnya
        Sesi::create([
            'tanggal' => $today,
            'kelas_id' => $kelasC->id,
            'jam_pelajaran_id' => $jamFuture->id,
            'mapel_id' => $this->sesi->mapel_id,
            'guru_id' => $this->guru->id,
            'status' => 'terjadwal',
        ]);

        $this->actingAs($this->guru)
            ->get(route('guru.absen-sesi.index'))
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page) => $page
                ->component('Guru/AbsenSiswa/Index')
                ->where('sesi', null)
                ->has('siswas', 0)
                ->has('sesiBerjalan', 3)
                ->where('sesiBerjalan.0.status_absen', 'sudah_diabsen')
                ->where('sesiBerjalan.0.sudah_diabsen', true)
                ->where('sesiBerjalan.1.status_absen', 'bisa_mulai')
                ->where('sesiBerjalan.1.bisa_absen', true)
                ->where('sesiBerjalan.2.status_absen', 'belum_jamnya')
                ->where('sesiBerjalan.2.bisa_absen', false)
            );
    }

    public function test_guru_can_view_upcoming_class_recap_but_cannot_store_before_start_time(): void
    {
        $tz = config('absensi.timezone', 'Asia/Jakarta');
        $today = Carbon::now($tz)->toDateString();

        $jamFuture = JamPelajaran::create([
            'jam_ke' => 6,
            'mulai' => '11:15:00',
            'selesai' => '12:00:00',
            'kelompok_hari' => 'senin-kamis',
        ]);

        $sesiFuture = Sesi::create([
            'tanggal' => $today,
            'kelas_id' => $this->kelas->id,
            'jam_pelajaran_id' => $jamFuture->id,
            'mapel_id' => $this->sesi->mapel_id,
            'guru_id' => $this->guru->id,
            'status' => 'terjadwal',
        ]);

        $this->actingAs($this->guru)
            ->get(route('guru.absen-sesi.show', $sesiFuture))
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page) => $page
                ->component('Guru/AbsenSiswa/Index')
                ->where('sesi.bisa_absen', false)
                ->where('sesi.status_absen', 'belum_jamnya')
                ->has('siswas', 2)
            );

        $this->actingAs($this->guru)
            ->post(route('guru.absen-sesi.store', $sesiFuture), [
                'absen' => [
                    ['siswa_id' => $this->siswa1->id, 'status' => 'H', 'catatan' => ''],
                ],
            ])
            ->assertSessionHasErrors('sesi');

        $this->assertDatabaseMissing('absen_siswa', ['sesi_id' => $sesiFuture->id]);
    }

    public function test_guru_can_edit_saved_absen(): void
    {
        $this->actingAs($this->guru)->post(route('guru.absen-sesi.store', $this->sesi), [
            'absen' => [
                ['siswa_id' => $this->siswa1->id, 'status' => 'H', 'catatan' => ''],
                ['siswa_id' => $this->siswa2->id, 'status' => 'A', 'catatan' => 'Belum masuk'],
            ],
            'jurnal_kbm' => 'Catatan awal',
        ])->assertRedirect();

        $this->actingAs($this->guru)->post(route('guru.absen-sesi.store', $this->sesi), [
            'absen' => [
                ['siswa_id' => $this->siswa1->id, 'status' => 'S', 'catatan' => 'Izin ke UKS'],
                ['siswa_id' => $this->siswa2->id, 'status' => 'H', 'catatan' => 'Ternyata hadir terlambat'],
            ],
            'jurnal_kbm' => 'Catatan revisi',
        ])->assertRedirect();

        $this->assertDatabaseHas('absen_siswa', [
            'sesi_id' => $this->sesi->id,
            'siswa_id' => $this->siswa1->id,
            'status' => 'S',
            'catatan' => 'Izin ke UKS',
        ]);
        $this->assertDatabaseHas('absen_siswa', [
            'sesi_id' => $this->sesi->id,
            'siswa_id' => $this->siswa2->id,
            'status' => 'H',
            'catatan' => 'Ternyata hadir terlambat',
        ]);
        $this->assertDatabaseHas('sesi', [
            'id' => $this->sesi->id,
            'alasan' => 'Catatan revisi',
        ]);
    }

    public function test_guru_cannot_store_absen_after_session_ended_e_g_at_night(): void
    {
        $tz = config('absensi.timezone', 'Asia/Jakarta');
        Carbon::setTestNow(Carbon::today($tz)->setTime(21, 0));

        $this->actingAs($this->guru)
            ->get(route('guru.absen-sesi.index'))
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page) => $page
                ->where('sesiBerjalan.0.status_waktu', 'selesai')
                ->where('sesiBerjalan.0.bisa_absen', false)
                ->where('sesiBerjalan.0.status_absen', 'terlewat')
            );

        $this->actingAs($this->guru)
            ->get(route('guru.absen-sesi.show', $this->sesi))
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page) => $page
                ->where('sesi.status_waktu', 'selesai')
                ->where('sesi.bisa_absen', false)
            );

        $this->actingAs($this->guru)
            ->post(route('guru.absen-sesi.store', $this->sesi), [
                'absen' => [
                    ['siswa_id' => $this->siswa1->id, 'status' => 'H', 'catatan' => ''],
                ],
            ])
            ->assertSessionHasErrors('sesi');

        $this->assertDatabaseMissing('absen_siswa', ['sesi_id' => $this->sesi->id]);
    }

    public function test_guru_cannot_edit_saved_absen_after_session_ended(): void
    {
        $tz = config('absensi.timezone', 'Asia/Jakarta');

        // 07:15 — sedang jadwal (07:00-07:45), simpan awal berhasil
        $this->actingAs($this->guru)->post(route('guru.absen-sesi.store', $this->sesi), [
            'absen' => [
                ['siswa_id' => $this->siswa1->id, 'status' => 'H', 'catatan' => ''],
                ['siswa_id' => $this->siswa2->id, 'status' => 'H', 'catatan' => ''],
            ],
        ])->assertRedirect();

        // 07:46 — jadwal selesai, show menjadi read-only dan edit ditolak
        Carbon::setTestNow(Carbon::today($tz)->setTime(7, 46));

        $this->actingAs($this->guru)
            ->get(route('guru.absen-sesi.show', $this->sesi))
            ->assertStatus(200)
            ->assertInertia(fn (Assert $page) => $page
                ->where('sesi.sudah_diabsen', true)
                ->where('sesi.bisa_absen', false)
                ->where('sesi.status_waktu', 'selesai')
            );

        $this->actingAs($this->guru)->post(route('guru.absen-sesi.store', $this->sesi), [
            'absen' => [
                ['siswa_id' => $this->siswa1->id, 'status' => 'A', 'catatan' => 'Ubah setelah selesai'],
            ],
        ])->assertSessionHasErrors('sesi');

        $this->assertDatabaseHas('absen_siswa', [
            'sesi_id' => $this->sesi->id,
            'siswa_id' => $this->siswa1->id,
            'status' => 'H',
        ]);
    }

    public function test_piket_shift_mode_locks_regular_classes_and_pins_titipan_with_pin_until_claimed(): void
    {
        $tz = config('absensi.timezone', 'Asia/Jakarta');
        Carbon::setTestNow(Carbon::create(2026, 12, 8, 13, 0, 0, $tz)); // Selasa siang

        $ta = TahunAjaran::where('aktif', true)->firstOrFail();
        $todayStr = Carbon::now($tz)->toDateString();

        $guruPiket = User::factory()->create(['role' => 'guru', 'aktif' => true, 'no_wa' => '628111111111']);
        $guruLain2 = User::factory()->create(['role' => 'guru', 'aktif' => true, 'no_wa' => '628222222222']);

        \App\Models\GuruPiket::create([
            'tahun_ajaran_id' => $ta->id,
            'hari' => 2,
            'sesi' => 'siang',
            'user_id' => $guruPiket->id,
        ]);

        $jamSiang = JamPelajaran::create([
            'jam_ke' => 1,
            'sesi' => 'siang',
            'hari' => 2,
            'mulai' => '12:35:00',
            'selesai' => '14:05:00',
            'kelompok_hari' => 'senin-kamis',
        ]);

        $kelasB = Kelas::create(['nama' => 'VIII-B', 'tingkat' => 8, 'tahun_ajaran_id' => $ta->id]);
        $kelasC = Kelas::create(['nama' => 'VIII-C', 'tingkat' => 8, 'tahun_ajaran_id' => $ta->id]);
        $mapel = Mapel::create(['kode' => 'IPA', 'nama' => 'IPA', 'kelompok_kurikulum' => 'A']);

        $sesiTitipan = Sesi::create([
            'tanggal' => $todayStr,
            'kelas_id' => $kelasB->id,
            'jam_pelajaran_id' => $jamSiang->id,
            'mapel_id' => $mapel->id,
            'guru_id' => $this->guruLain->id,
            'status' => 'terjadwal',
        ]);

        $sesiTerkunciLain = Sesi::create([
            'tanggal' => $todayStr,
            'kelas_id' => $kelasC->id,
            'jam_pelajaran_id' => $jamSiang->id,
            'mapel_id' => $mapel->id,
            'guru_id' => $guruLain2->id,
            'status' => 'terjadwal',
        ]);

        $this->actingAs($this->guruLain)->post(route('sesi.generate-kode', $sesiTitipan->id));
        $kodeRecord = \App\Models\KodePengganti::where('sesi_id', $sesiTitipan->id)->firstOrFail();

        // Saat shift piket siang aktif: kelas titipan naik di piketMode.titipan_terkunci (tanpa membocorkan kode), kelas lain terkunci
        $this->actingAs($guruPiket)
            ->get(route('guru.absen-sesi.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('piketMode.active', true)
                ->where('piketMode.shift', 'siang')
                ->has('piketMode.titipan_terkunci', 1)
                ->where('piketMode.titipan_terkunci.0.id', $sesiTitipan->id)
                ->where('piketMode.titipan_terkunci.0.has_active_kode', true)
                ->missing('piketMode.titipan_terkunci.0.active_kode')
                ->where('piketMode.kelas_terkunci.0.bisa_absen', false)
            );

        // Sebelum input PIN, guru piket tidak bisa membuka absen kelas titipan maupun kelas lain
        $this->actingAs($guruPiket)->get(route('guru.absen-sesi.show', $sesiTitipan))->assertForbidden();
        $this->actingAs($guruPiket)->get(route('guru.absen-sesi.show', $sesiTerkunciLain))->assertForbidden();

        // Input PIN membuka sesi titipan dan langsung mengarahkan ke form absen kelas
        $this->actingAs($guruPiket)
            ->post(route('piket.klaim-kode'), [
                'kode' => $kodeRecord->kode,
                'sesi_id' => $sesiTitipan->id,
            ])
            ->assertRedirect(route('guru.absen-sesi.show', $sesiTitipan->id));

        // Setelah dibuka, sesi pindah ke sesiBerjalan (terbuka untuk diabsen) dan hilang dari titipan_terkunci
        $this->actingAs($guruPiket)
            ->get(route('guru.absen-sesi.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('piketMode.active', true)
                ->has('piketMode.titipan_terkunci', 0)
                ->has('sesiBerjalan', 1)
                ->where('sesiBerjalan.0.id', $sesiTitipan->id)
                ->where('sesiBerjalan.0.guru_pengganti_id', $guruPiket->id)
                ->where('sesiBerjalan.0.bisa_absen', true)
            );

        // Di shift pagi (sebelum piket siang), piketMode.active bernilai false
        Carbon::setTestNow(Carbon::create(2026, 12, 8, 8, 0, 0, $tz));
        $this->actingAs($guruPiket)
            ->get(route('guru.absen-sesi.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('piketMode.active', false)
                ->where('piketMode.shift', 'pagi')
                ->where('piketMode.has_piket_today', true)
            );
    }

    public function test_ensure_today_sessions_skips_slots_with_null_guru_id(): void
    {
        $tz = config('absensi.timezone', 'Asia/Jakarta');
        Carbon::setTestNow(Carbon::create(2026, 12, 14, 9, 0, 0, $tz)); // Senin

        $ta = TahunAjaran::where('aktif', true)->firstOrFail();
        $versi = JadwalVersi::create([
            'nama' => 'Versi Aktif Nullable Guru',
            'berlaku_mulai' => '2026-07-01',
            'berlaku_sampai' => '2026-12-31',
            'status' => 'aktif',
        ]);

        $jamNullGuru = JamPelajaran::create([
            'jam_ke' => 3,
            'sesi' => 'pagi',
            'hari' => 1,
            'mulai' => '08:30:00',
            'selesai' => '09:00:00',
            'kelompok_hari' => 'senin-kamis',
        ]);

        $mapel = Mapel::create(['kode' => 'BIN', 'nama' => 'Bahasa Indonesia', 'kelompok_kurikulum' => 'A']);

        \App\Models\JadwalSlot::create([
            'versi_id' => $versi->id,
            'hari' => 1,
            'kelas_id' => $this->kelas->id,
            'jam_pelajaran_id' => $jamNullGuru->id,
            'mapel_id' => $mapel->id,
            'guru_id' => null,
        ]);

        JadwalController::forgetTodaySessionsCache($versi->id);

        $this->actingAs($this->guru)
            ->get(route('dashboard'))
            ->assertOk();

        $this->assertDatabaseMissing('sesi', [
            'kelas_id' => $this->kelas->id,
            'jam_pelajaran_id' => $jamNullGuru->id,
        ]);
    }
}

