<?php

namespace App\Imports;

use App\Models\Kelas;
use App\Models\Siswa;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Maatwebsite\Excel\Concerns\SkipsEmptyRows;
use Maatwebsite\Excel\Concerns\ToCollection;
use Maatwebsite\Excel\Concerns\WithHeadingRow;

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

    public function __construct(protected ?int $defaultKelasId = null)
    {
        $kelases = Kelas::query()
            ->with('tahunAjaran:id,aktif')
            ->get(['id', 'nama', 'tahun_ajaran_id']);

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

    public function collection(Collection $rows): void
    {
        $recordsToInsert = [];
        $now = now();

        foreach ($rows as $index => $row) {
            $rowNumber = $index + 2;
            $data = $row instanceof Collection ? $row->toArray() : (array) $row;

            $nis = $this->cleanString($this->pick($data, ['nis', 'nisn', 'nomor_induk']));
            $nama = $this->cleanString($this->pick($data, ['nama', 'nama_siswa', 'nama_lengkap']));
            $jkRaw = $this->cleanString($this->pick($data, ['jenis_kelamin', 'jk', 'kelamin', 'gender', 'l_p']));
            $phoneRaw = $this->cleanString($this->pick($data, ['no_hp_ortu', 'no_hp', 'no_telp', 'no_telepon', 'telepon', 'telp', 'hp', 'wa', 'no_wa']));
            $kelasRaw = $this->cleanString($this->pick($data, ['kelas', 'nama_kelas', 'rombel']));

            if ($nis === '' && $nama === '' && $jkRaw === '' && $phoneRaw === '' && $kelasRaw === '') {
                continue;
            }

            if ($nis === '') {
                $this->recordError($rowNumber, 'Kolom NIS wajib diisi.');
                continue;
            }

            if (mb_strlen($nis) > 20) {
                $this->recordError($rowNumber, "NIS '{$nis}' melebihi 20 karakter.");
                continue;
            }

            if (isset($this->existingNis[$nis])) {
                $this->recordError($rowNumber, "NIS '{$nis}' sudah terdaftar atau duplikat di file.");
                continue;
            }

            if ($nama === '') {
                $this->recordError($rowNumber, "Nama siswa untuk NIS '{$nis}' wajib diisi.");
                continue;
            }

            [$jenisKelamin, $jkError] = $this->normalizeJenisKelamin($jkRaw);
            if ($jkError !== null) {
                $this->recordError($rowNumber, $jkError);
                continue;
            }

            [$noHpOrtu, $phoneError] = $this->normalizePhone($phoneRaw);
            if ($phoneError !== null) {
                $this->recordError($rowNumber, $phoneError);
                continue;
            }

            [$kelasId, $kelasError] = $this->resolveKelasId($kelasRaw);
            if ($kelasError !== null) {
                $this->recordError($rowNumber, $kelasError);
                continue;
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

        if ($recordsToInsert !== []) {
            DB::transaction(function () use ($recordsToInsert): void {
                foreach (array_chunk($recordsToInsert, 200) as $chunk) {
                    Siswa::insert($chunk);
                }
            });
            $this->importedCount = count($recordsToInsert);
        }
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
        $normalized = str_replace(['vii', 'viii', 'ix'], ['7', '8', '9'], $normalized);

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

    /**
     * @return array{0: ?int, 1: ?string}
     */
    private function resolveKelasId(string $kelasRaw): array
    {
        if ($kelasRaw !== '') {
            $key = $this->normalizeKey($kelasRaw);
            $compactKey = $this->compactKelasKey($kelasRaw);
            $matchedId = $this->kelasMap[$key] ?? $this->kelasMap[$compactKey] ?? null;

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

    private function recordError(int $rowNumber, string $message): void
    {
        $this->skippedCount++;
        if (count($this->errors) < 25) {
            $this->errors[] = "Baris {$rowNumber}: {$message}";
        }
    }
}
