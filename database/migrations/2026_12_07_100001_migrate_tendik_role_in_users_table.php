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
            ->where('role', 'guru')
            ->where('jenis_pegawai', 'tenaga_kependidikan')
            ->update(['role' => 'tendik']);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::table('users')
            ->where('role', 'tendik')
            ->update([
                'role' => 'guru',
                'jenis_pegawai' => 'tenaga_kependidikan',
            ]);
    }
};
