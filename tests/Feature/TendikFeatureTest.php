<?php

namespace Tests\Feature;

use App\Models\AbsenHarian;
use App\Models\TendikKegiatan;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class TendikFeatureTest extends TestCase
{
    use RefreshDatabase;

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    public function test_tendik_and_guru_roles_are_strictly_separated(): void
    {
        $guru = User::factory()->create(['role' => 'guru', 'jenis_pegawai' => 'guru']);
        $tendik = User::factory()->create(['role' => 'tendik', 'jenis_pegawai' => 'tenaga_kependidikan']);

        // Tendik diarahkan ke Dashboard Tendik dan bisa buka presensi mandiri & kegiatan
        $this->actingAs($tendik)->get('/dashboard')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Tendik/Dashboard'));

        $this->actingAs($tendik)->get(route('absen-harian.index'))->assertOk();
        $this->actingAs($tendik)->get(route('tendik.kegiatan.index'))->assertOk();
        $this->actingAs($tendik)->get(route('tendik.rekap.index'))->assertOk();

        // Tendik tidak boleh mengakses fitur mengajar milik Guru
        $this->actingAs($tendik)->get(route('guru.jadwal.index'))->assertForbidden();
        $this->actingAs($tendik)->get(route('guru.absen-sesi.index'))->assertForbidden();

        // Guru tidak boleh mengakses halaman kegiatan & rekap Tendik
        $this->actingAs($guru)->get(route('tendik.kegiatan.index'))->assertForbidden();
        $this->actingAs($guru)->get(route('tendik.rekap.index'))->assertForbidden();
        $this->actingAs($guru)->post(route('tendik.kegiatan.store'), [
            'tanggal' => '2026-12-07',
            'judul' => 'Coba Input',
            'keterangan' => 'Seharusnya ditolak',
        ])->assertForbidden();
    }

    public function test_tendik_can_upload_multiple_activities_on_the_same_day(): void
    {
        Storage::fake('public');
        Carbon::setTestNow(Carbon::create(2026, 12, 7, 9, 0, 0, 'Asia/Jakarta'));

        $tendik = User::factory()->create(['role' => 'tendik', 'jenis_pegawai' => 'tenaga_kependidikan']);

        // Kegiatan ke-1 di hari yang sama (dengan lampiran foto, format jam diketik pakai titik seperti "07.30")
        $foto = UploadedFile::fake()->create('arsip-pagi.jpg', 120, 'image/jpeg');
        $res1 = $this->actingAs($tendik)->post(route('tendik.kegiatan.store'), [
            'tanggal' => '2026-12-07',
            'waktu_mulai' => '07.30',
            'waktu_selesai' => '09.00',
            'judul' => 'Pengarsipan Surat Masuk',
            'keterangan' => 'Mencatat 12 surat dinas masuk ke buku agenda tata usaha.',
            'lampiran' => $foto,
        ]);

        $res1->assertRedirect(route('tendik.kegiatan.index', ['tanggal' => '2026-12-07']));
        $res1->assertSessionHasNoErrors();

        // Kegiatan ke-2 di hari yang sama (dengan lampiran PDF)
        $dokumen = UploadedFile::fake()->create('laporan-inventaris.pdf', 200, 'application/pdf');
        $res2 = $this->actingAs($tendik)->post(route('tendik.kegiatan.store'), [
            'tanggal' => '2026-12-07',
            'waktu_mulai' => '10:00',
            'waktu_selesai' => '12:00',
            'judul' => 'Pendataan Inventaris Ruang Lab',
            'keterangan' => 'Memeriksa kelengkapan perangkat komputer dan proyektor.',
            'lampiran' => $dokumen,
        ]);

        $res2->assertRedirect(route('tendik.kegiatan.index', ['tanggal' => '2026-12-07']));
        $res2->assertSessionHasNoErrors();

        // Kegiatan ke-3 di hari yang sama (tanpa lampiran)
        $this->actingAs($tendik)->post(route('tendik.kegiatan.store'), [
            'tanggal' => '2026-12-07',
            'judul' => 'Pelayanan Legalisir Ijazah',
            'keterangan' => 'Melayani 5 alumni untuk legalisir fotokopi ijazah.',
        ])->assertRedirect(route('tendik.kegiatan.index', ['tanggal' => '2026-12-07']));

        $this->assertSame(3, TendikKegiatan::where('user_id', $tendik->id)->whereDate('tanggal', '2026-12-07')->count());

        $first = TendikKegiatan::where('user_id', $tendik->id)->where('judul', 'Pengarsipan Surat Masuk')->firstOrFail();
        $this->assertNotNull($first->lampiran_path);
        Storage::disk('public')->assertExists($first->lampiran_path);

        // Halaman kegiatan menampilkan ketiga kegiatan pada tanggal tersebut
        $this->actingAs($tendik)
            ->get(route('tendik.kegiatan.index', ['tanggal' => '2026-12-07']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Tendik/Kegiatan/Index')
                ->has('kegiatanList', 3)
                ->where('ringkasanBulan.kegiatan_hari_dipilih', 3)
                ->where('ringkasanBulan.kegiatan_berlampiran', 2)
            );
    }

    public function test_tendik_can_update_and_delete_own_activity_only(): void
    {
        Storage::fake('public');

        $owner = User::factory()->create(['role' => 'tendik']);
        $otherTendik = User::factory()->create(['role' => 'tendik']);
        $admin = User::factory()->admin()->create();
        $kepsek = User::factory()->create(['role' => 'kepsek']);

        $file = UploadedFile::fake()->create('bukti.png', 100, 'image/png');
        $storedPath = $file->store('tendik-kegiatan/2026-12-07', 'public');

        $kegiatan = TendikKegiatan::create([
            'user_id' => $owner->id,
            'tanggal' => '2026-12-07',
            'waktu_mulai' => '08:00',
            'waktu_selesai' => '09:30',
            'judul' => 'Rekap Buku Tamu',
            'keterangan' => 'Keterangan awal',
            'lampiran_path' => $storedPath,
            'lampiran_nama' => 'bukti.png',
            'lampiran_mime' => 'image/png',
        ]);

        // Otorisasi akses lampiran: owner, admin, kepsek boleh; tendik lain ditolak
        $this->actingAs($owner)->get(route('tendik.kegiatan.lampiran', $kegiatan))->assertOk();
        $this->actingAs($admin)->get(route('tendik.kegiatan.lampiran', $kegiatan))->assertOk();
        $this->actingAs($kepsek)->get(route('tendik.kegiatan.lampiran', $kegiatan))->assertOk();
        $this->actingAs($otherTendik)->get(route('tendik.kegiatan.lampiran', $kegiatan))->assertForbidden();

        // Tendik lain tidak boleh ubah/hapus
        $this->actingAs($otherTendik)->post(route('tendik.kegiatan.update', $kegiatan), [
            'tanggal' => '2026-12-07',
            'judul' => 'Coba Ubah',
            'keterangan' => 'Tidak boleh',
        ])->assertForbidden();
        $this->actingAs($otherTendik)->delete(route('tendik.kegiatan.destroy', $kegiatan))->assertForbidden();

        // Owner berhasil update
        $this->actingAs($owner)->post(route('tendik.kegiatan.update', $kegiatan), [
            'tanggal' => '2026-12-07',
            'waktu_mulai' => '08:15',
            'waktu_selesai' => '10:00',
            'judul' => 'Rekap Buku Tamu Diperbarui',
            'keterangan' => 'Keterangan sudah diperbarui',
            'hapus_lampiran' => true,
        ])->assertRedirect(route('tendik.kegiatan.index', ['tanggal' => '2026-12-07']));

        $kegiatan->refresh();
        $this->assertSame('Rekap Buku Tamu Diperbarui', $kegiatan->judul);
        $this->assertNull($kegiatan->lampiran_path);
        Storage::disk('public')->assertMissing($storedPath);

        // Owner berhasil hapus
        $this->actingAs($owner)->delete(route('tendik.kegiatan.destroy', $kegiatan))
            ->assertRedirect(route('tendik.kegiatan.index', ['tanggal' => '2026-12-07']));

        $this->assertDatabaseMissing('tendik_kegiatan', ['id' => $kegiatan->id]);
    }

    public function test_tendik_rekap_supports_daily_weekly_monthly_and_includes_kepsek_signature_data(): void
    {
        $tz = config('absensi.timezone', 'Asia/Jakarta');
        Carbon::setTestNow(Carbon::create(2026, 12, 9, 10, 0, 0, $tz)); // Rabu, 9 Des 2026

        $kepsek = User::factory()->create([
            'nama' => 'Drs. H. Ahmad Fauzi, M.Pd.',
            'username' => '196805121994121001',
            'role' => 'kepsek',
            'aktif' => true,
        ]);
        $admin = User::factory()->admin()->create();
        $tendik = User::factory()->create([
            'nama' => 'Rina Kartika',
            'username' => '199204102019032004',
            'role' => 'tendik',
            'aktif' => true,
        ]);

        // Hari 1: Senin 2026-12-07 (pekan yang sama dengan 9 Des) - 2 kegiatan + absen
        AbsenHarian::create([
            'user_id' => $tendik->id,
            'tanggal' => '2026-12-07',
            'waktu_masuk' => Carbon::parse('2026-12-07 06:55:00', $tz),
            'waktu_ambil' => Carbon::parse('2026-12-07 06:54:55', $tz),
            'foto_path' => 'absen-harian/2026-12-07/tendik1.jpg',
            'sumber' => 'live',
            'status' => 'tepat waktu',
        ]);
        TendikKegiatan::create([
            'user_id' => $tendik->id,
            'tanggal' => '2026-12-07',
            'judul' => 'Kegiatan Senin 1',
            'keterangan' => 'Rincian Senin 1',
        ]);
        TendikKegiatan::create([
            'user_id' => $tendik->id,
            'tanggal' => '2026-12-07',
            'judul' => 'Kegiatan Senin 2',
            'keterangan' => 'Rincian Senin 2',
        ]);

        // Hari 2: Rabu 2026-12-09 (pekan yang sama) - 1 kegiatan
        TendikKegiatan::create([
            'user_id' => $tendik->id,
            'tanggal' => '2026-12-09',
            'judul' => 'Kegiatan Rabu 1',
            'keterangan' => 'Rincian Rabu 1',
        ]);

        // Hari 3: Rabu 2026-12-02 (bulan sama, pekan berbeda) - 1 kegiatan
        TendikKegiatan::create([
            'user_id' => $tendik->id,
            'tanggal' => '2026-12-02',
            'judul' => 'Kegiatan Pekan Lalu',
            'keterangan' => 'Rincian Pekan Lalu',
        ]);

        // 1. Rekap Harian (pilih tanggal 2026-12-07 -> 2 kegiatan, 1 absen, ada data TTD kepsek)
        $this->actingAs($tendik)
            ->get(route('tendik.rekap.index', ['periode' => 'harian', 'tanggal' => '2026-12-07']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Tendik/Rekap')
                ->where('ringkasan.periode', 'harian')
                ->where('ringkasan.total_kegiatan', 2)
                ->where('ringkasan.total_hari_absen', 1)
                ->where('kepsek.nama', $kepsek->nama)
                ->where('kepsek.username', $kepsek->username)
                ->has('rows', 1)
                ->has('rows.0.kegiatan', 2)
            );

        // 2. Rekap Mingguan (pekan 2026-12-07 s/d 2026-12-13 -> 3 kegiatan)
        $this->actingAs($tendik)
            ->get(route('tendik.rekap.index', ['periode' => 'mingguan', 'tanggal' => '2026-12-09']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Tendik/Rekap')
                ->where('ringkasan.periode', 'mingguan')
                ->where('ringkasan.tanggal_mulai', '2026-12-07')
                ->where('ringkasan.tanggal_selesai', '2026-12-13')
                ->where('ringkasan.total_kegiatan', 3)
            );

        // 3. Rekap Bulanan (bulan 2026-12 -> semua 4 kegiatan)
        $this->actingAs($tendik)
            ->get(route('tendik.rekap.index', ['periode' => 'bulanan', 'bulan' => '2026-12']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Tendik/Rekap')
                ->where('ringkasan.periode', 'bulanan')
                ->where('ringkasan.total_kegiatan', 4)
            );

        // 4. Admin & Kepsek dapat membuka rekap Tendik dan memfilter berdasarkan tendik_id
        foreach ([$admin, $kepsek] as $monitor) {
            $this->actingAs($monitor)
                ->get(route('tendik.rekap.index', [
                    'periode' => 'bulanan',
                    'bulan' => '2026-12',
                    'tendik_id' => $tendik->id,
                ]))
                ->assertOk()
                ->assertInertia(fn (Assert $page) => $page
                    ->component('Tendik/Rekap')
                    ->where('canMonitorAll', true)
                    ->where('selectedTendik.id', $tendik->id)
                    ->where('ringkasan.total_kegiatan', 4)
                    ->where('kepsek.nama', $kepsek->nama)
                    ->where('kepsek.username', $kepsek->username)
                );
        }
    }
}
