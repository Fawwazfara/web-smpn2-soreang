<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Table('siswa')]
#[Fillable(['nis', 'nama', 'jenis_kelamin', 'kelas_id', 'no_hp_ortu', 'foto', 'aktif'])]
class Siswa extends Model
{
    protected function casts(): array
    {
        return [
            'aktif' => 'boolean',
        ];
    }

    public function kelas(): BelongsTo
    {
        return $this->belongsTo(Kelas::class);
    }

    public function absenSiswa(): HasMany
    {
        return $this->hasMany(AbsenSiswa::class);
    }

    public function notifikasiWa(): HasMany
    {
        return $this->hasMany(NotifikasiWa::class);
    }
}
