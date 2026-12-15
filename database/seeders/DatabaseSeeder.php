<?php

namespace Database\Seeders;

use App\Models\JadwalSlot;
use App\Models\JadwalVersi;
use App\Models\JamPelajaran;
use App\Models\Kelas;
use App\Models\Mapel;
use App\Models\Pengumuman;
use App\Models\Sesi;
use App\Models\Siswa;
use App\Models\TahunAjaran;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $accounts = [
            [
                'username' => 'admin',
                'nama' => 'Administrator',
                'email' => 'admin@smpn2soreang.sch.id',
                'no_wa' => null,
                'role' => 'admin',
                'jenis_pegawai' => null,
            ],
            [
                'username' => 'guru',
                'nama' => 'Guru Biasa',
                'email' => 'guru@smpn2soreang.sch.id',
                'no_wa' => '6281122334455',
                'role' => 'guru',
                'jenis_pegawai' => 'guru',
            ],
            [
                'username' => 'kepsek',
                'nama' => 'Kepala Sekolah',
                'email' => 'kepsek@smpn2soreang.sch.id',
                'no_wa' => null,
                'role' => 'kepsek',
                'jenis_pegawai' => null,
            ],
        ];

        foreach ($accounts as $account) {
            User::updateOrCreate(
                ['username' => $account['username']],
                [
                    'nama' => $account['nama'],
                    'email' => $account['email'],
                    'no_wa' => $account['no_wa'],
                    'role' => $account['role'],
                    'jenis_pegawai' => $account['jenis_pegawai'],
                    'password' => 'password',
                    'wajib_ganti_password' => false,
                    'aktif' => true,
                ],
            );
        }

        $adminUser = User::where('username', 'admin')->first();
        $guruUser = User::where('username', 'guru')->first();

        $tahunAjaran = TahunAjaran::updateOrCreate(
            ['nama' => '2025/2026', 'semester' => 'Ganjil'],
            [
                'tanggal_mulai' => '2025-07-14',
                'tanggal_selesai' => '2026-12-31',
                'aktif' => true,
            ],
        );

        $this->call(JamPelajaranSeeder::class);

        $kelasConfigs = [
            ['nama' => 'VII-A', 'tingkat' => 7, 'sesi' => 'pagi', 'wali_kelas_id' => $guruUser?->id],
            ['nama' => 'VII-B', 'tingkat' => 7, 'sesi' => 'pagi', 'wali_kelas_id' => null],
            ['nama' => 'VII-C', 'tingkat' => 7, 'sesi' => 'pagi', 'wali_kelas_id' => null],
            ['nama' => 'VIII-A', 'tingkat' => 8, 'sesi' => 'pagi', 'wali_kelas_id' => null],
            ['nama' => 'VIII-B', 'tingkat' => 8, 'sesi' => 'pagi', 'wali_kelas_id' => null],
            ['nama' => 'VIII-C', 'tingkat' => 8, 'sesi' => 'pagi', 'wali_kelas_id' => null],
            ['nama' => 'IX-A', 'tingkat' => 9, 'sesi' => 'siang', 'wali_kelas_id' => null],
            ['nama' => 'IX-B', 'tingkat' => 9, 'sesi' => 'siang', 'wali_kelas_id' => null],
            ['nama' => 'IX-C', 'tingkat' => 9, 'sesi' => 'siang', 'wali_kelas_id' => null],
        ];

        $kelasModels = [];
        foreach ($kelasConfigs as $kc) {
            $kelasModels[$kc['nama']] = Kelas::updateOrCreate(
                ['nama' => $kc['nama'], 'tahun_ajaran_id' => $tahunAjaran->id],
                [
                    'tingkat' => $kc['tingkat'],
                    'sesi' => $kc['sesi'],
                    'wali_kelas_id' => $kc['wali_kelas_id'],
                ],
            );
        }

        $namaDepanL = [
            'Aditya', 'Bagas', 'Daffa', 'Fajar', 'Galang', 'Hafiz',
            'Ilham', 'Kevin', 'Naufal', 'Rafi', 'Rizky', 'Zaki',
        ];
        $namaDepanP = [
            'Aisyah', 'Aulia', 'Citra', 'Dewi', 'Fitri', 'Intan',
            'Kayla', 'Nadia', 'Putri', 'Rania', 'Salsa', 'Zahra',
        ];
        $namaBelakang = [
            'Pratama', 'Nugraha', 'Ramadhan', 'Saputra', 'Permana', 'Wijaya',
            'Lestari', 'Safitri', 'Rahmawati', 'Puspita', 'Maulana', 'Hidayat',
            'Kurniawan', 'Setiawan', 'Fauzan', 'Salsabila', 'Ananda', 'Cahya',
        ];

        $kelasIndex = 0;
        foreach ($kelasModels as $kelas) {
            $kelasIndex++;
            if (in_array($kelas->nama, ['VII-A', 'VII-B'], true)) {
                continue;
            }
            for ($no = 1; $no <= 12; $no++) {
                $isLaki = $no % 2 === 1;
                $firstList = $isLaki ? $namaDepanL : $namaDepanP;
                $first = $firstList[($kelasIndex + $no) % count($firstList)];
                $last = $namaBelakang[($kelasIndex * 3 + $no) % count($namaBelakang)];
                $nis = sprintf('2526%02d%02d%02d', $kelas->tingkat, $kelasIndex, $no);
                $phone = sprintf('62812%02d%02d%04d', $kelasIndex, $no, 1000 + ($kelasIndex * 37 + $no * 13) % 8999);

                Siswa::updateOrCreate(
                    ['nis' => $nis],
                    [
                        'nama' => "{$first} {$last}",
                        'jenis_kelamin' => $isLaki ? 'L' : 'P',
                        'kelas_id' => $kelas->id,
                        'no_hp_ortu' => $phone,
                        'aktif' => true,
                    ],
                );
            }
        }

        $mapelData = [
            ['kode' => 'PAI', 'nama' => 'Pendidikan Agama Islam', 'kelompok_kurikulum' => 'Umum'],
            ['kode' => 'PKN', 'nama' => 'Pendidikan Pancasila', 'kelompok_kurikulum' => 'Umum'],
            ['kode' => 'BIN', 'nama' => 'Bahasa Indonesia', 'kelompok_kurikulum' => 'Umum'],
            ['kode' => 'MAT', 'nama' => 'Matematika', 'kelompok_kurikulum' => 'Umum'],
            ['kode' => 'IPA', 'nama' => 'Ilmu Pengetahuan Alam', 'kelompok_kurikulum' => 'Umum'],
            ['kode' => 'IPS', 'nama' => 'Ilmu Pengetahuan Sosial', 'kelompok_kurikulum' => 'Umum'],
            ['kode' => 'BIG', 'nama' => 'Bahasa Inggris', 'kelompok_kurikulum' => 'Umum'],
            ['kode' => 'PJOK', 'nama' => 'PJOK', 'kelompok_kurikulum' => 'Umum'],
            ['kode' => 'INF', 'nama' => 'Informatika', 'kelompok_kurikulum' => 'Umum'],
            ['kode' => 'SBD', 'nama' => 'Seni Budaya', 'kelompok_kurikulum' => 'Umum'],
            ['kode' => 'SUN', 'nama' => 'Bahasa Sunda', 'kelompok_kurikulum' => 'Mulok'],
        ];

        $mapelModels = [];
        foreach ($mapelData as $md) {
            $mapelModels[$md['kode']] = Mapel::updateOrCreate(
                ['kode' => $md['kode']],
                [
                    'nama' => $md['nama'],
                    'kelompok_kurikulum' => $md['kelompok_kurikulum'],
                ],
            );
        }

        $jadwalVersi = JadwalVersi::updateOrCreate(
            ['nama' => 'Jadwal Reguler Semester Ganjil'],
            [
                'berlaku_mulai' => '2025-07-01',
                'berlaku_sampai' => '2026-12-31',
                'status' => 'aktif',
            ],
        );

        $mapelCycle = ['MAT', 'BIN', 'IPA', 'IPS', 'BIG', 'PKN', 'PAI', 'INF', 'PJOK', 'SBD', 'SUN'];
        $guruClassByDayAndBlock = [
            1 => ['pagi' => [0 => ['kelas' => 'VII-A', 'mapel' => 'MAT'], 1 => ['kelas' => 'VIII-A', 'mapel' => 'IPA']], 'siang' => [0 => ['kelas' => 'IX-A', 'mapel' => 'MAT']]],
            2 => ['pagi' => [0 => ['kelas' => 'VII-B', 'mapel' => 'MAT'], 1 => ['kelas' => 'VII-A', 'mapel' => 'IPA']], 'siang' => [0 => ['kelas' => 'IX-B', 'mapel' => 'MAT']]],
            3 => ['pagi' => [0 => ['kelas' => 'VII-A', 'mapel' => 'MAT'], 1 => ['kelas' => 'VIII-B', 'mapel' => 'IPA']], 'siang' => [0 => ['kelas' => 'IX-A', 'mapel' => 'IPA']]],
            4 => ['pagi' => [0 => ['kelas' => 'VIII-A', 'mapel' => 'MAT'], 1 => ['kelas' => 'VII-C', 'mapel' => 'IPA']], 'siang' => [0 => ['kelas' => 'IX-C', 'mapel' => 'MAT']]],
            5 => ['pagi' => [0 => ['kelas' => 'VII-A', 'mapel' => 'MAT'], 1 => ['kelas' => 'VIII-C', 'mapel' => 'IPA']], 'siang' => []],
        ];

        $classCursor = 0;
        foreach ($kelasModels as $kelas) {
            $classCursor++;
            $sesiKelas = $kelas->sesi ?? 'pagi';

            for ($hari = 1; $hari <= 5; $hari++) {
                $kbmJams = JamPelajaran::query()
                    ->where('sesi', $sesiKelas)
                    ->where('hari', $hari)
                    ->where('jenis_kegiatan', 'kbm')
                    ->orderBy('jam_ke')
                    ->get();

                $chunks = $kbmJams->chunk(2)->values();

                foreach ($chunks as $blockIdx => $pair) {
                    $assigned = $guruClassByDayAndBlock[$hari][$sesiKelas][$blockIdx] ?? null;
                    $isGuruSlot = $guruUser && $assigned && $assigned['kelas'] === $kelas->nama;
                    $kodeMapel = $isGuruSlot
                        ? $assigned['mapel']
                        : $mapelCycle[($classCursor + $hari + $blockIdx) % count($mapelCycle)];
                    $mapelId = $mapelModels[$kodeMapel]->id;

                    foreach ($pair as $jam) {
                        JadwalSlot::updateOrCreate(
                            [
                                'versi_id' => $jadwalVersi->id,
                                'hari' => $hari,
                                'kelas_id' => $kelas->id,
                                'jam_pelajaran_id' => $jam->id,
                            ],
                            [
                                'mapel_id' => $mapelId,
                                'guru_id' => $isGuruSlot ? $guruUser->id : null,
                                'durasi' => 1,
                            ],
                        );
                    }
                }
            }
        }

        if ($guruUser) {
            $tz = config('absensi.timezone', 'Asia/Jakarta');
            $now = Carbon::now($tz);
            $todayDate = $now->toDateString();
            $todayIso = (int) $now->dayOfWeekIso;

            if ($todayIso >= 1 && $todayIso <= 5) {
                $todaySlots = JadwalSlot::query()
                    ->where('versi_id', $jadwalVersi->id)
                    ->where('hari', $todayIso)
                    ->where('guru_id', $guruUser->id)
                    ->get();

                foreach ($todaySlots as $slot) {
                    Sesi::firstOrCreate(
                        [
                            'tanggal' => $todayDate,
                            'kelas_id' => $slot->kelas_id,
                            'jam_pelajaran_id' => $slot->jam_pelajaran_id,
                        ],
                        [
                            'mapel_id' => $slot->mapel_id,
                            'guru_id' => $guruUser->id,
                            'slot_id' => $slot->id,
                            'status' => 'terjadwal',
                        ],
                    );
                }
            }
        }

        $articles = [
            [
                'judul' => 'Siswa SMPN 2 Soreang Raih Medali Emas Olimpiade Sains Nasional (OSN) Tingkat Jawa Barat 2025',
                'slug' => 'siswa-smpn2-soreang-raih-medali-emas-osn-jabar-2025',
                'kategori' => 'Prestasi Siswa',
                'ringkasan' => 'Prestasi membanggakan kembali dipersembahkan oleh siswa SMPN 2 Soreang pada ajang OSN Bidang IPA Terpadu dan Matematika tingkat Jawa Barat.',
                'isi' => "Prestasi membanggakan kembali dipersembahkan oleh siswa SMPN 2 Soreang yang berhasil menyabet gelar Juara 1 OSN Bidang IPA Terpadu dan Matematika tingkat Jawa Barat.\n\nKeberhasilan ini merupakan buah dari kerja keras, bimbingan intensif dewan guru, serta dukungan seluruh civitas akademika SMP Negeri 2 Soreang.",
                'tanggal' => '2025-11-18',
                'status' => 'terbit',
                'gambar_path' => 'https://images.unsplash.com/photo-1577896851231-70ef18881754?auto=format&fit=crop&w=1200&q=80',
                'dibuat_oleh' => $adminUser?->id,
            ],
            [
                'judul' => 'Peluncuran Sistem Presensi Digital Live Camera & Monitoring Wali Kelas SMPN 2 Soreang',
                'slug' => 'peluncuran-sistem-presensi-digital-live-camera-smpn2-soreang',
                'kategori' => 'Inovasi Sekolah',
                'ringkasan' => 'Mengoptimalkan akuntabilitas kehadiran guru dan siswa dengan presensi kamera live, penugasan piket terpadu, dan monitoring wali kelas.',
                'isi' => "Dalam rangka mewujudkan tata kelola sekolah yang modern dan transparan, SMP Negeri 2 Soreang resmi mengoperasikan Sistem Presensi Digital Terpadu SiSADA.\n\nSistem ini memudahkan pencatatan kehadiran guru harian berbasis kamera live serta presensi siswa per mata pelajaran.",
                'tanggal' => '2025-11-14',
                'status' => 'terbit',
                'gambar_path' => 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=800&q=80',
                'dibuat_oleh' => $adminUser?->id,
            ],
            [
                'judul' => 'Jadwal Pelaksanaan Penilaian Akhir Semester (PAS) T.A. 2025/2026',
                'slug' => 'jadwal-pelaksanaan-penilaian-akhir-semester-pas-2025',
                'kategori' => 'Agenda Akademik',
                'ringkasan' => 'Pemberitahuan kepada seluruh siswa kelas VII, VIII, dan IX mengenai persiapan pelaksanaan evaluasi semester.',
                'isi' => "Penilaian Akhir Semester Tahun Ajaran 2025/2026 akan dilaksanakan sesuai jadwal resmi kurikulum sekolah.\n\nSeluruh siswa diharapkan hadir tepat waktu dan mengikuti tata tertib ujian.",
                'tanggal' => '2025-11-10',
                'status' => 'terbit',
                'gambar_path' => 'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=800&q=80',
                'dibuat_oleh' => $adminUser?->id,
            ],
        ];

        foreach ($articles as $article) {
            Pengumuman::updateOrCreate(
                ['slug' => $article['slug']],
                $article,
            );
        }
    }
}
