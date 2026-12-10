<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class UserManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_view_user_management_page(): void
    {
        $admin = User::factory()->admin()->create();
        User::factory()->create(['role' => 'guru']);

        $response = $this->actingAs($admin)->get('/users');

        $response->assertOk();
    }

    public function test_non_admin_can_not_access_user_management(): void
    {
        $guru = User::factory()->create(['role' => 'guru']);

        $this->actingAs($guru)->get('/users')->assertForbidden();
    }

    public function test_kepsek_can_not_access_user_management(): void
    {
        $kepsek = User::factory()->create(['role' => 'kepsek']);

        $this->actingAs($kepsek)->get('/users')->assertForbidden();
    }

    public function test_admin_can_create_guru(): void
    {
        $admin = User::factory()->admin()->create();

        $response = $this->actingAs($admin)->post('/users', [
            'username' => '198001012005011001',
            'nama' => 'Budi Santoso',
            'email' => 'budi@example.com',
            'no_wa' => '6281122334455',
            'role' => 'guru',
            'jenis_pegawai' => 'guru',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ]);

        $response->assertRedirect(route('users.index'));

        $this->assertDatabaseHas('users', [
            'username' => '198001012005011001',
            'no_wa' => '6281122334455',
            'role' => 'guru',
            'jenis_pegawai' => 'guru',
            'wajib_ganti_password' => true,
        ]);
    }

    public function test_admin_can_create_tendik_as_separate_role(): void
    {
        $admin = User::factory()->admin()->create();

        $response = $this->actingAs($admin)->post('/users', [
            'username' => '198901012015011005',
            'nama' => 'Siti Aminah',
            'email' => 'tendik@example.com',
            'role' => 'tendik',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ]);

        $response->assertRedirect(route('users.index'));

        $this->assertDatabaseHas('users', [
            'username' => '198901012015011005',
            'role' => 'tendik',
            'jenis_pegawai' => 'tenaga_kependidikan',
            'wajib_ganti_password' => true,
        ]);
    }

    public function test_create_guru_piket_role_is_rejected(): void
    {
        $admin = User::factory()->admin()->create();

        $response = $this->actingAs($admin)->post('/users', [
            'username' => 'piket01',
            'nama' => 'Drs. Jajang Sukmana',
            'role' => 'guru_piket',
            'no_wa' => '6281234567890',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ]);

        $response->assertSessionHasErrors('role');
        $this->assertDatabaseMissing('users', ['username' => 'piket01']);
    }

    public function test_create_guru_requires_no_wa(): void
    {
        $admin = User::factory()->admin()->create();

        $response = $this->actingAs($admin)->post('/users', [
            'username' => 'guru_tanpa_wa',
            'nama' => 'Guru Tanpa WA',
            'role' => 'guru',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ]);

        $response->assertSessionHasErrors('no_wa');
        $this->assertDatabaseMissing('users', ['username' => 'guru_tanpa_wa']);
    }

    public function test_update_guru_requires_no_wa(): void
    {
        $admin = User::factory()->admin()->create();
        $guru = User::factory()->create(['role' => 'guru', 'jenis_pegawai' => 'guru', 'no_wa' => '628123456789']);

        $response = $this->actingAs($admin)->patch("/users/{$guru->id}", [
            'username' => $guru->username,
            'nama' => $guru->nama,
            'role' => 'guru',
            'no_wa' => '',
            'aktif' => true,
        ]);

        $response->assertSessionHasErrors('no_wa');
    }

    public function test_admin_can_create_kepsek_without_jenis_pegawai(): void
    {
        $admin = User::factory()->admin()->create();

        $this->actingAs($admin)->post('/users', [
            'username' => 'kepsek01',
            'nama' => 'Kepala Sekolah',
            'role' => 'kepsek',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ])->assertRedirect(route('users.index'));

        $this->assertDatabaseHas('users', [
            'username' => 'kepsek01',
            'role' => 'kepsek',
            'jenis_pegawai' => null,
        ]);
    }

    public function test_admin_can_save_no_wa_for_guru(): void
    {
        $admin = User::factory()->admin()->create();

        $this->actingAs($admin)->post('/users', [
            'username' => 'guru_wa_01',
            'nama' => 'Fawwaz Pengajar',
            'role' => 'guru',
            'no_wa' => '628111222333',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ])->assertRedirect(route('users.index'));

        $this->assertDatabaseHas('users', [
            'username' => 'guru_wa_01',
            'role' => 'guru',
            'jenis_pegawai' => 'guru',
            'no_wa' => '628111222333',
        ]);
    }

    public function test_admin_can_not_create_admin(): void
    {
        $admin = User::factory()->admin()->create();

        $response = $this->actingAs($admin)->post('/users', [
            'username' => 'admin02',
            'nama' => 'Admin Baru',
            'role' => 'admin',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ]);

        $response->assertSessionHasErrors('role');
        $this->assertDatabaseMissing('users', ['username' => 'admin02']);
    }

    public function test_create_requires_unique_username(): void
    {
        $admin = User::factory()->admin()->create();
        User::factory()->create(['username' => 'duplikat']);

        $response = $this->actingAs($admin)->post('/users', [
            'username' => 'duplikat',
            'nama' => 'Budi',
            'no_wa' => '628111222333',
            'role' => 'guru',
            'jenis_pegawai' => 'guru',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ]);

        $response->assertSessionHasErrors('username');
    }

    public function test_admin_can_update_user(): void
    {
        $admin = User::factory()->admin()->create();
        $guru = User::factory()->create(['role' => 'guru', 'no_wa' => '628111222333']);

        $this->actingAs($admin)->patch("/users/{$guru->id}", [
            'username' => $guru->username,
            'nama' => 'Nama Diubah',
            'role' => 'tendik',
            'no_wa' => '',
            'aktif' => false,
        ])->assertRedirect(route('users.index'));

        $guru->refresh();

        $this->assertSame('Nama Diubah', $guru->nama);
        $this->assertSame('tendik', $guru->role);
        $this->assertNull($guru->no_wa);
        $this->assertSame('tenaga_kependidikan', $guru->jenis_pegawai);
        $this->assertFalse($guru->aktif);
    }

    public function test_admin_can_delete_user(): void
    {
        $admin = User::factory()->admin()->create();
        $guru = User::factory()->create(['role' => 'guru']);

        $this->actingAs($admin)
            ->delete("/users/{$guru->id}")
            ->assertRedirect(route('users.index'));

        $this->assertDatabaseHas('users', [
            'id' => $guru->id,
            'aktif' => false,
        ]);
    }

    public function test_admin_can_not_manage_another_admin(): void
    {
        $admin = User::factory()->admin()->create();
        $other = User::factory()->admin()->create();

        $this->actingAs($admin)
            ->delete("/users/{$other->id}")
            ->assertForbidden();
    }
}
