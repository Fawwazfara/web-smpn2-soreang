<?php

namespace Tests\Feature;

use App\Models\AbsenHarian;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AbsenHarianTest extends TestCase
{
    use RefreshDatabase;

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    protected function validLiveCaptureDataUri(): string
    {
        return 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
    }

    public function test_guru_can_view_absen_harian_page(): void
    {
        $guru = User::factory()->create([
            'role' => 'guru',
            'jenis_pegawai' => 'guru',
        ]);

        $response = $this->actingAs($guru)->get(route('absen-harian.index'));

        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('AbsenHarian/Index')
            ->has('aturanJam')
            ->has('ringkasanBulanIni')
        );
    }

    public function test_admin_and_kepsek_are_excluded_from_absen_harian(): void
    {
        Storage::fake('public');

        $admin = User::factory()->admin()->create();
        $kepsek = User::factory()->create(['role' => 'kepsek']);

        $payload = [
            'foto_capture' => $this->validLiveCaptureDataUri(),
            'waktu_ambil' => now()->toIso8601String(),
            'sumber' => 'live',
        ];

        $this->actingAs($admin)->get(route('absen-harian.index'))->assertForbidden();
        $this->actingAs($admin)->post(route('absen-harian.store'), $payload)->assertForbidden();

        $this->actingAs($kepsek)->get(route('absen-harian.index'))->assertForbidden();
        $this->actingAs($kepsek)->post(route('absen-harian.store'), $payload)->assertForbidden();
    }

    public function test_guru_and_tenaga_kependidikan_can_submit_live_camera_attendance(): void
    {
        Storage::fake('public');
        Carbon::setTestNow(Carbon::create(2026, 10, 30, 6, 48, 16, 'Asia/Jakarta'));

        $pegawaiList = [
            User::factory()->create(['role' => 'guru', 'jenis_pegawai' => 'guru', 'no_wa' => '6281234567890']),
            User::factory()->create(['role' => 'tendik', 'jenis_pegawai' => 'tenaga_kependidikan']),
        ];

        foreach ($pegawaiList as $pegawai) {
            $response = $this->actingAs($pegawai)
                ->withHeaders(['User-Agent' => 'SiSADA-TestBrowser/1.0'])
                ->post(route('absen-harian.store'), [
                    'foto_capture' => $this->validLiveCaptureDataUri(),
                    'waktu_ambil' => Carbon::now('UTC')->toIso8601String(),
                    'sumber' => 'live',
                    'latitude' => -7.02614,
                    'longitude' => 107.51928,
                ]);

            $response->assertRedirect(route('absen-harian.index'));

            $record = AbsenHarian::where('user_id', $pegawai->id)->first();
            $this->assertNotNull($record);
            $this->assertSame('2026-10-30', $record->tanggal->toDateString());
            $this->assertSame('live', $record->sumber);
            $this->assertSame('tepat waktu', $record->status);
            $this->assertNotNull($record->waktu_ambil);
            $this->assertNotEmpty($record->ip_address);
            $this->assertSame('SiSADA-TestBrowser/1.0', $record->user_agent);
            $this->assertNotNull($record->foto_path);
            Storage::disk('public')->assertExists($record->foto_path);
        }
    }

    public function test_cutoff_0830_wib_marks_tepat_waktu_and_after_0830_marks_terlambat(): void
    {
        Storage::fake('public');

        $guruTepat = User::factory()->create(['role' => 'guru', 'jenis_pegawai' => 'guru']);
        $guruTelat = User::factory()->create(['role' => 'guru', 'jenis_pegawai' => 'guru']);

        Carbon::setTestNow(Carbon::create(2026, 10, 30, 8, 30, 0, 'Asia/Jakarta'));
        $this->actingAs($guruTepat)->post(route('absen-harian.store'), [
            'foto_capture' => $this->validLiveCaptureDataUri(),
            'waktu_ambil' => Carbon::now('UTC')->toIso8601String(),
            'sumber' => 'live',
        ])->assertRedirect(route('absen-harian.index'));

        $this->assertDatabaseHas('absen_harian', [
            'user_id' => $guruTepat->id,
            'status' => 'tepat waktu',
        ]);

        Carbon::setTestNow(Carbon::create(2026, 10, 30, 8, 31, 0, 'Asia/Jakarta'));
        $this->actingAs($guruTelat)->post(route('absen-harian.store'), [
            'foto_capture' => $this->validLiveCaptureDataUri(),
            'waktu_ambil' => Carbon::now('UTC')->toIso8601String(),
            'sumber' => 'live',
        ])->assertRedirect(route('absen-harian.index'));

        $this->assertDatabaseHas('absen_harian', [
            'user_id' => $guruTelat->id,
            'status' => 'terlambat',
        ]);
    }

    public function test_user_cannot_submit_duplicate_absen_harian_on_same_date(): void
    {
        Storage::fake('public');
        Carbon::setTestNow(Carbon::create(2026, 10, 30, 6, 50, 0, 'Asia/Jakarta'));

        $guru = User::factory()->create(['role' => 'guru', 'jenis_pegawai' => 'guru']);

        $payload = [
            'foto_capture' => $this->validLiveCaptureDataUri(),
            'waktu_ambil' => Carbon::now('UTC')->toIso8601String(),
            'sumber' => 'live',
        ];

        $this->actingAs($guru)->post(route('absen-harian.store'), $payload)
            ->assertRedirect(route('absen-harian.index'));

        $secondResponse = $this->actingAs($guru)->post(route('absen-harian.store'), $payload);
        $secondResponse->assertSessionHasErrors('absen');

        $this->assertSame(1, AbsenHarian::where('user_id', $guru->id)->count());
    }

    public function test_endpoint_rejects_file_upload_gallery_source_and_stale_capture(): void
    {
        Storage::fake('public');
        Carbon::setTestNow(Carbon::create(2026, 10, 30, 7, 0, 0, 'Asia/Jakarta'));

        $guru = User::factory()->create(['role' => 'guru', 'jenis_pegawai' => 'guru']);

        // 1. Tolak multipart file upload (galeri)
        $fileUploadResponse = $this->actingAs($guru)->post(route('absen-harian.store'), [
            'foto' => UploadedFile::fake()->create('galeri.jpg', 50, 'image/jpeg'),
            'foto_capture' => $this->validLiveCaptureDataUri(),
            'waktu_ambil' => Carbon::now('UTC')->toIso8601String(),
            'sumber' => 'live',
        ]);
        $fileUploadResponse->assertSessionHasErrors('foto_capture');

        // 2. Tolak sumber selain 'live'
        $nonLiveResponse = $this->actingAs($guru)->post(route('absen-harian.store'), [
            'foto_capture' => $this->validLiveCaptureDataUri(),
            'waktu_ambil' => Carbon::now('UTC')->toIso8601String(),
            'sumber' => 'galeri',
        ]);
        $nonLiveResponse->assertSessionHasErrors('sumber');

        // 3. Tolak tangkapan kamera yang sudah kedaluwarsa (replay lama)
        $staleResponse = $this->actingAs($guru)->post(route('absen-harian.store'), [
            'foto_capture' => $this->validLiveCaptureDataUri(),
            'waktu_ambil' => Carbon::now('UTC')->subMinutes(20)->toIso8601String(),
            'sumber' => 'live',
        ]);
        $staleResponse->assertSessionHasErrors('waktu_ambil');

        $this->assertSame(0, AbsenHarian::count());
    }

    public function test_absen_pulang_always_open_and_marks_psw_before_1530_wib(): void
    {
        Storage::fake('public');
        $guruPsw = User::factory()->create(['role' => 'guru', 'jenis_pegawai' => 'guru']);
        $guruNormal = User::factory()->create(['role' => 'guru', 'jenis_pegawai' => 'guru']);

        // Guru 1: absen masuk 07:20 WIB, pulang 13:00 WIB (< 15:30 WIB) -> diizinkan dan berlabel PSW
        Carbon::setTestNow(Carbon::create(2026, 10, 30, 7, 20, 0, 'Asia/Jakarta'));
        $this->actingAs($guruPsw)->post(route('absen-harian.store'), [
            'foto_capture' => $this->validLiveCaptureDataUri(),
            'waktu_ambil' => Carbon::now('UTC')->toIso8601String(),
            'sumber' => 'live',
        ])->assertRedirect(route('absen-harian.index'));

        Carbon::setTestNow(Carbon::create(2026, 10, 30, 13, 0, 0, 'Asia/Jakarta'));
        $earlyPulang = $this->actingAs($guruPsw)->post(route('absen-harian.pulang'), [
            'foto_capture' => $this->validLiveCaptureDataUri(),
            'waktu_ambil' => Carbon::now('UTC')->toIso8601String(),
            'sumber' => 'live',
        ]);
        $earlyPulang->assertRedirect(route('absen-harian.index'));
        $earlyPulang->assertSessionHasNoErrors();

        $recordPsw = AbsenHarian::where('user_id', $guruPsw->id)->firstOrFail();
        $this->assertNotNull($recordPsw->waktu_pulang);
        $this->assertTrue($recordPsw->isPulangSebelumWaktunya('Asia/Jakarta'));
        $this->assertStringContainsString('PSW', (string) $recordPsw->keterangan);

        $this->actingAs($guruPsw)
            ->get(route('absen-harian.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('AbsenHarian/Index')
                ->where('absenHariIni.jam_masuk', '07:20 WIB')
                ->where('absenHariIni.jam_pulang', '13:00 WIB')
                ->where('absenHariIni.is_psw', true)
            );

        // Coba absen pulang kedua kali -> tetap ditolak
        $duplicatePulang = $this->actingAs($guruPsw)->post(route('absen-harian.pulang'), [
            'foto_capture' => $this->validLiveCaptureDataUri(),
            'waktu_ambil' => Carbon::now('UTC')->toIso8601String(),
            'sumber' => 'live',
        ]);
        $duplicatePulang->assertSessionHasErrors('absen');

        // Guru 2: absen masuk 07:25 WIB, pulang pukul 15:35 WIB (tanpa batas tutup) -> normal tanpa PSW
        Carbon::setTestNow(Carbon::create(2026, 10, 30, 7, 25, 0, 'Asia/Jakarta'));
        $this->actingAs($guruNormal)->post(route('absen-harian.store'), [
            'foto_capture' => $this->validLiveCaptureDataUri(),
            'waktu_ambil' => Carbon::now('UTC')->toIso8601String(),
            'sumber' => 'live',
        ])->assertRedirect(route('absen-harian.index'));

        Carbon::setTestNow(Carbon::create(2026, 10, 30, 15, 35, 0, 'Asia/Jakarta'));
        $this->actingAs($guruNormal)->post(route('absen-harian.pulang'), [
            'foto_capture' => $this->validLiveCaptureDataUri(),
            'waktu_ambil' => Carbon::now('UTC')->toIso8601String(),
            'sumber' => 'live',
        ])->assertRedirect(route('absen-harian.index'));

        $recordNormal = AbsenHarian::where('user_id', $guruNormal->id)->firstOrFail();
        $this->assertFalse($recordNormal->isPulangSebelumWaktunya('Asia/Jakarta'));
    }

    public function test_selfie_photo_preview_authorization(): void
    {
        Storage::fake('public');
        Carbon::setTestNow(Carbon::create(2026, 10, 30, 6, 45, 0, 'Asia/Jakarta'));

        $owner = User::factory()->create(['role' => 'guru', 'jenis_pegawai' => 'guru']);
        $otherGuru = User::factory()->create(['role' => 'guru', 'jenis_pegawai' => 'guru']);
        $kepsek = User::factory()->create(['role' => 'kepsek']);

        $this->actingAs($owner)->post(route('absen-harian.store'), [
            'foto_capture' => $this->validLiveCaptureDataUri(),
            'waktu_ambil' => Carbon::now('UTC')->toIso8601String(),
            'sumber' => 'live',
        ]);

        $absen = AbsenHarian::where('user_id', $owner->id)->firstOrFail();

        $this->actingAs($owner)->get(route('absen-harian.foto', $absen))->assertOk();
        $this->actingAs($kepsek)->get(route('absen-harian.foto', $absen))->assertOk();
        $this->actingAs($otherGuru)->get(route('absen-harian.foto', $absen))->assertForbidden();
    }

    public function test_admin_and_kepsek_can_monitor_rekap_absen_harian_while_guru_cannot(): void
    {
        Storage::fake('public');
        Carbon::setTestNow(Carbon::create(2026, 10, 30, 6, 50, 0, 'Asia/Jakarta'));

        $admin = User::factory()->admin()->create();
        $kepsek = User::factory()->create(['role' => 'kepsek']);
        $guruHadir = User::factory()->create(['role' => 'guru', 'jenis_pegawai' => 'guru', 'no_wa' => '628111111111']);
        $tendikBelum = User::factory()->create(['role' => 'tendik', 'jenis_pegawai' => 'tenaga_kependidikan']);
        $piket = User::factory()->create(['role' => 'guru', 'jenis_pegawai' => 'guru', 'no_wa' => '6281234567890']);

        $ta = \App\Models\TahunAjaran::create([
            'nama' => '2026/2027',
            'semester' => 'Ganjil',
            'tanggal_mulai' => '2026-07-15',
            'tanggal_selesai' => '2026-12-20',
            'aktif' => true,
        ]);
        \App\Models\GuruPiket::create([
            'tahun_ajaran_id' => $ta->id,
            'hari' => Carbon::now('Asia/Jakarta')->dayOfWeekIso,
            'user_id' => $piket->id,
        ]);

        $this->actingAs($guruHadir)->post(route('absen-harian.store'), [
            'foto_capture' => $this->validLiveCaptureDataUri(),
            'waktu_ambil' => Carbon::now('UTC')->toIso8601String(),
            'sumber' => 'live',
            'redirect_to' => 'dashboard',
        ])->assertRedirect(route('dashboard'));

        foreach ([$admin, $kepsek] as $monitorUser) {
            $this->actingAs($monitorUser)
                ->get(route('absen-harian.rekap'))
                ->assertOk()
                ->assertInertia(fn (Assert $page) => $page
                    ->component('AbsenHarian/Rekap')
                    ->where('ringkasan.total_wajib_absen', 3)
                    ->where('ringkasan.total_hadir', 1)
                    ->where('ringkasan.tepat_waktu', 1)
                    ->where('ringkasan.belum_absen', 2)
                );
        }

        // Filter hanya yang belum absen
        $this->actingAs($admin)
            ->get(route('absen-harian.rekap', ['status' => 'belum_absen']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('AbsenHarian/Rekap')
                ->has('rows', 2)
            );

        // Guru & Guru Piket tidak boleh membuka halaman rekap semua pegawai
        $this->actingAs($guruHadir)->get(route('absen-harian.rekap'))->assertForbidden();
        $this->actingAs($tendikBelum)->get(route('absen-harian.rekap'))->assertForbidden();
        $this->actingAs($piket)->get(route('absen-harian.rekap'))->assertForbidden();

        // Dashboard Admin, Kepsek, Guru, dan Piket tersambung ke data AbsenHarian nyata
        $this->actingAs($admin)
            ->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Admin/Dashboard')
                ->where('stats.total_wajib_absen', 3)
                ->where('stats.hadir_hari_ini', 1)
                ->where('stats.belum_absen_hari_ini', 2)
                ->has('absenGuruTerbaru', 1)
            );

        $this->actingAs($kepsek)
            ->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Kepsek/Dashboard')
                ->where('stats.total_wajib_absen', 3)
                ->where('stats.hadir_hari_ini', 1)
                ->has('absenGuruTerbaru', 1)
            );

        $this->actingAs($guruHadir)
            ->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Guru/Dashboard')
                ->where('absenHariIni.status', 'tepat waktu')
                ->has('logPekanIni', 3)
            );

        $this->actingAs($piket)
            ->get(route('piket.dashboard'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Piket/Dashboard')
                ->where('absenHariIni', null)
            );
    }

    public function test_live_selfie_succeeds_without_face_descriptor_and_face_routes_are_removed(): void
    {
        Storage::fake('public');
        Carbon::setTestNow(Carbon::create(2026, 10, 30, 6, 45, 0, 'Asia/Jakarta'));

        $guru = User::factory()->create(['role' => 'guru', 'jenis_pegawai' => 'guru']);

        $this->assertFalse(\Illuminate\Support\Facades\Route::has('absen-harian.enroll-face'));
        $this->assertFalse(\Illuminate\Support\Facades\Route::has('absen-harian.reset-face'));

        $this->actingAs($guru)
            ->post(route('absen-harian.store'), [
                'foto_capture' => $this->validLiveCaptureDataUri(),
                'waktu_ambil' => Carbon::now('UTC')->toIso8601String(),
                'sumber' => 'live',
            ])
            ->assertRedirect(route('absen-harian.index'))
            ->assertSessionHasNoErrors();

        $guru->refresh();
        $this->assertNull($guru->face_registered_at);
        $this->assertSame(1, AbsenHarian::where('user_id', $guru->id)->count());

        Carbon::setTestNow(Carbon::create(2026, 10, 30, 15, 40, 0, 'Asia/Jakarta'));

        $this->actingAs($guru)
            ->post(route('absen-harian.pulang'), [
                'foto_capture' => $this->validLiveCaptureDataUri(),
                'waktu_ambil' => Carbon::now('UTC')->toIso8601String(),
                'sumber' => 'live',
            ])
            ->assertRedirect(route('absen-harian.index'))
            ->assertSessionHasNoErrors();

        $record = AbsenHarian::where('user_id', $guru->id)->firstOrFail();
        $this->assertNotNull($record->waktu_pulang);
    }
}
