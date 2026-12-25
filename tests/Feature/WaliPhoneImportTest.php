<?php

namespace Tests\Feature;

use App\Models\Kelas;
use App\Models\Siswa;
use App\Models\TahunAjaran;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Inertia\Testing\AssertableInertia as Assert;
use PhpOffice\PhpSpreadsheet\Cell\Coordinate;
use PhpOffice\PhpSpreadsheet\Cell\DataType;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use Tests\TestCase;

class WaliPhoneImportTest extends TestCase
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

    /**
     * @param  array<int, array<int, mixed>>  $rows
     */
    private function makeXlsxUpload(array $rows, string $filename = 'wa_wali.xlsx'): UploadedFile
    {
        $spreadsheet = new Spreadsheet();
        $sheet = $spreadsheet->getActiveSheet();

        foreach ($rows as $rIdx => $row) {
            foreach ($row as $cIdx => $val) {
                $col = Coordinate::stringFromColumnIndex($cIdx + 1);
                $cell = $col . ($rIdx + 1);

                if (is_int($val) || is_float($val)) {
                    $sheet->setCellValue($cell, $val);
                } else {
                    $sheet->setCellValueExplicit($cell, (string) $val, DataType::TYPE_STRING);
                }
            }
        }

        $tmpPath = sys_get_temp_dir() . '/' . uniqid('wa_import_', true) . '.xlsx';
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

    public function test_preview_categorizes_google_form_rows_without_modifying_database(): void
    {
        $admin = User::factory()->admin()->create();
        $ta = $this->createTahunAjaran();
        $k7d = Kelas::create(['nama' => '7D', 'tingkat' => 7, 'tahun_ajaran_id' => $ta->id]);
        $k8c = Kelas::create(['nama' => '8C', 'tingkat' => 8, 'tahun_ajaran_id' => $ta->id]);

        $s1 = Siswa::create(['nis' => '1001', 'nama' => 'BUDI SANTOSO', 'kelas_id' => $k7d->id, 'no_hp_ortu' => null, 'aktif' => true]);
        $s2 = Siswa::create(['nis' => '1002', 'nama' => 'FAREL MEIBRASTA', 'kelas_id' => $k7d->id, 'no_hp_ortu' => null, 'aktif' => true]);
        $s3 = Siswa::create(['nis' => '1003', 'nama' => 'SITI RAHMA', 'kelas_id' => $k8c->id, 'no_hp_ortu' => null, 'aktif' => true]);
        $s4 = Siswa::create(['nis' => '1004', 'nama' => 'DENI KURNIAWAN', 'kelas_id' => $k7d->id, 'no_hp_ortu' => null, 'aktif' => true]);
        $s5 = Siswa::create(['nis' => '1005', 'nama' => 'LINA MARLINA', 'kelas_id' => $k7d->id, 'no_hp_ortu' => '081111111111', 'aktif' => true]);

        $file = $this->makeXlsxUpload([
            ['Timestamp', 'NAMA LENGKAP MURID', 'KELAS', 'NOMOR WA ORANG TUA / WALI MURID'],
            ['2026/10/16 1:00:00 PM GMT+7', 'Budi Santoso', '7D', 895312345678.0],
            ['2026/10/17 2:00:00 PM GMT+7', 'Budi Santoso', '7D', '+62 812-3456-7890'],
            ['2026/10/16 3:00:00 PM GMT+7', 'Farel mei brasta', '7D', '089611112222 / 089633334444'],
            ['2026/10/16 4:00:00 PM GMT+7', 'Siti Rahma', '7D', '85712345678'],
            ['2026/10/16 5:00:00 PM GMT+7', 'Deni Kurniawan', '7D', 'Nurhayati'],
            ['2026/10/16 6:00:00 PM GMT+7', 'Lina Marlina', '7D', '081299998888'],
            ['2026/10/16 7:00:00 PM GMT+7', 'Siswa Misterius', '7D', '081355556666'],
            ['2026/10/16 8:00:00 PM GMT+7', 'Kosong Nomor', '7D', ''],
        ]);

        $response = $this->actingAs($admin)
            ->postJson(route('admin.siswa.import-wa.preview'), ['file' => $file]);

        $response->assertOk()
            ->assertJsonPath('ok', true)
            ->assertJsonPath('summary.matched', 2)
            ->assertJsonPath('summary.review', 2)
            ->assertJsonPath('summary.unmatched', 4);

        $matched = collect($response->json('matched'))->keyBy('siswa_id');
        $this->assertSame('081234567890', $matched[$s1->id]['no_hp_ortu']);
        $this->assertSame('081299998888', $matched[$s5->id]['no_hp_ortu']);
        $this->assertTrue($matched[$s5->id]['already_has_phone']);

        $review = collect($response->json('review'))->keyBy('nama_raw');
        $this->assertSame($s2->id, $review['Farel mei brasta']['siswa_id']);
        $this->assertSame('089611112222', $review['Farel mei brasta']['no_hp_ortu']);
        $this->assertStringContainsString('089633334444', (string) $review['Farel mei brasta']['catatan_nomor']);
        $this->assertSame($s3->id, $review['Siti Rahma']['siswa_id']);
        $this->assertSame('Nama sama di kelas lain', $review['Siti Rahma']['reason']);

        $this->assertNull($s1->fresh()->no_hp_ortu);
        $this->assertNull($s4->fresh()->no_hp_ortu);
        $this->assertSame('081111111111', $s5->fresh()->no_hp_ortu);
    }

    public function test_apply_updates_only_selected_students_and_respects_overwrite_flag(): void
    {
        $admin = User::factory()->admin()->create();
        $ta = $this->createTahunAjaran();
        $kelas = Kelas::create(['nama' => '7A', 'tingkat' => 7, 'tahun_ajaran_id' => $ta->id]);

        $emptySiswa = Siswa::create(['nis' => '2001', 'nama' => 'Anak Satu', 'kelas_id' => $kelas->id, 'no_hp_ortu' => null, 'aktif' => true]);
        $filledSiswa = Siswa::create(['nis' => '2002', 'nama' => 'Anak Dua', 'kelas_id' => $kelas->id, 'no_hp_ortu' => '081100001111', 'aktif' => true]);
        $untouched = Siswa::create(['nis' => '2003', 'nama' => 'Anak Tiga', 'kelas_id' => $kelas->id, 'no_hp_ortu' => null, 'aktif' => true]);

        $this->actingAs($admin)
            ->post(route('admin.siswa.import-wa.apply'), [
                'overwrite_existing' => false,
                'items' => [
                    ['siswa_id' => $emptySiswa->id, 'no_hp_ortu' => '081234567890'],
                    ['siswa_id' => $filledSiswa->id, 'no_hp_ortu' => '081299998888'],
                ],
            ])
            ->assertRedirect(route('admin.siswa.index'))
            ->assertSessionHas('success');

        $this->assertSame('081234567890', $emptySiswa->fresh()->no_hp_ortu);
        $this->assertSame('081100001111', $filledSiswa->fresh()->no_hp_ortu);
        $this->assertNull($untouched->fresh()->no_hp_ortu);

        $this->actingAs($admin)
            ->post(route('admin.siswa.import-wa.apply'), [
                'overwrite_existing' => true,
                'items' => [
                    ['siswa_id' => $filledSiswa->id, 'no_hp_ortu' => '081299998888'],
                ],
            ])
            ->assertRedirect(route('admin.siswa.index'));

        $this->assertSame('081299998888', $filledSiswa->fresh()->no_hp_ortu);
    }

    public function test_non_admin_cannot_access_wa_import_endpoints(): void
    {
        $guru = User::factory()->create(['role' => 'guru']);
        $file = $this->makeXlsxUpload([
            ['NAMA', 'KELAS', 'NO_WA'],
            ['Budi', '7A', '081234567890'],
        ]);

        $this->actingAs($guru)
            ->postJson(route('admin.siswa.import-wa.preview'), ['file' => $file])
            ->assertForbidden();

        $this->actingAs($guru)
            ->post(route('admin.siswa.import-wa.apply'), [
                'items' => [['siswa_id' => 1, 'no_hp_ortu' => '081234567890']],
            ])
            ->assertForbidden();
    }

    public function test_index_filters_by_kontak_status_and_reports_belum_kontak_stat(): void
    {
        $admin = User::factory()->admin()->create();
        $ta = $this->createTahunAjaran();
        $kelas = Kelas::create(['nama' => '7B', 'tingkat' => 7, 'tahun_ajaran_id' => $ta->id]);

        Siswa::create(['nis' => '3001', 'nama' => 'Punya WA', 'kelas_id' => $kelas->id, 'no_hp_ortu' => '081234567890', 'aktif' => true]);
        Siswa::create(['nis' => '3002', 'nama' => 'Belum WA', 'kelas_id' => $kelas->id, 'no_hp_ortu' => null, 'aktif' => true]);
        Siswa::create(['nis' => '3003', 'nama' => 'Kosong WA', 'kelas_id' => $kelas->id, 'no_hp_ortu' => '', 'aktif' => true]);

        $this->actingAs($admin)
            ->get(route('admin.siswa.index', ['kontak_status' => 'ada']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('stats.total', 3)
                ->where('stats.kontak_valid', 1)
                ->where('stats.belum_kontak', 2)
                ->has('siswa.data', 1)
                ->where('siswa.data.0.nis', '3001')
            );

        $this->actingAs($admin)
            ->get(route('admin.siswa.index', ['kontak_status' => 'belum']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->has('siswa.data', 2)
                ->where('kelasCoverage.0.sudah_wa', 1)
                ->where('kelasCoverage.0.belum_wa', 2)
            );
    }

    public function test_export_accepts_kontak_status_filter(): void
    {
        $admin = User::factory()->admin()->create();
        $ta = $this->createTahunAjaran();
        $kelas = Kelas::create(['nama' => '7C', 'tingkat' => 7, 'tahun_ajaran_id' => $ta->id]);

        Siswa::create(['nis' => '4001', 'nama' => 'Ada WA', 'kelas_id' => $kelas->id, 'no_hp_ortu' => '081234567890', 'aktif' => true]);
        Siswa::create(['nis' => '4002', 'nama' => 'Tanpa WA', 'kelas_id' => $kelas->id, 'no_hp_ortu' => null, 'aktif' => true]);

        $this->actingAs($admin)
            ->get(route('admin.siswa.export', ['kontak_status' => 'belum']))
            ->assertOk();
    }

    public function test_reuploading_same_file_moves_saved_exact_and_review_rows_to_already_saved(): void
    {
        $admin = User::factory()->admin()->create();
        $ta = $this->createTahunAjaran();
        $k7b = Kelas::create(['nama' => '7B', 'tingkat' => 7, 'tahun_ajaran_id' => $ta->id]);
        $k8a = Kelas::create(['nama' => '8A', 'tingkat' => 8, 'tahun_ajaran_id' => $ta->id]);

        $exact = Siswa::create(['nis' => '5001', 'nama' => 'BILAL APRILLIAN', 'kelas_id' => $k7b->id, 'no_hp_ortu' => null, 'aktif' => true]);
        $fuzzy = Siswa::create(['nis' => '5002', 'nama' => 'MOCHAMAD NEVAN NUR FALAH', 'kelas_id' => $k8a->id, 'no_hp_ortu' => null, 'aktif' => true]);

        $file1 = $this->makeXlsxUpload([
            ['Timestamp', 'NAMA LENGKAP MURID', 'KELAS', 'NOMOR WA ORANG TUA / WALI MURID'],
            ['2026/10/16 1:00:00 PM GMT+7', 'BILAL APRILLIAN', '7B', '081234567890'],
            ['2026/10/16 2:00:00 PM GMT+7', 'Mochamad nevan nurfalah', '7B', '089539809676'],
        ]);

        $first = $this->actingAs($admin)
            ->postJson(route('admin.siswa.import-wa.preview'), ['file' => $file1])
            ->assertOk()
            ->assertJsonPath('summary.matched', 1)
            ->assertJsonPath('summary.review', 1)
            ->assertJsonPath('summary.already_saved', 0);

        $this->actingAs($admin)
            ->post(route('admin.siswa.import-wa.apply'), [
                'overwrite_existing' => false,
                'items' => [
                    ['siswa_id' => $exact->id, 'no_hp_ortu' => '081234567890'],
                    ['siswa_id' => $fuzzy->id, 'no_hp_ortu' => '089539809676'],
                ],
            ])
            ->assertRedirect(route('admin.siswa.index'));

        $file2 = $this->makeXlsxUpload([
            ['Timestamp', 'NAMA LENGKAP MURID', 'KELAS', 'NOMOR WA ORANG TUA / WALI MURID'],
            ['2026/10/16 1:00:00 PM GMT+7', 'BILAL APRILLIAN', '7B', '081234567890'],
            ['2026/10/16 2:00:00 PM GMT+7', 'Mochamad nevan nurfalah', '7B', '089539809676'],
        ]);

        $this->actingAs($admin)
            ->postJson(route('admin.siswa.import-wa.preview'), ['file' => $file2])
            ->assertOk()
            ->assertJsonPath('summary.matched', 0)
            ->assertJsonPath('summary.review', 0)
            ->assertJsonPath('summary.already_saved', 2)
            ->assertJsonPath('summary.unmatched', 0);
    }
}
