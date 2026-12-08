<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('landing_media', function (Blueprint $table) {
            $table->id();
            $table->string('section', 32)->default('galeri'); // 'hero' | 'galeri'
            $table->string('judul');
            $table->string('kategori', 64)->nullable();
            $table->text('deskripsi')->nullable();
            $table->string('gambar_path');
            $table->integer('urutan')->default(0);
            $table->boolean('aktif')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('landing_media');
    }
};
