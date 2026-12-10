<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        DB::table('users')
            ->where('role', 'guru_piket')
            ->update([
                'role' => 'guru',
                'jenis_pegawai' => 'guru',
            ]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Tidak membalikkan role guru kembali ke guru_piket karena role tersebut sudah dihapus.
    }
};

