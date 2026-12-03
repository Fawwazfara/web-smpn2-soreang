<?php

namespace Tests\Feature;

use App\Models\JadwalSlot;
use App\Models\JadwalVersi;
use App\Models\JamPelajaran;
use App\Models\Kelas;
use App\Models\Mapel;
use App\Models\TahunAjaran;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use PhpOffice\PhpSpreadsheet\Cell\DataType;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use Tests\TestCase;

class JadwalImportTest extends TestCase
{
    use RefreshDatabase;

    private function makeXlsxUpload(array $rows): UploadedFile
    {
        $spreadsheet = new Spreadsheet();
        $sheet = $spreadsheet->getActiveSheet();

        foreach ($rows as $rIdx => $row) {
            foreach ($row as $cIdx => $val) {
                $col = \PhpOffice\PhpSpreadsheet\Cell\Coordinate::stringFromColumnIndex($cIdx + 1);
                $sheet->setCellValueExplicit($col . ($rIdx + 1), (string) $val, DataType::TYPE_STRING);
            }
        }

        $tmpPath = sys_get_temp_dir() . '/' . uniqid('jadwal_import_', true) . '.xlsx';
        $writer = new Xlsx($spreadsheet);
        $writer->save($tmpPath);

        return new UploadedFile(
            $tmpPath,
            'jadwal.xlsx',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            null,
            true
        );
    }

    public function test_admin_can_import_jadwal_into_draft_version_and_detect_teacher_conflict(): void
    {
        $admin = User::factory()->admin()->create();
        $guru = User::factory()->create(['role' => 'guru', 'username' => '19880101', 'nama' => 'Pak Budi']);

        $ta = TahunAjaran::create([
            'nama' => '2026/2027',
            'semester' => 'Ganjil',
            'tanggal_mulai' => '2026-07-01',
            'tanggal_selesai' => '2026-12-31',
            'aktif' => true,
        ]);

        $kelas7a = Kelas::create(['nama' => '7A', 'tingkat' => 7, 'tahun_ajaran_id' => $ta->id]);
        $kelas7b = Kelas::create(['nama' => '7B', 'tingkat' => 7, 'tahun_ajaran_id' => $ta->id]);
        $mapelMtk = Mapel::create(['kode' => 'MTK', 'nama' => 'Matematika', 'kelompok_kurikulum' => 'Kelompok A (Wajib)']);

        $jam1 = JamPelajaran::create(['sesi' => 'pagi', 'hari' => 1, 'jam_ke' => 1, 'mulai' => '07:00:00', 'selesai' => '07:30:00', 'jenis_kegiatan' => 'kbm']);
        $jam2 = JamPelajaran::create(['sesi' => 'pagi', 'hari' => 1, 'jam_ke' => 2, 'mulai' => '07:30:00', 'selesai' => '08:00:00', 'jenis_kegiatan' => 'kbm']);

        $versi = JadwalVersi::create([
            'nama' => 'Draft Import',
            'berlaku_mulai' => '2026-07-01',
            'berlaku_sampai' => '2026-12-31',
            'status' => 'draf',
        ]);

        $file = $this->makeXlsxUpload([
            ['HARI', 'JAM_KE', 'SESI', 'KELAS', 'MAPEL', 'GURU', 'DURASI'],
            ['Senin', '1', 'pagi', '7A', 'MTK', '19880101', '2'],
            ['Senin', '1', 'pagi', '7B', 'MTK', 'Pak Budi', '1'], // Bentrok guru di jam 1
        ]);

        $this->actingAs($admin)
            ->post(route('jadwal.import', $versi->id), [
                'file' => $file,
            ])
            ->assertRedirect()
            ->assertSessionHas('success')
            ->assertSessionHas('import_errors');

        $this->assertDatabaseHas('jadwal_slot', [
            'versi_id' => $versi->id,
            'hari' => 1,
            'jam_pelajaran_id' => $jam1->id,
            'kelas_id' => $kelas7a->id,
            'mapel_id' => $mapelMtk->id,
            'guru_id' => $guru->id,
            'durasi' => 2,
        ]);

        $this->assertDatabaseHas('jadwal_slot', [
            'versi_id' => $versi->id,
            'hari' => 1,
            'jam_pelajaran_id' => $jam2->id,
            'kelas_id' => $kelas7a->id,
            'durasi' => 1,
        ]);

        $this->assertDatabaseMissing('jadwal_slot', [
            'versi_id' => $versi->id,
            'kelas_id' => $kelas7b->id,
        ]);
    }

    public function test_admin_can_import_jadwal_into_active_version_directly(): void
    {
        $admin = User::factory()->admin()->create();
        $ta = TahunAjaran::create([
            'nama' => '2026/2027',
            'semester' => 'Ganjil',
            'tanggal_mulai' => '2026-07-01',
            'tanggal_selesai' => '2026-12-31',
            'aktif' => true,
        ]);
        $kelas = Kelas::create(['nama' => '7A', 'tingkat' => 7, 'tahun_ajaran_id' => $ta->id]);
        Mapel::create(['kode' => 'MTK', 'nama' => 'Matematika', 'kelompok_kurikulum' => 'Kelompok A (Wajib)']);
        JamPelajaran::create(['sesi' => 'pagi', 'hari' => 1, 'jam_ke' => 1, 'mulai' => '07:00:00', 'selesai' => '07:30:00', 'jenis_kegiatan' => 'kbm']);

        $versi = JadwalVersi::create([
            'nama' => 'Aktif Versi',
            'berlaku_mulai' => '2026-07-01',
            'berlaku_sampai' => '2026-12-31',
            'status' => 'aktif',
        ]);

        $file = $this->makeXlsxUpload([
            ['HARI', 'JAM_KE', 'SESI', 'KELAS', 'MAPEL'],
            ['Senin', '1', 'pagi', '7A', 'MTK'],
        ]);

        $this->actingAs($admin)
            ->post(route('jadwal.import', $versi->id), ['file' => $file])
            ->assertRedirect()
            ->assertSessionHas('success');

        $this->assertDatabaseHas('jadwal_slot', [
            'versi_id' => $versi->id,
            'kelas_id' => $kelas->id,
        ]);
    }

    public function test_cannot_import_jadwal_into_archived_version(): void
    {
        $admin = User::factory()->admin()->create();
        $versi = JadwalVersi::create([
            'nama' => 'Arsip Versi',
            'berlaku_mulai' => '2025-07-01',
            'berlaku_sampai' => '2025-12-31',
            'status' => 'arsip',
        ]);

        $file = UploadedFile::fake()->create('jadwal.xlsx', 10);

        $this->actingAs($admin)
            ->post(route('jadwal.import', $versi->id), ['file' => $file])
            ->assertSessionHas('error');

        $this->assertSame(0, JadwalSlot::where('versi_id', $versi->id)->count());
    }

    public function test_import_allows_combined_classes_when_flag_enabled(): void
    {
        $admin = User::factory()->admin()->create();
        $guru = User::factory()->create(['role' => 'guru', 'username' => '19880102', 'nama' => 'Bu Lilih']);

        $ta = TahunAjaran::create([
            'nama' => '2026/2027',
            'semester' => 'Ganjil',
            'tanggal_mulai' => '2026-07-01',
            'tanggal_selesai' => '2026-12-31',
            'aktif' => true,
        ]);

        $kelas8c = Kelas::create(['nama' => '8C', 'tingkat' => 8, 'tahun_ajaran_id' => $ta->id]);
        $kelas8d = Kelas::create(['nama' => '8D', 'tingkat' => 8, 'tahun_ajaran_id' => $ta->id]);
        Mapel::create(['kode' => 'MTK', 'nama' => 'Matematika', 'kelompok_kurikulum' => 'Kelompok A (Wajib)']);
        JamPelajaran::create(['sesi' => 'pagi', 'hari' => 1, 'jam_ke' => 1, 'mulai' => '07:00:00', 'selesai' => '07:30:00', 'jenis_kegiatan' => 'kbm']);

        $versi = JadwalVersi::create([
            'nama' => 'Aktif Gabungan',
            'berlaku_mulai' => '2026-07-01',
            'berlaku_sampai' => '2026-12-31',
            'status' => 'aktif',
        ]);

        $file = $this->makeXlsxUpload([
            ['HARI', 'JAM_KE', 'SESI', 'KELAS', 'MAPEL', 'GURU'],
            ['Senin', '1', 'pagi', '8C', 'MTK', '19880102'],
            ['Senin', '1', 'pagi', '8D', 'MTK', '19880102'],
        ]);

        $this->actingAs($admin)
            ->post(route('jadwal.import', $versi->id), [
                'file' => $file,
                'izinkan_kelas_gabungan' => true,
            ])
            ->assertRedirect()
            ->assertSessionHas('success');

        $this->assertDatabaseHas('jadwal_slot', ['versi_id' => $versi->id, 'kelas_id' => $kelas8c->id, 'guru_id' => $guru->id]);
        $this->assertDatabaseHas('jadwal_slot', ['versi_id' => $versi->id, 'kelas_id' => $kelas8d->id, 'guru_id' => $guru->id]);
    }
}

