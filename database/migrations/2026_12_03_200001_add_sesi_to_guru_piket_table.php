<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('guru_piket', function (Blueprint $table) {
            $table->string('sesi', 10)->default('pagi')->after('hari');
            $table->unique(['user_id', 'hari', 'tahun_ajaran_id', 'sesi'], 'guru_piket_user_hari_ta_sesi_unique');
            $table->dropUnique(['user_id', 'hari', 'tahun_ajaran_id']);
        });
    }

    public function down(): void
    {
        Schema::table('guru_piket', function (Blueprint $table) {
            $table->unique(['user_id', 'hari', 'tahun_ajaran_id']);
            $table->dropUnique('guru_piket_user_hari_ta_sesi_unique');
            $table->dropColumn('sesi');
        });
    }
};

