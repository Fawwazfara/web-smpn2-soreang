<?php

namespace App\Imports;

use App\Models\Kelas;
use App\Models\Siswa;
use App\Models\TahunAjaran;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Maatwebsite\Excel\Concerns\SkipsEmptyRows;
use Maatwebsite\Excel\Concerns\ToCollection;
use Maatwebsite\Excel\Concerns\WithHeadingRow;
use PhpOffice\PhpSpreadsheet\Cell\Coordinate;
use PhpOffice\PhpSpreadsheet\IOFactory;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;

class SiswaImport implements SkipsEmptyRows, ToCollection, WithHeadingRow
{
    private int $importedCount = 0;

    private int $skippedCount = 0;

    /** @var array<int, string> */
    private array $errors = [];

    /** @var array<string, int> */
    private array $kelasMap = [];

    /** @var array<string, true> */
    private array $existingNis = [];

    /** @var array<int, string> */
    private array $createdClasses = [];

    private ?int $tahunAjaranAktifId = null;

    private bool $preferRomanKelasNama = true;

    public function __construct(protected ?int $defaultKelasId = null)
    {
        $this->tahunAjaranAktifId = TahunAjaran::query()->where('aktif', true)->value('id');

        $kelases = Kelas::query()
            ->with('tahunAjaran:id,aktif')
            ->get(['id', 'nama', 'tahun_ajaran_id']);

        $activeNames = $kelases
            ->filter(fn (Kelas $k) => (bool) $k->tahunAjaran?->aktif)
            ->pluck('nama');

        if ($activeNames->isNotEmpty()) {
            $hasRoman = $activeNames->contains(fn (string $n) => (bool) preg_match('/^(vii|viii|ix)\b/i', trim($n)));
            $hasArabic = $activeNames->contains(fn (string $n) => (bool) preg_match('/^[789]\b/', trim($n)));
            if ($hasArabic && ! $hasRoman) {
                $this->preferRomanKelasNama = false;
            }
        }

        foreach ($kelases as $kelas) {
            $key = $this->normalizeKey($kelas->nama);
            $compactKey = $this->compactKelasKey($kelas->nama);
            if (! isset($this->kelasMap[$key]) || $kelas->tahunAjaran?->aktif) {
                $this->kelasMap[$key] = $kelas->id;
            }
            if ($compactKey !== '' && (! isset($this->kelasMap[$compactKey]) || $kelas->tahunAjaran?->aktif)) {
                $this->kelasMap[$compactKey] = $kelas->id;
            }
        }

        foreach (Siswa::query()->pluck('nis') as $nis) {
            $this->existingNis[(string) $nis] = true;
        }
    }

    public function importFile(string $path, ?string $extension = null): void
    {
        $ext = strtolower((string) $extension);
        $reader = $ext === 'csv'
            ? IOFactory::createReader('Csv')
            : IOFactory::createReaderForFile($path);

        if (method_exists($reader, 'setReadDataOnly')) {
            $reader->setReadDataOnly(true);
        }

        $spreadsheet = $reader->load($path);
        $recordsToInsert = [];
        $now = now();
        $sheetCount = $spreadsheet->getSheetCount();

        foreach ($spreadsheet->getWorksheetIterator() as $worksheet) {
            $rosterMeta = $this->detectSchoolAttendanceHeader($worksheet);

            if ($rosterMeta !== null) {
                $this->extractSchoolAttendanceRows(
                    $worksheet,
                    $rosterMeta,
                    $sheetCount > 1,
                    $recordsToInsert,
                    $now
                );

                continue;
            }

            $this->extractFlatWorksheetRows(
                $worksheet,
                $sheetCount > 1,
                $recordsToInsert,
                $now
            );
        }

        $this->persistRecords($recordsToInsert);
    }

    public function collection(Collection $rows): void
    {
        $recordsToInsert = [];
        $now = now();

        foreach ($rows as $index => $row) {
            $rowNumber = $index + 2;
            $data = $row instanceof Collection ? $row->toArray() : (array) $row;

            $nis = $this->cleanString($this->pick($data, ['nis', 'nisn', 'nomor_induk', 'induk']));
            $nama = $this->cleanString($this->pick($data, ['nama', 'nama_siswa', 'nama_lengkap']));
            $jkRaw = $this->cleanString($this->pick($data, ['jenis_kelamin', 'jk', 'j_k', 'kelamin', 'gender', 'l_p']));
            $phoneRaw = $this->cleanString($this->pick($data, ['no_hp_ortu', 'no_hp', 'no_telp', 'no_telepon', 'telepon', 'telp', 'hp', 'wa', 'no_wa']));
            $kelasRaw = $this->cleanString($this->pick($data, ['kelas', 'nama_kelas', 'rombel']));

            $this->queueStudentRow(
                "Baris {$rowNumber}",
                $nis,
                $nama,
                $jkRaw,
                $phoneRaw,
                $kelasRaw,
                false,
                $recordsToInsert,
                $now
            );
        }

        $this->persistRecords($recordsToInsert);
    }

    /**
     * @return array{nisCol: int, namaCol: int, jkCol: ?int, startRow: int}|null
     */
    private function detectSchoolAttendanceHeader(Worksheet $sheet): ?array
    {
        $maxScanRow = min(25, (int) $sheet->getHighestDataRow());
        $maxScanCol = min(15, Coordinate::columnIndexFromString($sheet->getHighestDataColumn() ?: 'A'));

        for ($r = 1; $r <= $maxScanRow; $r++) {
            $namaCol = null;
            $nisCol = null;
            $jkCol = null;
            $inNextRow = false;

            for ($c = 1; $c <= $maxScanCol; $c++) {
                $label = $this->normalizeHeaderToken($this->readCellString($sheet, $c, $r));
                if (in_array($label, ['nama_siswa', 'nama_peserta_didik'], true)) {
                    $namaCol = $c;
                } elseif (in_array($label, ['induk', 'no_induk', 'nomor_induk', 'nis', 'nisn'], true)) {
                    $nisCol = $c;
                } elseif (in_array($label, ['j_k', 'jk', 'jenis_kelamin', 'l_p'], true)) {
                    $jkCol = $c;
                }
            }

            if ($namaCol !== null && $nisCol === null && ($r + 1) <= $maxScanRow) {
                for ($c = 1; $c <= $maxScanCol; $c++) {
                    $nextLabel = $this->normalizeHeaderToken($this->readCellString($sheet, $c, $r + 1));
                    if (in_array($nextLabel, ['induk', 'no_induk', 'nomor_induk', 'nis', 'nisn'], true)) {
                        $nisCol = $c;
                        $inNextRow = true;
                        break;
                    }
                }
            }

            if ($namaCol !== null && $nisCol !== null) {
                return [
                    'nisCol' => $nisCol,
                    'namaCol' => $namaCol,
                    'jkCol' => $jkCol,
                    'startRow' => $inNextRow ? $r + 2 : $r + 1,
                ];
            }
        }

        return null;
    }

    /**
     * @param  array{nisCol: int, namaCol: int, jkCol: ?int, startRow: int}  $meta
     * @param  array<int, array<string, mixed>>  $recordsToInsert
     */
    private function extractSchoolAttendanceRows(
        Worksheet $sheet,
        array $meta,
        bool $isMultiSheet,
        array &$recordsToInsert,
        mixed $now
    ): void {
        $sheetTitle = trim((string) $sheet->getTitle());
        $kelasFromSheet = $this->detectClassFromAttendanceSheet($sheet, $sheetTitle);
        $maxRow = (int) $sheet->getHighestDataRow();

        for ($r = $meta['startRow']; $r <= $maxRow; $r++) {
            $nis = $this->cleanString($sheet->getCell([$meta['nisCol'], $r])->getValue());
            $nama = $this->cleanString($sheet->getCell([$meta['namaCol'], $r])->getValue());
            $jkRaw = $meta['jkCol'] !== null
                ? $this->cleanString($sheet->getCell([$meta['jkCol'], $r])->getValue())
                : '';

            // Hentikan pembacaan saat menyentuh area tanda tangan di bagian bawah daftar hadir
            $rowMarker = mb_strtolower($this->readCellString($sheet, 12, $r).' '.$this->readCellString($sheet, 1, $r).' '.$nama);
            if (
                str_contains($rowMarker, 'guru mata pelajaran')
                || str_contains($rowMarker, 'mengetahui')
                || preg_match('/^soreang\s*,/i', trim($this->readCellString($sheet, 12, $r))) === 1
            ) {
                break;
            }

            if ($nis === '' && $nama === '' && $jkRaw === '') {
                continue;
            }

            $label = ($isMultiSheet || $sheetTitle !== '')
                ? "Sheet {$sheetTitle} Baris {$r}"
                : "Baris {$r}";

            if ($nis === '' && $nama !== '') {
                $this->recordLabeledError($label, "Kolom INDUK/NIS untuk siswa '{$nama}' wajib diisi.");
                continue;
            }

            $this->queueStudentRow(
                $label,
                $nis,
                $nama,
                $jkRaw,
                '',
                $kelasFromSheet,
                true,
                $recordsToInsert,
                $now
            );
        }
    }

    /**
     * @param  array<int, array<string, mixed>>  $recordsToInsert
     */
    private function extractFlatWorksheetRows(
        Worksheet $sheet,
        bool $isMultiSheet,
        array &$recordsToInsert,
        mixed $now
    ): void {
        $maxRow = (int) $sheet->getHighestDataRow();
        $maxCol = Coordinate::columnIndexFromString($sheet->getHighestDataColumn() ?: 'A');
        if ($maxRow < 2 || $maxCol < 1) {
            return;
        }

        $headings = [];
        for ($c = 1; $c <= $maxCol; $c++) {
            $headings[$c] = $this->normalizeHeaderToken($this->readCellString($sheet, $c, 1));
        }

        $sheetTitle = trim((string) $sheet->getTitle());

        for ($r = 2; $r <= $maxRow; $r++) {
            $data = [];
            for ($c = 1; $c <= $maxCol; $c++) {
                $key = $headings[$c] ?? '';
                if ($key !== '') {
                    $data[$key] = $sheet->getCell([$c, $r])->getValue();
                }
            }

            $nis = $this->cleanString($this->pick($data, ['nis', 'nisn', 'nomor_induk', 'induk']));
            $nama = $this->cleanString($this->pick($data, ['nama', 'nama_siswa', 'nama_lengkap']));
            $jkRaw = $this->cleanString($this->pick($data, ['jenis_kelamin', 'jk', 'j_k', 'kelamin', 'gender', 'l_p']));
            $phoneRaw = $this->cleanString($this->pick($data, ['no_hp_ortu', 'no_hp', 'no_telp', 'no_telepon', 'telepon', 'telp', 'hp', 'wa', 'no_wa']));
            $kelasRaw = $this->cleanString($this->pick($data, ['kelas', 'nama_kelas', 'rombel']));

            $label = $isMultiSheet && $sheetTitle !== ''
                ? "Sheet {$sheetTitle} Baris {$r}"
                : "Baris {$r}";

            $this->queueStudentRow(
                $label,
                $nis,
                $nama,
                $jkRaw,
                $phoneRaw,
                $kelasRaw,
                false,
                $recordsToInsert,
                $now
            );
        }
    }

    /**
     * @param  array<int, array<string, mixed>>  $recordsToInsert
     */
    private function queueStudentRow(
        string $rowLabel,
        string $nis,
        string $nama,
        string $jkRaw,
        string $phoneRaw,
        string $kelasRaw,
        bool $allowAutoCreateKelas,
        array &$recordsToInsert,
        mixed $now
    ): void {
        if ($nis === '' && $nama === '' && $jkRaw === '' && $phoneRaw === '' && $kelasRaw === '') {
            return;
        }

        if ($nis === '') {
            $this->recordLabeledError($rowLabel, 'Kolom NIS wajib diisi.');
            return;
        }

        if (mb_strlen($nis) > 20) {
            $this->recordLabeledError($rowLabel, "NIS '{$nis}' melebihi 20 karakter.");
            return;
        }

        if (isset($this->existingNis[$nis])) {
            $this->recordLabeledError($rowLabel, "NIS '{$nis}' sudah terdaftar atau duplikat di file.");
            return;
        }

        if ($nama === '') {
            $this->recordLabeledError($rowLabel, "Nama siswa untuk NIS '{$nis}' wajib diisi.");
            return;
        }

        [$jenisKelamin, $jkError] = $this->normalizeJenisKelamin($jkRaw);
        if ($jkError !== null) {
            $this->recordLabeledError($rowLabel, $jkError);
            return;
        }

        [$noHpOrtu, $phoneError] = $this->normalizePhone($phoneRaw);
        if ($phoneError !== null) {
            $this->recordLabeledError($rowLabel, $phoneError);
            return;
        }

        [$kelasId, $kelasError] = $this->resolveKelasId($kelasRaw, $allowAutoCreateKelas);
        if ($kelasError !== null) {
            $this->recordLabeledError($rowLabel, $kelasError);
            return;
        }

        $this->existingNis[$nis] = true;
        $recordsToInsert[] = [
            'nis' => $nis,
            'nama' => mb_substr($nama, 0, 255),
            'jenis_kelamin' => $jenisKelamin,
            'kelas_id' => $kelasId,
            'no_hp_ortu' => $noHpOrtu,
            'aktif' => true,
            'created_at' => $now,
            'updated_at' => $now,
        ];
    }

    /**
     * @param  array<int, array<string, mixed>>  $recordsToInsert
     */
    private function persistRecords(array $recordsToInsert): void
    {
        if ($recordsToInsert === []) {
            return;
        }

        DB::transaction(function () use ($recordsToInsert): void {
            foreach (array_chunk($recordsToInsert, 200) as $chunk) {
                Siswa::insert($chunk);
            }
        });

        $this->importedCount = count($recordsToInsert);
    }

    /**
     * @return array<int, string>
     */
    public function getCreatedClasses(): array
    {
        return $this->createdClasses;
    }

    public function getImportedCount(): int
    {
        return $this->importedCount;
    }

    public function getSkippedCount(): int
    {
        return $this->skippedCount;
    }

    /**
     * @return array<int, string>
     */
    public function getErrors(): array
    {
        return $this->errors;
    }

    /**
     * @param  array<string, mixed>  $row
     * @param  array<int, string>  $keys
     */
    private function pick(array $row, array $keys): mixed
    {
        foreach ($keys as $key) {
            if (array_key_exists($key, $row) && $row[$key] !== null && trim((string) $row[$key]) !== '') {
                return $row[$key];
            }
        }

        return null;
    }

    private function cleanString(mixed $value): string
    {
        if ($value === null) {
            return '';
        }

        if (is_float($value) && floor($value) === $value) {
            return number_format($value, 0, '', '');
        }

        return trim((string) $value);
    }

    private function normalizeKey(string $value): string
    {
        return preg_replace('/\s+/', ' ', mb_strtolower(trim($value))) ?? '';
    }

    private function compactKelasKey(string $value): string
    {
        $normalized = mb_strtolower(trim($value));
        $normalized = preg_replace('/^(viii|vii|ix|9|8|7)[\s\-_.]*/', '$1', $normalized) ?? $normalized;
        $normalized = preg_replace(['/^viii/', '/^vii/', '/^ix/'], ['8', '7', '9'], $normalized) ?? $normalized;

        return preg_replace('/[\s\-_.]+/', '', $normalized) ?? '';
    }

    /**
     * @return array{0: ?string, 1: ?string}
     */
    private function normalizeJenisKelamin(string $raw): array
    {
        if ($raw === '') {
            return [null, null];
        }

        $key = mb_strtolower($raw);

        if (in_array($key, ['l', 'lk', 'laki', 'laki-laki', 'laki laki', 'male', 'm', 'pria'], true)) {
            return ['L', null];
        }

        if (in_array($key, ['p', 'pr', 'perempuan', 'wanita', 'female', 'f'], true)) {
            return ['P', null];
        }

        return [null, "Jenis kelamin '{$raw}' tidak valid (gunakan L atau P)."];
    }

    /**
     * @return array{0: ?string, 1: ?string}
     */
    private function normalizePhone(string $raw): array
    {
        if ($raw === '') {
            return [null, null];
        }

        $digits = preg_replace('/[^0-9]/', '', $raw) ?? '';
        if ($digits === '') {
            return [null, null];
        }

        if (str_starts_with($digits, '62')) {
            $digits = '0' . substr($digits, 2);
        } elseif (str_starts_with($digits, '8')) {
            $digits = '0' . $digits;
        }

        if (! preg_match('/^08[1-9][0-9]{7,11}$/', $digits)) {
            return [null, "Nomor HP wali '{$raw}' tidak valid (gunakan format 08... atau 628...)."];
        }

        return [$digits, null];
    }

    private function readCellString(Worksheet $sheet, int $colIndex, int $row): string
    {
        return trim((string) $sheet->getCell([$colIndex, $row])->getValue());
    }

    private function normalizeHeaderToken(string $raw): string
    {
        $clean = preg_replace('/[^a-z0-9]+/', '_', mb_strtolower(trim($raw))) ?? '';

        return trim($clean, '_');
    }

    private function detectClassFromAttendanceSheet(Worksheet $sheet, string $sheetTitle): string
    {
        // Format sekolah menaruh kode kelas di sel P10 (mis. "9A", "7D") dan/atau pada nama tab sheet
        $cellP10 = $this->cleanString($sheet->getCell('P10')->getValue());
        if ($cellP10 !== '' && preg_match('/^(vii|viii|ix|7|8|9)[\s\-_.]*[a-z0-9]+$/i', $cellP10) === 1) {
            return $cellP10;
        }

        if ($sheetTitle !== '' && preg_match('/^(vii|viii|ix|7|8|9)[\s\-_.]*[a-z0-9]+$/i', $sheetTitle) === 1) {
            return $sheetTitle;
        }

        return $cellP10 !== '' ? $cellP10 : '';
    }

    /**
     * @return array{0: ?int, 1: ?string}
     */
    private function resolveKelasId(string $kelasRaw, bool $allowAutoCreate = false): array
    {
        if ($kelasRaw !== '') {
            $key = $this->normalizeKey($kelasRaw);
            $compactKey = $this->compactKelasKey($kelasRaw);
            $matchedId = $this->kelasMap[$key] ?? $this->kelasMap[$compactKey] ?? null;

            if ($matchedId === null && $allowAutoCreate) {
                $matchedId = $this->autoCreateKelas($kelasRaw);
            }

            if ($matchedId === null) {
                return [null, "Kelas '{$kelasRaw}' tidak ditemukan di master data kelas."];
            }

            return [$matchedId, null];
        }

        if ($this->defaultKelasId !== null) {
            return [$this->defaultKelasId, null];
        }

        return [null, 'Kelas belum dipilih (pilih kelas tujuan atau isi kolom KELAS).'];
    }

    private function autoCreateKelas(string $kelasRaw): ?int
    {
        if ($this->tahunAjaranAktifId === null) {
            return null;
        }

        if (preg_match('/^(vii|viii|ix|7|8|9)[\s\-_.]*([a-z0-9]+)$/i', trim($kelasRaw), $matches) !== 1) {
            return null;
        }

        $tingkatToken = mb_strtolower($matches[1]);
        $suffix = mb_strtoupper($matches[2]);

        $tingkat = match ($tingkatToken) {
            'vii', '7' => 7,
            'viii', '8' => 8,
            'ix', '9' => 9,
            default => null,
        };

        if ($tingkat === null) {
            return null;
        }

        $roman = match ($tingkat) {
            7 => 'VII',
            8 => 'VIII',
            9 => 'IX',
        };

        $namaKelas = $this->preferRomanKelasNama
            ? "{$roman}-{$suffix}"
            : "{$tingkat}{$suffix}";

        $kelas = Kelas::create([
            'nama' => $namaKelas,
            'tingkat' => $tingkat,
            'sesi' => $tingkat === 9 ? 'siang' : 'pagi',
            'tahun_ajaran_id' => $this->tahunAjaranAktifId,
            'wali_kelas_id' => null,
        ]);

        $this->kelasMap[$this->normalizeKey($namaKelas)] = $kelas->id;
        $this->kelasMap[$this->compactKelasKey($namaKelas)] = $kelas->id;
        $this->createdClasses[] = $namaKelas;

        return $kelas->id;
    }

    private function recordLabeledError(string $rowLabel, string $message): void
    {
        $this->skippedCount++;
        if (count($this->errors) < 25) {
            $this->errors[] = "{$rowLabel}: {$message}";
        }
    }
}
