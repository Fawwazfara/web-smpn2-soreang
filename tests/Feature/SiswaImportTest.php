<?php

namespace Tests\Feature;

use App\Models\Kelas;
use App\Models\Siswa;
use App\Models\TahunAjaran;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Inertia\Testing\AssertableInertia as Assert;
use PhpOffice\PhpSpreadsheet\Cell\DataType;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use Tests\TestCase;

class SiswaImportTest extends TestCase
{
    use RefreshDatabase;

    private function createTahunAjaran(): TahunAjaran
    {
        return TahunAjaran::create([
            'nama' => '2026/2027',
            'semester' => 'Ganjil',
            'tanggal_mulai' => '2026-07-01',
            'tanggal_selesai' => '2026-12-31',
            'aktif' => true,
        ]);
    }

    private function makeXlsxUpload(array $rows, string $filename = 'siswa.xlsx'): UploadedFile
    {
        $spreadsheet = new Spreadsheet();
        $sheet = $spreadsheet->getActiveSheet();

        foreach ($rows as $rIdx => $row) {
            foreach ($row as $cIdx => $val) {
                $col = \PhpOffice\PhpSpreadsheet\Cell\Coordinate::stringFromColumnIndex($cIdx + 1);
                $sheet->setCellValueExplicit($col . ($rIdx + 1), (string) $val, DataType::TYPE_STRING);
            }
        }

        $tmpPath = sys_get_temp_dir() . '/' . uniqid('siswa_import_', true) . '.xlsx';
        $writer = new Xlsx($spreadsheet);
        $writer->save($tmpPath);

        return new UploadedFile(
            $tmpPath,
            $filename,
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            null,
            true
        );
    }

    public function test_admin_can_import_siswa_per_kelas_and_normalize_fields(): void
    {
        $admin = User::factory()->admin()->create();
        $ta = $this->createTahunAjaran();
        $kelas = Kelas::create(['nama' => '7A', 'tingkat' => 7, 'tahun_ajaran_id' => $ta->id]);

        $file = $this->makeXlsxUpload([
            ['NIS', 'NAMA', 'JENIS_KELAMIN', 'NO_HP_ORTU'],
            ['2425001', 'Ahmad Fauzan', 'L', '081234567890'],
            ['2425002', 'Siti Aisyah', 'Perempuan', '85712345678'],
            ['2425003', 'Budi Santoso', 'Laki-laki', '+6282198765432'],
            ['2425004', 'Tanpa HP', '', ''],
        ]);

        $this->actingAs($admin)
            ->post(route('admin.siswa.import'), [
                'kelas_id' => $kelas->id,
                'file' => $file,
            ])
            ->assertRedirect()
            ->assertSessionHas('success');

        $this->assertDatabaseHas('siswa', [
            'nis' => '2425001',
            'nama' => 'Ahmad Fauzan',
            'jenis_kelamin' => 'L',
            'kelas_id' => $kelas->id,
            'no_hp_ortu' => '081234567890',
        ]);

        $this->assertDatabaseHas('siswa', [
            'nis' => '2425002',
            'jenis_kelamin' => 'P',
            'no_hp_ortu' => '085712345678',
        ]);

        $this->assertDatabaseHas('siswa', [
            'nis' => '2425003',
            'jenis_kelamin' => 'L',
            'no_hp_ortu' => '082198765432',
        ]);

        $this->assertDatabaseHas('siswa', [
            'nis' => '2425004',
            'jenis_kelamin' => null,
            'no_hp_ortu' => null,
        ]);
    }

    public function test_admin_can_import_multi_kelas_using_kelas_column(): void
    {
        $admin = User::factory()->admin()->create();
        $ta = $this->createTahunAjaran();
        $kelas7a = Kelas::create(['nama' => '7A', 'tingkat' => 7, 'tahun_ajaran_id' => $ta->id]);
        $kelas7b = Kelas::create(['nama' => '7B', 'tingkat' => 7, 'tahun_ajaran_id' => $ta->id]);

        $file = $this->makeXlsxUpload([
            ['NIS', 'NAMA', 'JENIS_KELAMIN', 'NO_HP_ORTU', 'KELAS'],
            ['2425010', 'Dewi Lestari', 'P', '081234567891', '7A'],
            ['2425011', 'Rizky Pratama', 'L', '081234567892', '7B'],
        ]);

        $this->actingAs($admin)
            ->post(route('admin.siswa.import'), [
                'file' => $file,
            ])
            ->assertRedirect()
            ->assertSessionHas('success');

        $this->assertDatabaseHas('siswa', ['nis' => '2425010', 'kelas_id' => $kelas7a->id]);
        $this->assertDatabaseHas('siswa', ['nis' => '2425011', 'kelas_id' => $kelas7b->id]);
    }

    public function test_import_skips_duplicate_and_invalid_rows_while_reporting_errors(): void
    {
        $admin = User::factory()->admin()->create();
        $ta = $this->createTahunAjaran();
        $kelas = Kelas::create(['nama' => '7A', 'tingkat' => 7, 'tahun_ajaran_id' => $ta->id]);

        Siswa::create([
            'nis' => '2425999',
            'nama' => 'Sudah Ada',
            'jenis_kelamin' => 'L',
            'kelas_id' => $kelas->id,
            'aktif' => true,
        ]);

        $file = $this->makeXlsxUpload([
            ['NIS', 'NAMA', 'JENIS_KELAMIN', 'NO_HP_ORTU'],
            ['2425999', 'Duplikat DB', 'L', '081234567890'],
            ['2425100', 'Invalid JK', 'X', '081234567890'],
            ['2425101', 'Valid Siswa', 'P', '081234567899'],
        ]);

        $this->actingAs($admin)
            ->post(route('admin.siswa.import'), [
                'kelas_id' => $kelas->id,
                'file' => $file,
            ])
            ->assertRedirect()
            ->assertSessionHas('success')
            ->assertSessionHas('import_errors');

        $this->assertDatabaseHas('siswa', ['nis' => '2425101', 'jenis_kelamin' => 'P']);
        $this->assertDatabaseMissing('siswa', ['nis' => '2425100']);
    }

    public function test_non_admin_cannot_import_siswa(): void
    {
        $guru = User::factory()->create(['role' => 'guru']);
        $file = UploadedFile::fake()->create('siswa.xlsx', 10);

        $this->actingAs($guru)
            ->post(route('admin.siswa.import'), ['file' => $file])
            ->assertForbidden();
    }

    public function test_import_matches_compact_and_roman_kelas_names(): void
    {
        $admin = User::factory()->admin()->create();
        $ta = $this->createTahunAjaran();
        $kelasViiA = Kelas::create(['nama' => 'VII-A', 'tingkat' => 7, 'tahun_ajaran_id' => $ta->id]);

        $file = $this->makeXlsxUpload([
            ['NIS', 'NAMA', 'JENIS_KELAMIN', 'NO_HP_ORTU', 'KELAS'],
            ['2425020', 'Budi Santoso', 'L', '081234567895', '7A'],
        ]);

        $this->actingAs($admin)
            ->post(route('admin.siswa.import'), ['file' => $file])
            ->assertRedirect()
            ->assertSessionHas('success');

        $this->assertDatabaseHas('siswa', [
            'nis' => '2425020',
            'kelas_id' => $kelasViiA->id,
        ]);
    }

    public function test_admin_can_import_multi_sheet_school_attendance_excel_format(): void
    {
        $admin = User::factory()->admin()->create();
        $ta = $this->createTahunAjaran();
        $kelasIxA = Kelas::create([
            'nama' => 'IX-A',
            'tingkat' => 9,
            'sesi' => 'siang',
            'tahun_ajaran_id' => $ta->id,
        ]);
        $kelasViiiA = Kelas::create([
            'nama' => 'VIII-A',
            'tingkat' => 8,
            'sesi' => 'pagi',
            'tahun_ajaran_id' => $ta->id,
        ]);

        $spreadsheet = new Spreadsheet();

        $sheet9A = $spreadsheet->getActiveSheet();
        $sheet9A->setTitle('9A');
        $sheet9A->setCellValue('A7', 'DAFTAR HADIR TATAP MUKA PESERTA DIDIK');
        $sheet9A->setCellValue('P10', '9A');
        $sheet9A->setCellValue('A15', 'NOMOR');
        $sheet9A->setCellValue('C15', 'NAMA SISWA');
        $sheet9A->setCellValue('D15', 'J/K');
        $sheet9A->setCellValue('A16', 'URT');
        $sheet9A->setCellValue('B16', 'INDUK');
        $sheet9A->setCellValue('A17', 1);
        $sheet9A->setCellValueExplicit('B17', '2425.7.001', DataType::TYPE_STRING);
        $sheet9A->setCellValue('C17', 'ABISHA ERNATA');
        $sheet9A->setCellValue('D17', 'L');
        $sheet9A->setCellValue('A18', 2);
        $sheet9A->setCellValueExplicit('B18', '2425.7.002', DataType::TYPE_STRING);
        $sheet9A->setCellValue('C18', 'ALSA NURRAHMADHANI');
        $sheet9A->setCellValue('D18', 'P');
        $sheet9A->setCellValue('L20', 'Soreang, …………');
        $sheet9A->setCellValue('L21', 'Guru Mata Pelajaran');

        $sheet8A = $spreadsheet->createSheet();
        $sheet8A->setTitle('8A');
        $sheet8A->setCellValue('A7', 'DAFTAR HADIR TATAP MUKA PESERTA DIDIK');
        $sheet8A->setCellValue('P10', '8A');
        $sheet8A->setCellValue('A15', 'NOMOR');
        $sheet8A->setCellValue('C15', 'NAMA SISWA');
        $sheet8A->setCellValue('D15', 'J/K');
        $sheet8A->setCellValue('A16', 'URT');
        $sheet8A->setCellValue('B16', 'INDUK');
        $sheet8A->setCellValue('A17', 1);
        $sheet8A->setCellValueExplicit('B17', '2526.7.001', DataType::TYPE_STRING);
        $sheet8A->setCellValue('C17', 'BAGAS PRATAMA');
        $sheet8A->setCellValue('D17', 'L');

        $sheet7D = $spreadsheet->createSheet();
        $sheet7D->setTitle('7D');
        $sheet7D->setCellValue('A7', 'DAFTAR HADIR TATAP MUKA PESERTA DIDIK');
        $sheet7D->setCellValue('P10', '7D');
        $sheet7D->setCellValue('A15', 'NOMOR');
        $sheet7D->setCellValue('C15', 'NAMA SISWA');
        $sheet7D->setCellValue('D15', 'J/K');
        $sheet7D->setCellValue('A16', 'URT');
        $sheet7D->setCellValue('B16', 'INDUK');
        $sheet7D->setCellValue('A17', 1);
        $sheet7D->setCellValueExplicit('B17', '2627.7.001', DataType::TYPE_STRING);
        $sheet7D->setCellValue('C17', 'ANANDA PRATAMA');
        $sheet7D->setCellValue('D17', 'L');
        $sheet7D->setCellValue('A18', 2);
        $sheet7D->setCellValue('C18', 'ZAHRA NUR LATIFAH');
        $sheet7D->setCellValue('D18', 'P');

        $tmpPath = sys_get_temp_dir() . '/' . uniqid('siswa_sordu_', true) . '.xlsx';
        $writer = new Xlsx($spreadsheet);
        $writer->save($tmpPath);

        $file = new UploadedFile(
            $tmpPath,
            'ABSEN SISWA SORDU TA 2026-2027.xlsx',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            null,
            true
        );

        $this->actingAs($admin)
            ->post(route('admin.siswa.import'), ['file' => $file])
            ->assertRedirect()
            ->assertSessionHas('success')
            ->assertSessionHas('import_errors');

        $this->assertDatabaseHas('siswa', [
            'nis' => '2425.7.001',
            'nama' => 'ABISHA ERNATA',
            'jenis_kelamin' => 'L',
            'kelas_id' => $kelasIxA->id,
        ]);

        $this->assertDatabaseHas('siswa', [
            'nis' => '2425.7.002',
            'jenis_kelamin' => 'P',
            'kelas_id' => $kelasIxA->id,
        ]);

        $this->assertDatabaseHas('siswa', [
            'nis' => '2526.7.001',
            'nama' => 'BAGAS PRATAMA',
            'kelas_id' => $kelasViiiA->id,
        ]);

        $kelasViiD = Kelas::where('nama', 'VII-D')->firstOrFail();
        $this->assertEquals(7, $kelasViiD->tingkat);
        $this->assertEquals('pagi', $kelasViiD->sesi);

        $this->assertDatabaseHas('siswa', [
            'nis' => '2627.7.001',
            'nama' => 'ANANDA PRATAMA',
            'kelas_id' => $kelasViiD->id,
        ]);

        $this->assertDatabaseMissing('siswa', [
            'nama' => 'ZAHRA NUR LATIFAH',
        ]);
    }

    public function test_admin_siswa_index_sorts_kelas_list_from_smallest_tingkat(): void
    {
        $admin = User::factory()->admin()->create();
        $ta = $this->createTahunAjaran();

        Kelas::create(['nama' => 'IX-A', 'tingkat' => 9, 'sesi' => 'siang', 'tahun_ajaran_id' => $ta->id]);
        Kelas::create(['nama' => 'VIII-A', 'tingkat' => 8, 'sesi' => 'pagi', 'tahun_ajaran_id' => $ta->id]);
        Kelas::create(['nama' => 'VII-B', 'tingkat' => 7, 'sesi' => 'pagi', 'tahun_ajaran_id' => $ta->id]);
        Kelas::create(['nama' => 'VII-A', 'tingkat' => 7, 'sesi' => 'pagi', 'tahun_ajaran_id' => $ta->id]);

        $this->actingAs($admin)
            ->get(route('admin.siswa.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Admin/Siswa/Index')
                ->where('kelasList.0.nama', 'VII-A')
                ->where('kelasList.1.nama', 'VII-B')
                ->where('kelasList.2.nama', 'VIII-A')
                ->where('kelasList.3.nama', 'IX-A')
            );
    }
}

