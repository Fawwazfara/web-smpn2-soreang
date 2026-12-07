<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Table('tendik_kegiatan')]
#[Fillable([
    'user_id',
    'tanggal',
    'waktu_mulai',
    'waktu_selesai',
    'judul',
    'keterangan',
    'lampiran_path',
    'lampiran_nama',
    'lampiran_mime',
])]
class TendikKegiatan extends Model
{
    use HasFactory;

    protected function casts(): array
    {
        return [
            'tanggal' => 'date',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function isImage(): bool
    {
        if (is_string($this->lampiran_mime) && str_starts_with($this->lampiran_mime, 'image/')) {
            return true;
        }

        if (! $this->lampiran_path) {
            return false;
        }

        $ext = strtolower(pathinfo($this->lampiran_path, PATHINFO_EXTENSION));

        return in_array($ext, ['jpg', 'jpeg', 'png', 'webp', 'gif'], true);
    }
}
