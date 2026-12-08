<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class LandingMedia extends Model
{
    protected $table = 'landing_media';

    protected $fillable = [
        'section',
        'judul',
        'kategori',
        'deskripsi',
        'gambar_path',
        'urutan',
        'aktif',
    ];

    protected $casts = [
        'urutan' => 'integer',
        'aktif' => 'boolean',
    ];
}
