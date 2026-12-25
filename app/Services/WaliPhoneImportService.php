<?php

namespace App\Services;

use App\Models\Kelas;
use App\Models\Siswa;
use Carbon\Carbon;
use PhpOffice\PhpSpreadsheet\Cell\Coordinate;
use PhpOffice\PhpSpreadsheet\IOFactory;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;

class WaliPhoneImportService
{
    /**
     * @return array<string, mixed>
     */
    public function preview(string $path, ?string $extension = null): array
    {
        $ext = strtolower((string) $extension);
        $reader = $ext === 'csv'
            ? IOFactory::createReader('Csv')
            : IOFactory::createReaderForFile($path);

        if (method_exists($reader, 'setReadDataOnly')) {
            $reader->setReadDataOnly(true);
        }

        $spreadsheet = $reader->load($path);
        $sheet = $spreadsheet->getActiveSheet();
        $headerMeta = $this->detectHeaderRow($sheet);

        if ($headerMeta === null) {
            return [
                'ok' => false,
                'message' => 'Header kolom tidak dikenali. Pastikan file memiliki kolom Nama Siswa dan Nomor WA Orang Tua.',
            ];
        }

        $students = Siswa::query()
            ->with(['kelas:id,nama,tingkat,tahun_ajaran_id', 'kelas.tahunAjaran:id,aktif'])
            ->orderBy('nama')
            ->get(['id', 'nis', 'nama', 'kelas_id', 'no_hp_ortu', 'aktif']);

        $byNis = [];
        $byNameKelas = [];
        $byName = [];
        $byKelas = [];
        $allIndex = [];
        $studentOptions = [];

        foreach ($students as $student) {
            $kelasNama = (string) ($student->kelas?->nama ?? '');
            $kelasKey = $this->compactKelasKey($kelasNama);
            $nameKey = $this->normalizeName($student->nama);
            $isActiveTa = (bool) ($student->kelas?->tahunAjaran?->aktif ?? false);

            $entry = [
                'id' => $student->id,
                'nis' => (string) $student->nis,
                'nama' => (string) $student->nama,
                'kelas_id' => $student->kelas_id,
                'kelas' => $kelasNama,
                'kelas_key' => $kelasKey,
                'name_key' => $nameKey,
                'no_hp_ortu' => $student->no_hp_ortu ? (string) $student->no_hp_ortu : null,
                'aktif' => (bool) $student->aktif,
                'active_ta' => $isActiveTa,
            ];

            $byNis[(string) $student->nis] = $entry;
            $byNameKelas["{$nameKey}|{$kelasKey}"][] = $entry;
            $byName[$nameKey][] = $entry;
            $byKelas[$kelasKey][] = $entry;
            $allIndex[] = $entry;
            $studentOptions[] = [
                'id' => $entry['id'],
                'nis' => $entry['nis'],
                'nama' => $entry['nama'],
                'kelas' => $entry['kelas'],
                'no_hp_ortu' => $entry['no_hp_ortu'],
            ];
        }

        $rawRows = $this->extractRows($sheet, $headerMeta);
        $matched = [];
        $review = [];
        $alreadySaved = [];
        $unmatched = [];
        $seenBestByStudent = [];

        foreach ($rawRows as $row) {
            $phoneInfo = $this->normalizePhone($row['phone_raw']);

            if ($phoneInfo['status'] !== 'valid') {
                $unmatched[] = [
                    'row' => $row['row'],
                    'nis_raw' => $row['nis_raw'],
                    'nama_raw' => $row['nama_raw'],
                    'kelas_raw' => $row['kelas_raw'],
                    'phone_raw' => $row['phone_raw'],
                    'no_hp_ortu' => null,
                    'catatan_nomor' => $phoneInfo['note'],
                    'reason' => $phoneInfo['note'],
                    'reason_code' => $phoneInfo['status'],
                ];

                continue;
            }

            $matchResult = $this->matchStudent(
                $row['nis_raw'],
                $row['nama_raw'],
                $row['kelas_raw'],
                $byNis,
                $byNameKelas,
                $byName,
                $byKelas,
                $allIndex
            );

            $base = [
                'row' => $row['row'],
                'nis_raw' => $row['nis_raw'],
                'nama_raw' => $row['nama_raw'],
                'kelas_raw' => $row['kelas_raw'],
                'phone_raw' => $row['phone_raw'],
                'no_hp_ortu' => $phoneInfo['phone'],
                'catatan_nomor' => $phoneInfo['note'],
                'timestamp_raw' => $row['timestamp_raw'],
                'timestamp_sort' => $row['timestamp_sort'],
            ];

            if ($matchResult['bucket'] === 'matched') {
                $student = $matchResult['student'];
                $studentId = $student['id'];

                if (isset($seenBestByStudent[$studentId])) {
                    $prev = $seenBestByStudent[$studentId];
                    $prevBucket = $prev['bucket'];
                    if ($row['timestamp_sort'] >= $prev['timestamp_sort']) {
                        $prevIndex = $prev['index'];
                        $prevItem = $prevBucket === 'already_saved' ? $alreadySaved[$prevIndex] : $matched[$prevIndex];
                        $unmatched[] = array_merge($prevItem, [
                            'reason' => 'Digantikan baris yang lebih baru di file (baris ' . $row['row'] . ').',
                            'reason_code' => 'duplicate_older',
                        ]);
                        $newItem = $this->buildMatchedItem($base, $student, $matchResult['reason']);
                        if ($prevBucket === 'already_saved') {
                            unset($alreadySaved[$prevIndex]);
                        } else {
                            unset($matched[$prevIndex]);
                        }
                        if ($newItem['is_same_phone']) {
                            $idx = count($alreadySaved);
                            $alreadySaved[$idx] = array_merge($newItem, ['reason' => 'Sudah tersimpan di database (' . $matchResult['reason'] . ')']);
                            $seenBestByStudent[$studentId] = ['bucket' => 'already_saved', 'index' => $idx, 'timestamp_sort' => $row['timestamp_sort']];
                        } else {
                            $idx = count($matched);
                            $matched[$idx] = $newItem;
                            $seenBestByStudent[$studentId] = ['bucket' => 'matched', 'index' => $idx, 'timestamp_sort' => $row['timestamp_sort']];
                        }
                    } else {
                        $unmatched[] = array_merge($base, [
                            'reason' => 'Duplikat lama di file (baris lebih baru dipakai).',
                            'reason_code' => 'duplicate_older',
                        ]);
                    }

                    continue;
                }

                $builtItem = $this->buildMatchedItem($base, $student, $matchResult['reason']);
                if ($builtItem['is_same_phone']) {
                    $idx = count($alreadySaved);
                    $alreadySaved[$idx] = array_merge($builtItem, ['reason' => 'Sudah tersimpan di database (' . $matchResult['reason'] . ')']);
                    $seenBestByStudent[$studentId] = [
                        'bucket' => 'already_saved',
                        'index' => $idx,
                        'timestamp_sort' => $row['timestamp_sort'],
                    ];
                } else {
                    $idx = count($matched);
                    $matched[$idx] = $builtItem;
                    $seenBestByStudent[$studentId] = [
                        'bucket' => 'matched',
                        'index' => $idx,
                        'timestamp_sort' => $row['timestamp_sort'],
                    ];
                }
            } elseif ($matchResult['bucket'] === 'review') {
                $top = $matchResult['candidates'][0];
                $savedMatch = $this->findAlreadySavedCandidate($matchResult['candidates'], $base['no_hp_ortu']);
                if ($savedMatch !== null) {
                    $alreadySaved[] = array_merge($base, [
                        'siswa_id' => $savedMatch['id'],
                        'siswa_nis' => $savedMatch['nis'],
                        'siswa_nama' => $savedMatch['nama'],
                        'siswa_kelas' => $savedMatch['kelas'],
                        'already_has_phone' => true,
                        'existing_no_hp_ortu' => $savedMatch['no_hp_ortu'],
                        'is_same_phone' => true,
                        'reason' => 'Sudah tersimpan di database (' . $matchResult['reason'] . ')',
                    ]);

                    continue;
                }

                $isSamePhone = $top['no_hp_ortu'] !== null && $top['no_hp_ortu'] === $base['no_hp_ortu'];
                $review[] = array_merge($base, [
                    'siswa_id' => $top['id'],
                    'reason' => $matchResult['reason'],
                    'candidates' => $matchResult['candidates'],
                    'already_has_phone' => $top['no_hp_ortu'] !== null && $top['no_hp_ortu'] !== '',
                    'existing_no_hp_ortu' => $top['no_hp_ortu'],
                    'is_same_phone' => $isSamePhone,
                ]);
            } else {
                $unmatched[] = array_merge($base, [
                    'reason' => 'Siswa tidak ditemukan di database.',
                    'reason_code' => 'not_found',
                ]);
            }
        }

        $unmatched = array_values($unmatched);
        $matched = array_values($matched);
        $alreadySaved = array_values($alreadySaved);

        $coverage = Kelas::query()
            ->withCount([
                'siswa as total_siswa',
                'siswa as sudah_wa' => fn ($q) => $q->whereNotNull('no_hp_ortu')->where('no_hp_ortu', '!=', ''),
            ])
            ->orderBy('tingkat')
            ->orderBy('nama')
            ->get(['id', 'nama', 'tingkat'])
            ->map(fn (Kelas $k) => [
                'id' => $k->id,
                'nama' => $k->nama,
                'total' => (int) $k->total_siswa,
                'sudah_wa' => (int) $k->sudah_wa,
                'belum_wa' => max(0, (int) $k->total_siswa - (int) $k->sudah_wa),
            ])
            ->values();

        return [
            'ok' => true,
            'summary' => [
                'total_rows' => count($rawRows),
                'matched' => count($matched),
                'matched_new' => count(array_filter($matched, fn (array $item) => ! $item['already_has_phone'])),
                'matched_existing' => count(array_filter($matched, fn (array $item) => $item['already_has_phone'])),
                'review' => count($review),
                'already_saved' => count($alreadySaved),
                'unmatched' => count($unmatched),
                'has_nis_column' => $headerMeta['nisCol'] !== null,
                'has_kelas_column' => $headerMeta['kelasCol'] !== null,
            ],
            'matched' => $matched,
            'review' => $review,
            'already_saved' => $alreadySaved,
            'unmatched' => $unmatched,
            'student_options' => $studentOptions,
            'class_coverage' => $coverage,
        ];
    }

    /**
     * @param  array<int, array<string, mixed>>  $candidates
     * @return array<string, mixed>|null
     */
    private function findAlreadySavedCandidate(array $candidates, string $normalizedPhone): ?array
    {
        foreach ($candidates as $candidate) {
            if (
                ($candidate['score'] ?? 0) >= 72.0
                && ($candidate['no_hp_ortu'] ?? null) !== null
                && $candidate['no_hp_ortu'] === $normalizedPhone
            ) {
                return $candidate;
            }
        }

        return null;
    }

    /**
     * @param  array<string, mixed>  $base
     * @param  array<string, mixed>  $student
     * @return array<string, mixed>
     */
    private function buildMatchedItem(array $base, array $student, string $reason): array
    {
        $existing = $student['no_hp_ortu'];

        return array_merge($base, [
            'siswa_id' => $student['id'],
            'siswa_nis' => $student['nis'],
            'siswa_nama' => $student['nama'],
            'siswa_kelas' => $student['kelas'],
            'already_has_phone' => $existing !== null && $existing !== '',
            'existing_no_hp_ortu' => $existing,
            'is_same_phone' => $existing !== null && $existing === $base['no_hp_ortu'],
            'reason' => $reason,
        ]);
    }

    /**
     * @return array{headerRow: int, timestampCol: ?int, nisCol: ?int, namaCol: int, kelasCol: ?int, phoneCol: int}|null
     */
    private function detectHeaderRow(Worksheet $sheet): ?array
    {
        $maxScanRow = min(10, (int) $sheet->getHighestDataRow());
        $maxScanCol = min(20, Coordinate::columnIndexFromString($sheet->getHighestDataColumn() ?: 'A'));

        for ($r = 1; $r <= $maxScanRow; $r++) {
            $timestampCol = null;
            $nisCol = null;
            $namaCol = null;
            $kelasCol = null;
            $phoneCol = null;

            for ($c = 1; $c <= $maxScanCol; $c++) {
                $token = $this->normalizeHeaderToken((string) $sheet->getCell([$c, $r])->getValue());
                if ($token === '') {
                    continue;
                }

                if ($timestampCol === null && in_array($token, ['timestamp', 'tanggal', 'waktu', 'created_at'], true)) {
                    $timestampCol = $c;
                } elseif ($nisCol === null && in_array($token, ['nis', 'nisn', 'nomor_induk', 'no_induk', 'induk'], true)) {
                    $nisCol = $c;
                } elseif ($namaCol === null && (
                    in_array($token, ['nama', 'nama_siswa', 'nama_lengkap', 'nama_lengkap_murid', 'nama_peserta_didik', 'nama_murid'], true)
                    || (str_contains($token, 'nama') && (str_contains($token, 'siswa') || str_contains($token, 'murid') || str_contains($token, 'peserta')))
                )) {
                    $namaCol = $c;
                } elseif ($kelasCol === null && in_array($token, ['kelas', 'nama_kelas', 'rombel'], true)) {
                    $kelasCol = $c;
                } elseif ($phoneCol === null && (
                    in_array($token, ['nomor_wa_orang_tua_wali_murid', 'no_wa_orang_tua', 'no_wa_ortu', 'no_hp_ortu', 'no_hp', 'no_telp', 'no_telepon', 'telepon', 'telp', 'hp', 'wa', 'no_wa', 'nomor_wa', 'nomor_hp'], true)
                    || ((str_contains($token, 'wa') || str_contains($token, 'hp') || str_contains($token, 'telp') || str_contains($token, 'telepon')) && (str_contains($token, 'ortu') || str_contains($token, 'orang_tua') || str_contains($token, 'wali')))
                )) {
                    $phoneCol = $c;
                }
            }

            if ($namaCol !== null && $phoneCol !== null) {
                return [
                    'headerRow' => $r,
                    'timestampCol' => $timestampCol,
                    'nisCol' => $nisCol,
                    'namaCol' => $namaCol,
                    'kelasCol' => $kelasCol,
                    'phoneCol' => $phoneCol,
                ];
            }
        }

        return null;
    }

    /**
     * @param  array{headerRow: int, timestampCol: ?int, nisCol: ?int, namaCol: int, kelasCol: ?int, phoneCol: int}  $meta
     * @return array<int, array{row: int, timestamp_raw: string, timestamp_sort: int, nis_raw: string, nama_raw: string, kelas_raw: string, phone_raw: string}>
     */
    private function extractRows(Worksheet $sheet, array $meta): array
    {
        $maxRow = (int) $sheet->getHighestDataRow();
        $rows = [];

        for ($r = $meta['headerRow'] + 1; $r <= $maxRow; $r++) {
            $timestampRaw = $meta['timestampCol'] !== null
                ? $this->cellToString($sheet->getCell([$meta['timestampCol'], $r])->getValue())
                : '';
            $nisRaw = $meta['nisCol'] !== null
                ? $this->cellToString($sheet->getCell([$meta['nisCol'], $r])->getValue())
                : '';
            $namaRaw = $this->cellToString($sheet->getCell([$meta['namaCol'], $r])->getValue());
            $kelasRaw = $meta['kelasCol'] !== null
                ? $this->cellToString($sheet->getCell([$meta['kelasCol'], $r])->getValue())
                : '';
            $phoneRaw = $this->cellToString($sheet->getCell([$meta['phoneCol'], $r])->getValue());

            if ($nisRaw === '' && $namaRaw === '' && $kelasRaw === '' && $phoneRaw === '') {
                continue;
            }

            $rows[] = [
                'row' => $r,
                'timestamp_raw' => $timestampRaw,
                'timestamp_sort' => $this->parseTimestampSort($timestampRaw, $r),
                'nis_raw' => $nisRaw,
                'nama_raw' => $namaRaw,
                'kelas_raw' => $kelasRaw,
                'phone_raw' => $phoneRaw,
            ];
        }

        return $rows;
    }

    /**
     * @return array{status: string, phone: ?string, note: ?string}
     */
    public function normalizePhone(string $raw): array
    {
        $trimmed = trim($raw);
        if ($trimmed === '') {
            return ['status' => 'empty', 'phone' => null, 'note' => 'Nomor WA kosong.'];
        }

        $parts = preg_split('/\s*(?:\/|,|;|\||\n|&|\batau\b)\s*/i', $trimmed) ?: [$trimmed];
        $parts = array_values(array_filter(array_map('trim', $parts), fn (string $p) => $p !== ''));

        $validPhones = [];
        foreach ($parts as $part) {
            $normalized = $this->normalizeSinglePhone($part);
            if ($normalized !== null && ! in_array($normalized, $validPhones, true)) {
                $validPhones[] = $normalized;
            }
        }

        if ($validPhones === []) {
            return [
                'status' => 'invalid',
                'phone' => null,
                'note' => "Bukan nomor WA valid: \"{$trimmed}\".",
            ];
        }

        $note = null;
        if (count($validPhones) > 1) {
            $secondary = array_slice($validPhones, 1);
            $note = 'Ada ' . count($validPhones) . ' nomor; nomor utama dipakai, cadangan: ' . implode(', ', $secondary);
        }

        return [
            'status' => 'valid',
            'phone' => $validPhones[0],
            'note' => $note,
        ];
    }

    private function normalizeSinglePhone(string $value): ?string
    {
        $trimmed = trim($value);
        if ($trimmed === '') {
            return null;
        }

        if (preg_match('/^\d+(?:\.\d+)?E\+?\d+$/i', $trimmed) === 1) {
            $trimmed = sprintf('%.0f', (float) $trimmed);
        }

        $digits = preg_replace('/[^0-9]/', '', $trimmed) ?? '';
        if ($digits === '') {
            return null;
        }

        if (str_starts_with($digits, '62')) {
            $digits = '0' . substr($digits, 2);
        } elseif (str_starts_with($digits, '8')) {
            $digits = '0' . $digits;
        }

        if (preg_match('/^08[1-9][0-9]{7,11}$/', $digits) !== 1) {
            return null;
        }

        return $digits;
    }

    /**
     * @param  array<string, array<string, mixed>>  $byNis
     * @param  array<string, array<int, array<string, mixed>>>  $byNameKelas
     * @param  array<string, array<int, array<string, mixed>>>  $byName
     * @param  array<string, array<int, array<string, mixed>>>  $byKelas
     * @param  array<int, array<string, mixed>>  $allIndex
     * @return array<string, mixed>
     */
    private function matchStudent(
        string $nisRaw,
        string $namaRaw,
        string $kelasRaw,
        array $byNis,
        array $byNameKelas,
        array $byName,
        array $byKelas,
        array $allIndex
    ): array {
        if ($nisRaw !== '' && isset($byNis[$nisRaw])) {
            return [
                'bucket' => 'matched',
                'student' => $byNis[$nisRaw],
                'reason' => 'Cocok NIS',
            ];
        }

        $nameKey = $this->normalizeName($namaRaw);
        $kelasKey = $this->compactKelasKey($kelasRaw);

        if ($nameKey === '') {
            return ['bucket' => 'unmatched'];
        }

        if ($kelasKey !== '' && isset($byNameKelas["{$nameKey}|{$kelasKey}"])) {
            $exact = $this->preferSingleCandidate($byNameKelas["{$nameKey}|{$kelasKey}"]);
            if ($exact !== null) {
                return [
                    'bucket' => 'matched',
                    'student' => $exact,
                    'reason' => 'Cocok Nama & Kelas',
                ];
            }

            return [
                'bucket' => 'review',
                'reason' => 'Lebih dari 1 siswa dengan nama sama',
                'candidates' => $this->formatCandidates($byNameKelas["{$nameKey}|{$kelasKey}"], 100),
            ];
        }

        if (isset($byName[$nameKey])) {
            $sameName = $byName[$nameKey];
            if ($kelasKey === '' && count($sameName) === 1) {
                return [
                    'bucket' => 'matched',
                    'student' => $sameName[0],
                    'reason' => 'Cocok Nama',
                ];
            }

            return [
                'bucket' => 'review',
                'reason' => $kelasKey !== '' ? 'Nama sama di kelas lain' : 'Nama sama di beberapa kelas',
                'candidates' => $this->formatCandidates($sameName, 95),
            ];
        }

        $sameClassPool = $kelasKey !== '' ? ($byKelas[$kelasKey] ?? []) : [];
        $fuzzySameClass = $this->findFuzzyCandidates($nameKey, $sameClassPool, 72.0);
        if ($fuzzySameClass !== []) {
            $topScore = (int) round($fuzzySameClass[0]['score']);

            return [
                'bucket' => 'review',
                'reason' => "Nama mirip di kelas {$kelasRaw} ({$topScore}%)",
                'candidates' => $fuzzySameClass,
            ];
        }

        $fuzzyGlobal = $this->findFuzzyCandidates($nameKey, $allIndex, 84.0);
        if ($fuzzyGlobal !== []) {
            $topScore = (int) round($fuzzyGlobal[0]['score']);

            return [
                'bucket' => 'review',
                'reason' => "Nama mirip di kelas lain ({$topScore}%)",
                'candidates' => $fuzzyGlobal,
            ];
        }

        return ['bucket' => 'unmatched'];
    }

    /**
     * @param  array<int, array<string, mixed>>  $pool
     * @return array<int, array<string, mixed>>
     */
    private function findFuzzyCandidates(string $nameKey, array $pool, float $minScore): array
    {
        $scored = [];
        $queryNoSpace = str_replace(' ', '', $nameKey);
        $queryTokens = array_values(array_filter(explode(' ', $nameKey)));

        foreach ($pool as $entry) {
            $candKey = $entry['name_key'];
            if ($candKey === '') {
                continue;
            }

            similar_text($nameKey, $candKey, $pctSpace);
            similar_text($queryNoSpace, str_replace(' ', '', $candKey), $pctCompact);
            $score = max($pctSpace, $pctCompact);

            $candTokens = array_values(array_filter(explode(' ', $candKey)));
            if (count($candTokens) >= 2 && count($queryTokens) >= 2) {
                $common = count(array_intersect($candTokens, $queryTokens));
                $tokenRatio = ($common / min(count($candTokens), count($queryTokens))) * 100.0;
                if ($tokenRatio >= 100.0) {
                    $score = max($score, 85.0);
                }
            }

            if ($score >= $minScore) {
                $scored[] = [
                    'id' => $entry['id'],
                    'nis' => $entry['nis'],
                    'nama' => $entry['nama'],
                    'kelas' => $entry['kelas'],
                    'no_hp_ortu' => $entry['no_hp_ortu'],
                    'score' => round($score, 1),
                ];
            }
        }

        usort($scored, fn (array $a, array $b) => $b['score'] <=> $a['score']);

        return array_slice($scored, 0, 3);
    }

    /**
     * @param  array<int, array<string, mixed>>  $entries
     * @return array<string, mixed>|null
     */
    private function preferSingleCandidate(array $entries): ?array
    {
        if (count($entries) === 1) {
            return $entries[0];
        }

        $activeOnly = array_values(array_filter($entries, fn (array $e) => $e['active_ta'] && $e['aktif']));
        if (count($activeOnly) === 1) {
            return $activeOnly[0];
        }

        return null;
    }

    /**
     * @param  array<int, array<string, mixed>>  $entries
     * @return array<int, array<string, mixed>>
     */
    private function formatCandidates(array $entries, float $score): array
    {
        return array_slice(array_map(fn (array $entry) => [
            'id' => $entry['id'],
            'nis' => $entry['nis'],
            'nama' => $entry['nama'],
            'kelas' => $entry['kelas'],
            'no_hp_ortu' => $entry['no_hp_ortu'],
            'score' => $score,
        ], $entries), 0, 3);
    }

    private function cellToString(mixed $value): string
    {
        if ($value === null) {
            return '';
        }

        if (is_int($value)) {
            return (string) $value;
        }

        if (is_float($value)) {
            if (floor($value) === $value && abs($value) < 1e15) {
                return sprintf('%.0f', $value);
            }

            return trim((string) $value);
        }

        return trim((string) $value);
    }

    private function normalizeHeaderToken(string $raw): string
    {
        $clean = preg_replace('/[^a-z0-9]+/', '_', mb_strtolower(trim($raw))) ?? '';

        return trim($clean, '_');
    }

    private function normalizeName(string $raw): string
    {
        $clean = mb_strtolower(trim($raw));
        $clean = preg_replace('/[^a-z0-9\s]/', ' ', $clean) ?? '';

        return trim(preg_replace('/\s+/', ' ', $clean) ?? '');
    }

    private function compactKelasKey(string $raw): string
    {
        $normalized = mb_strtolower(trim($raw));
        $normalized = preg_replace('/^kelas[\s\-_.]+/', '', $normalized) ?? $normalized;
        $normalized = preg_replace('/^viii/', '8', $normalized) ?? $normalized;
        $normalized = preg_replace('/^vii/', '7', $normalized) ?? $normalized;
        $normalized = preg_replace('/^ix/', '9', $normalized) ?? $normalized;

        return preg_replace('/[^a-z0-9]/', '', $normalized) ?? '';
    }

    private function parseTimestampSort(string $raw, int $rowNumber): int
    {
        if ($raw === '') {
            return $rowNumber;
        }

        try {
            $cleaned = preg_replace('/\s+GMT[+\-]\d+\s*$/i', '', trim($raw)) ?? $raw;
            $dt = Carbon::parse($cleaned);

            return ((int) $dt->timestamp * 10000) + $rowNumber;
        } catch (\Throwable) {
            return $rowNumber;
        }
    }
}

