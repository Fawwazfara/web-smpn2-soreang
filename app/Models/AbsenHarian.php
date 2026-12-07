<?php

namespace App\Models;

use Database\Factories\AbsenHarianFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

#[Table('absen_harian')]
#[Fillable([
    'user_id',
    'tanggal',
    'waktu_masuk',
    'waktu_pulang',
    'waktu_ambil',
    'foto_path',
    'sumber',
    'ip_address',
    'user_agent',
    'status',
    'keterangan',
])]
class AbsenHarian extends Model
{
    /** @use HasFactory<AbsenHarianFactory> */
    use HasFactory;

    protected function casts(): array
    {
        return [
            'tanggal' => 'date',
            'waktu_masuk' => 'datetime',
            'waktu_pulang' => 'datetime',
            'waktu_ambil' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Determine if check-out time is earlier than official closing hour (PSW).
     */
    public function isPulangSebelumWaktunya(?string $tz = null): bool
    {
        if ($this->waktu_pulang === null) {
            return false;
        }

        $timezone = $tz ?: config('absensi.timezone', 'Asia/Jakarta');
        $tanggalStr = Carbon::parse($this->tanggal, $timezone)->toDateString();
        $jamPulang = (string) config('absensi.jam_pulang', '15:30');
        $batasPulang = Carbon::createFromFormat('Y-m-d H:i', $tanggalStr.' '.$jamPulang, $timezone)->setSecond(0);

        return Carbon::parse($this->waktu_pulang)->setTimezone($timezone)->lt($batasPulang);
    }
}
