<?php

namespace Tests\Feature;

use App\Models\AbsenSiswa;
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

class WaliKelasMonitoringTest extends TestCase
{
    use RefreshDatabase;

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    public function test_non_wali_kelas_and_other_roles_cannot_access_wali_kelas_monitoring(): void
    {
        TahunAjaran::create([
            'nama' => '2026/2027',
            'semester' => 'Ganjil',
            'tanggal_mulai' => '2026-07-15',
            'tanggal_selesai' => '2026-12-20',
            'aktif' => true,
        ]);

        $guruBiasa = User::factory()->create(['role' => 'guru', 'no_wa' => '628111111111']);
        $admin = User::factory()->admin()->create();
        $kepsek = User::factory()->create(['role' => 'kepsek']);

        $this->actingAs($guruBiasa)
            ->get(route('guru.wali-kelas.index'))
            ->assertForbidden();

        $this->actingAs($admin)->get(route('guru.wali-kelas.index'))->assertForbidden();
        $this->actingAs($kepsek)->get(route('guru.wali-kelas.index'))->assertForbidden();
    }

    public function test_wali_kelas_cannot_view_another_class_via_kelas_id_query(): void
    {
        $ta = TahunAjaran::create([
            'nama' => '2026/2027',
            'semester' => 'Ganjil',
            'tanggal_mulai' => '2026-07-15',
            'tanggal_selesai' => '2026-12-20',
            'aktif' => true,
        ]);

        $waliA = User::factory()->create(['role' => 'guru', 'no_wa' => '628111111111']);
        $waliB = User::factory()->create(['role' => 'guru', 'no_wa' => '628222222222']);

        Kelas::create([
            'nama' => 'VII-A',
            'tingkat' => 7,
            'tahun_ajaran_id' => $ta->id,
            'wali_kelas_id' => $waliA->id,
        ]);

        $kelasB = Kelas::create([
            'nama' => 'VII-B',
            'tingkat' => 7,
            'tahun_ajaran_id' => $ta->id,
            'wali_kelas_id' => $waliB->id,
        ]);

        $this->actingAs($waliA)
            ->get(route('guru.wali-kelas.index', ['kelas_id' => $kelasB->id]))
            ->assertForbidden();
    }

    public function test_wali_kelas_sees_multi_day_per_subject_and_student_attendance_read_only(): void
    {
        $tz = config('absensi.timezone', 'Asia/Jakarta');
        Carbon::setTestNow(Carbon::create(2026, 12, 10, 10, 0, 0, $tz)); // Kamis

        $ta = TahunAjaran::create([
            'nama' => '2026/2027',
            'semester' => 'Ganjil',
            'tanggal_mulai' => '2026-07-15',
            'tanggal_selesai' => '2026-12-20',
            'aktif' => true,
        ]);

        $wali7A = User::factory()->create(['role' => 'guru', 'no_wa' => '628111111111']);
        $guruIpa = User::factory()->create(['nama' => 'Guru IPA', 'role' => 'guru', 'no_wa' => '628222222222']);
        $guruIps = User::factory()->create(['nama' => 'Guru IPS', 'role' => 'guru', 'no_wa' => '628333333333']);

        $kelas7A = Kelas::create([
            'nama' => 'VII-A',
            'tingkat' => 7,
            'tahun_ajaran_id' => $ta->id,
            'wali_kelas_id' => $wali7A->id,
        ]);

        $siswa1 = Siswa::create(['nis' => '7001', 'nama' => 'Asep Siswa', 'kelas_id' => $kelas7A->id, 'aktif' => true]);
        $siswa2 = Siswa::create(['nis' => '7002', 'nama' => 'Budi Siswa', 'kelas_id' => $kelas7A->id, 'aktif' => true]);

        $ipa = Mapel::create(['kode' => 'IPA', 'nama' => 'IPA Terpadu', 'kelompok_kurikulum' => 'A']);
        $ips = Mapel::create(['kode' => 'IPS', 'nama' => 'IPS Terpadu', 'kelompok_kurikulum' => 'A']);

        $jam1 = JamPelajaran::create(['jam_ke' => 1, 'mulai' => '07:00:00', 'selesai' => '07:45:00', 'kelompok_hari' => 'senin-kamis']);
        $jam2 = JamPelajaran::create(['jam_ke' => 2, 'mulai' => '07:45:00', 'selesai' => '08:30:00', 'kelompok_hari' => 'senin-kamis']);

        $todayStr = Carbon::today($tz)->toDateString();
        $yesterdayStr = Carbon::yesterday($tz)->toDateString();

        // Hari ini: IPA sudah diabsen guru IPA, IPS belum diabsen guru IPS
        $sesiIpaToday = Sesi::create([
            'tanggal' => $todayStr,
            'kelas_id' => $kelas7A->id,
            'jam_pelajaran_id' => $jam1->id,
            'mapel_id' => $ipa->id,
            'guru_id' => $guruIpa->id,
            'status' => 'selesai',
        ]);
        AbsenSiswa::create(['sesi_id' => $sesiIpaToday->id, 'siswa_id' => $siswa1->id, 'status' => 'H', 'dicatat_oleh' => $guruIpa->id, 'waktu' => now()]);
        AbsenSiswa::create(['sesi_id' => $sesiIpaToday->id, 'siswa_id' => $siswa2->id, 'status' => 'S', 'catatan' => 'Flu', 'dicatat_oleh' => $guruIpa->id, 'waktu' => now()]);

        Sesi::create([
            'tanggal' => $todayStr,
            'kelas_id' => $kelas7A->id,
            'jam_pelajaran_id' => $jam2->id,
            'mapel_id' => $ips->id,
            'guru_id' => $guruIps->id,
            'status' => 'terjadwal',
        ]);

        // Kemarin: IPS sudah diabsen guru IPS
        $sesiIpsYesterday = Sesi::create([
            'tanggal' => $yesterdayStr,
            'kelas_id' => $kelas7A->id,
            'jam_pelajaran_id' => $jam1->id,
            'mapel_id' => $ips->id,
            'guru_id' => $guruIps->id,
            'status' => 'selesai',
        ]);
        AbsenSiswa::create(['sesi_id' => $sesiIpsYesterday->id, 'siswa_id' => $siswa1->id, 'status' => 'H', 'dicatat_oleh' => $guruIps->id, 'waktu' => now()]);
        AbsenSiswa::create(['sesi_id' => $sesiIpsYesterday->id, 'siswa_id' => $siswa2->id, 'status' => 'A', 'dicatat_oleh' => $guruIps->id, 'waktu' => now()]);

        // Cek default 7 hari menampilkan 2 hari (today + yesterday) & 3 sesi
        $this->actingAs($wali7A)
            ->get(route('guru.wali-kelas.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Guru/WaliKelas/Index')
                ->where('auth.wali_kelas.is_wali_kelas', true)
                ->where('selectedKelas.id', $kelas7A->id)
                ->has('dailyRecords', 2)
                ->where('dailyRecords.0.tanggal', $todayStr)
                ->where('dailyRecords.0.total_sesi', 2)
                ->where('dailyRecords.0.sesi_terabsen', 1)
                ->where('dailyRecords.0.sesi_list.0.mapel.kode', 'IPA')
                ->where('dailyRecords.0.sesi_list.0.sudah_diabsen', true)
                ->where('dailyRecords.0.sesi_list.1.mapel.kode', 'IPS')
                ->where('dailyRecords.0.sesi_list.1.sudah_diabsen', false)
                ->where('dailyRecords.1.tanggal', $yesterdayStr)
                ->where('ringkasan.total_sesi', 3)
                ->where('ringkasan.sesi_terabsen', 2)
                ->where('ringkasan.total_hadir', 2)
                ->where('ringkasan.total_sakit', 1)
                ->where('ringkasan.total_alfa', 1)
                ->where('selectedDayRecord.tanggal', $todayStr)
                ->where('selectedDayRecord.prev_tanggal', $yesterdayStr)
                ->where('selectedDayRecord.next_tanggal', null)
                ->has('selectedDayRecord.sesi_list', 2)
            );

        // Navigasi ke hari sebelumnya (?tanggal=yesterday) -> hanya sesi hari kemarin dan tombol next terbuka
        $this->actingAs($wali7A)
            ->get(route('guru.wali-kelas.index', ['tanggal' => $yesterdayStr]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('selectedDayRecord.tanggal', $yesterdayStr)
                ->where('selectedDayRecord.is_hari_ini', false)
                ->where('selectedDayRecord.next_tanggal', $todayStr)
                ->has('selectedDayRecord.sesi_list', 1)
                ->where('selectedDayRecord.sesi_list.0.mapel.kode', 'IPS')
            );

        // Filter khusus Mapel IPS saja -> hanya sesi IPS (today + yesterday)
        $this->actingAs($wali7A)
            ->get(route('guru.wali-kelas.index', ['mapel_id' => $ips->id]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('ringkasan.total_sesi', 2)
                ->where('ringkasan.sesi_terabsen', 1)
                ->where('ringkasan.total_hadir', 1)
                ->where('ringkasan.total_alfa', 1)
                ->has('selectedDayRecord.sesi_list', 1)
            );

        // Pastikan endpoint write POST/PATCH/DELETE tidak tersedia pada /guru/wali-kelas
        $this->actingAs($wali7A)->post('/guru/wali-kelas', [])->assertStatus(405);
    }
}

