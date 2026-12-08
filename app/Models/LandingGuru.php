<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class LandingGuru extends Model
{
    protected $table = 'landing_guru';

    protected $fillable = [
        'nama',
        'jabatan_mapel',
        'foto_path',
        'urutan',
        'aktif',
    ];

    protected $casts = [
        'urutan' => 'integer',
        'aktif' => 'boolean',
    ];
}
