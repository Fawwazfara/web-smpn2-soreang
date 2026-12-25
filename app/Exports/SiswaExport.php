<?php

namespace App\Exports;

use App\Models\Siswa;
use Illuminate\Support\Collection;
use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;

class SiswaExport implements FromCollection, ShouldAutoSize, WithHeadings, WithMapping
{
    public function __construct(
        protected ?string $search = null,
        protected ?int $kelasId = null,
        protected ?string $kontakStatus = null
    ) {}

    public function collection(): Collection
    {
        $query = Siswa::query()->with(['kelas:id,nama,tahun_ajaran_id', 'kelas.tahunAjaran:id,nama']);

        if ($this->search) {
            $search = $this->search;
            $query->where(function ($q) use ($search) {
                $q->where('nis', 'like', "%{$search}%")
                    ->orWhere('nama', 'like', "%{$search}%");
            });
        }

        if ($this->kelasId) {
            $query->where('kelas_id', $this->kelasId);
        }

        if ($this->kontakStatus === 'ada') {
            $query->whereNotNull('no_hp_ortu')->where('no_hp_ortu', '!=', '');
        } elseif ($this->kontakStatus === 'belum') {
            $query->where(function ($q) {
                $q->whereNull('no_hp_ortu')->orWhere('no_hp_ortu', '');
            });
        }

        return $query->orderBy('nama')->get();
    }

    /**
     * @return array<int, string>
     */
    public function headings(): array
    {
        return [
            'NIS',
            'NAMA',
            'JENIS_KELAMIN',
            'NO_HP_ORTU',
            'KELAS',
            'TAHUN_AJARAN',
            'STATUS',
        ];
    }

    /**
     * @param  Siswa  $siswa
     * @return array<int, string>
     */
    public function map($siswa): array
    {
        return [
            (string) $siswa->nis,
            (string) $siswa->nama,
            (string) ($siswa->jenis_kelamin ?? ''),
            (string) ($siswa->no_hp_ortu ?? ''),
            (string) ($siswa->kelas?->nama ?? ''),
            (string) ($siswa->kelas?->tahunAjaran?->nama ?? ''),
            $siswa->aktif ? 'Aktif' : 'Nonaktif',
        ];
    }
}

