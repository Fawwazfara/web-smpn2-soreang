<?php

namespace App\Imports;

use App\Models\JadwalSlot;
use App\Models\JadwalVersi;
use App\Models\JamPelajaran;
use App\Models\Kelas;
use App\Models\Mapel;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Maatwebsite\Excel\Concerns\SkipsEmptyRows;
use Maatwebsite\Excel\Concerns\ToCollection;
use Maatwebsite\Excel\Concerns\WithHeadingRow;

class JadwalImport implements SkipsEmptyRows, ToCollection, WithHeadingRow
{
    private int $importedCount = 0;

    private int $skippedCount = 0;

    /** @var array<int, string> */
    private array $errors = [];

    /** @var array<string, int> */
    private array $kelasMap = [];

    /** @var array<string, int> */
    private array $mapelMap = [];

    /** @var array<string, int> */
    private array $guruMap = [];

    /** @var array<string, JamPelajaran> */
    private array $jamLookup = [];

    public function __construct(
        protected JadwalVersi $versi,
        protected ?int $defaultKelasId = null,
        protected ?string $defaultSesi = null,
        protected bool $replaceExisting = true,
        protected bool $allowCombinedClasses = false,
    ) {
        foreach (Kelas::query()->with('tahunAjaran:id,aktif')->get(['id', 'nama', 'tahun_ajaran_id']) as $k) {
            $key = $this->normalizeKey($k->nama);
            if (! isset($this->kelasMap[$key]) || $k->tahunAjaran?->aktif) {
                $this->kelasMap[$key] = $k->id;
            }
        }

        foreach (Mapel::query()->get(['id', 'kode', 'nama']) as $m) {
            if ($m->kode) {
                $this->mapelMap[$this->normalizeKey($m->kode)] = $m->id;
            }
            if ($m->nama) {
                $this->mapelMap[$this->normalizeKey($m->nama)] = $m->id;
            }
        }

        foreach (User::query()->where('role', 'guru')->get(['id', 'username', 'nama']) as $g) {
            if ($g->username) {
                $this->guruMap[$this->normalizeKey($g->username)] = $g->id;
            }
            if ($g->nama) {
                $this->guruMap[$this->normalizeKey($g->nama)] = $g->id;
            }
        }

        foreach (JamPelajaran::query()->get() as $jam) {
            $this->jamLookup["{$jam->sesi}:{$jam->hari}:{$jam->jam_ke}"] = $jam;
        }
    }

    public function collection(Collection $rows): void
    {
        foreach ($rows as $index => $row) {
            $rowNumber = $index + 2;
            $data = $row instanceof Collection ? $row->toArray() : (array) $row;

            $hariRaw = $this->cleanString($this->pick($data, ['hari', 'day']));
            $jamKeRaw = $this->cleanString($this->pick($data, ['jam_ke', 'jam', 'jp']));
            $sesiRaw = $this->cleanString($this->pick($data, ['sesi', 'shift']));
            $kelasRaw = $this->cleanString($this->pick($data, ['kelas', 'nama_kelas', 'rombel']));
            $mapelRaw = $this->cleanString($this->pick($data, ['mapel', 'kode_mapel', 'mata_pelajaran', 'nama_mapel']));
            $guruRaw = $this->cleanString($this->pick($data, ['guru', 'nip', 'nuptk', 'nama_guru', 'pengampu', 'guru_pengampu']));
            $durasiRaw = $this->cleanString($this->pick($data, ['durasi', 'jumlah_jp']));

            if ($hariRaw === '' && $jamKeRaw === '' && $mapelRaw === '' && $kelasRaw === '') {
                continue;
            }

            $hari = $this->parseHari($hariRaw);
            if ($hari === null) {
                $this->recordError($rowNumber, "Hari '{$hariRaw}' tidak valid (gunakan Senin-Jumat atau 1-5).");
                continue;
            }

            if ($jamKeRaw === '' || ! is_numeric($jamKeRaw) || (int) $jamKeRaw < 1) {
                $this->recordError($rowNumber, "Jam ke '{$jamKeRaw}' tidak valid.");
                continue;
            }
            $jamKe = (int) $jamKeRaw;

            $sesi = $this->parseSesi($sesiRaw) ?? $this->defaultSesi ?? 'pagi';
            if (! in_array($sesi, ['pagi', 'siang'], true)) {
                $this->recordError($rowNumber, "Sesi '{$sesiRaw}' tidak valid (gunakan pagi atau siang).");
                continue;
            }

            $kelasId = $this->resolveKelasId($kelasRaw);
            if ($kelasId === null) {
                $msg = $kelasRaw !== ''
                    ? "Kelas '{$kelasRaw}' tidak ditemukan di master kelas."
                    : 'Kelas belum ditentukan (isi kolom KELAS atau pilih kelas di form).';
                $this->recordError($rowNumber, $msg);
                continue;
            }

            if ($mapelRaw === '' || ! isset($this->mapelMap[$this->normalizeKey($mapelRaw)])) {
                $this->recordError($rowNumber, "Mata pelajaran '{$mapelRaw}' tidak ditemukan (gunakan kode atau nama mapel yang terdaftar).");
                continue;
            }
            $mapelId = $this->mapelMap[$this->normalizeKey($mapelRaw)];

            $guruId = null;
            if ($guruRaw !== '') {
                $guruKey = $this->normalizeKey($guruRaw);
                if (! isset($this->guruMap[$guruKey])) {
                    $this->recordError($rowNumber, "Guru '{$guruRaw}' tidak ditemukan (gunakan NIP/username atau nama guru ber-role guru).");
                    continue;
                }
                $guruId = $this->guruMap[$guruKey];
            }

            $durasi = $durasiRaw === '' ? 1 : (int) $durasiRaw;
            if ($durasi < 1 || $durasi > 4) {
                $this->recordError($rowNumber, "Durasi '{$durasiRaw}' harus antara 1 sampai 4 JP.");
                continue;
            }

            $jamIds = [];
            $missingJam = false;
            for ($i = 0; $i < $durasi; $i++) {
                $targetKe = $jamKe + $i;
                $jamObj = $this->jamLookup["{$sesi}:{$hari}:{$targetKe}"] ?? null;
                if (! $jamObj) {
                    $this->recordError($rowNumber, "Jam ke-{$targetKe} untuk sesi {$sesi} hari ke-{$hari} tidak tersedia di Master Jam Pelajaran.");
                    $missingJam = true;
                    break;
                }
                $jamIds[] = $jamObj->id;
            }
            if ($missingJam) {
                continue;
            }

            if (! $this->replaceExisting) {
                $occupied = JadwalSlot::query()
                    ->where('versi_id', $this->versi->id)
                    ->where('hari', $hari)
                    ->where('kelas_id', $kelasId)
                    ->whereIn('jam_pelajaran_id', $jamIds)
                    ->exists();
                if ($occupied) {
                    $this->recordError($rowNumber, "Slot kelas pada hari ke-{$hari} jam ke-{$jamKe} sudah terisi.");
                    continue;
                }
            }

            if ($guruId !== null && ! $this->allowCombinedClasses) {
                $teacherConflict = JadwalSlot::query()
                    ->where('versi_id', $this->versi->id)
                    ->where('hari', $hari)
                    ->whereIn('jam_pelajaran_id', $jamIds)
                    ->where('guru_id', $guruId)
                    ->where('kelas_id', '!=', $kelasId)
                    ->exists();

                if ($teacherConflict) {
                    $this->recordError($rowNumber, "Guru '{$guruRaw}' bentrok mengajar kelas lain pada hari ke-{$hari} jam ke-{$jamKe}.");
                    continue;
                }
            }

            DB::transaction(function () use ($hari, $kelasId, $mapelId, $guruId, $durasi, $jamIds): void {
                JadwalSlot::query()
                    ->where('versi_id', $this->versi->id)
                    ->where('hari', $hari)
                    ->where('kelas_id', $kelasId)
                    ->whereIn('jam_pelajaran_id', $jamIds)
                    ->delete();

                foreach ($jamIds as $idx => $jamId) {
                    JadwalSlot::create([
                        'versi_id' => $this->versi->id,
                        'hari' => $hari,
                        'jam_pelajaran_id' => $jamId,
                        'kelas_id' => $kelasId,
                        'mapel_id' => $mapelId,
                        'guru_id' => $guruId,
                        'durasi' => $idx === 0 ? $durasi : 1,
                    ]);
                }
            });

            $this->importedCount++;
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

    private function parseHari(string $raw): ?int
    {
        if ($raw === '') {
            return null;
        }

        if (is_numeric($raw)) {
            $num = (int) $raw;

            return ($num >= 1 && $num <= 5) ? $num : null;
        }

        return match ($this->normalizeKey($raw)) {
            'senin', 'mon', 'monday' => 1,
            'selasa', 'tue', 'tuesday' => 2,
            'rabu', 'wed', 'wednesday' => 3,
            'kamis', 'thu', 'thursday' => 4,
            'jumat', "jum'at", 'fri', 'friday' => 5,
            default => null,
        };
    }

    private function parseSesi(string $raw): ?string
    {
        if ($raw === '') {
            return null;
        }

        return match ($this->normalizeKey($raw)) {
            'pagi', 'morning' => 'pagi',
            'siang', 'sore', 'afternoon' => 'siang',
            default => mb_strtolower($raw),
        };
    }

    private function resolveKelasId(string $kelasRaw): ?int
    {
        if ($kelasRaw !== '') {
            return $this->kelasMap[$this->normalizeKey($kelasRaw)] ?? null;
        }

        return $this->defaultKelasId;
    }

    private function recordError(int $rowNumber, string $message): void
    {
        $this->skippedCount++;
        if (count($this->errors) < 25) {
            $this->errors[] = "Baris {$rowNumber}: {$message}";
        }
    }
}

