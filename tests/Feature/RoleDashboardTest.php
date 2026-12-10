<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Route;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class RoleDashboardTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_is_directed_to_admin_dashboard(): void
    {
        $admin = User::factory()->admin()->create();

        $response = $this->actingAs($admin)->get('/dashboard');

        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Admin/Dashboard')
        );
    }

    public function test_guru_is_directed_to_guru_dashboard(): void
    {
        $guru = User::factory()->create([
            'role' => 'guru',
            'jenis_pegawai' => 'guru',
        ]);

        $response = $this->actingAs($guru)->get('/dashboard');

        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Guru/Dashboard')
        );
    }

    public function test_tendik_is_directed_to_tendik_dashboard(): void
    {
        $tendik = User::factory()->create([
            'role' => 'tendik',
            'jenis_pegawai' => 'tenaga_kependidikan',
        ]);

        $response = $this->actingAs($tendik)->get('/dashboard');

        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Tendik/Dashboard')
        );
    }

    public function test_guru_with_piket_duty_can_open_piket_dashboard(): void
    {
        $ta = \App\Models\TahunAjaran::create([
            'nama' => '2026/2027',
            'semester' => 'Ganjil',
            'tanggal_mulai' => '2026-07-01',
            'tanggal_selesai' => '2026-12-31',
            'aktif' => true,
        ]);

        $guruPiket = User::factory()->create([
            'role' => 'guru',
            'jenis_pegawai' => 'guru',
            'no_wa' => '6281234567890',
        ]);

        \App\Models\GuruPiket::create([
            'tahun_ajaran_id' => $ta->id,
            'hari' => 1,
            'user_id' => $guruPiket->id,
        ]);

        $response = $this->actingAs($guruPiket)->get(route('piket.dashboard'));

        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Piket/Dashboard')
        );
    }

    public function test_kepsek_is_directed_to_kepsek_dashboard(): void
    {
        $kepsek = User::factory()->create([
            'role' => 'kepsek',
        ]);

        $response = $this->actingAs($kepsek)->get('/dashboard');

        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Kepsek/Dashboard')
        );
    }

    public function test_inactive_user_cannot_login(): void
    {
        $inactive = User::factory()->create([
            'username' => 'inactiveuser',
            'password' => 'password123',
            'aktif' => false,
        ]);

        $response = $this->post('/login', [
            'username' => 'inactiveuser',
            'password' => 'password123',
        ]);

        $this->assertGuest();
        $response->assertSessionHasErrors('username');
    }

    public function test_inactive_authenticated_user_is_redirected_to_login(): void
    {
        $inactive = User::factory()->create([
            'aktif' => false,
        ]);

        $response = $this->actingAs($inactive)->get('/dashboard');

        $this->assertGuest();
        $response->assertRedirect(route('login'));
    }

    public function test_login_redirects_each_role_to_their_matching_dashboard(): void
    {
        $roleMatrix = [
            ['role' => 'admin', 'component' => 'Admin/Dashboard', 'extra' => []],
            ['role' => 'guru', 'component' => 'Guru/Dashboard', 'extra' => ['jenis_pegawai' => 'guru', 'no_wa' => '6281234567890']],
            ['role' => 'tendik', 'component' => 'Tendik/Dashboard', 'extra' => ['jenis_pegawai' => 'tenaga_kependidikan']],
            ['role' => 'kepsek', 'component' => 'Kepsek/Dashboard', 'extra' => []],
        ];

        foreach ($roleMatrix as $item) {
            $user = User::factory()->create(array_merge([
                'username' => 'user_'.$item['role'],
                'password' => 'password123',
                'role' => $item['role'],
            ], $item['extra']));

            $loginResponse = $this->post('/login', [
                'username' => $user->username,
                'password' => 'password123',
            ]);

            $loginResponse->assertRedirect(route('dashboard', absolute: false));

            $dashboardResponse = $this->get('/dashboard');
            $dashboardResponse->assertOk();
            $dashboardResponse->assertInertia(fn (Assert $page) => $page
                ->component($item['component'])
            );

            $this->post('/logout');
        }
    }

    public function test_role_middleware_allows_matching_roles_and_blocks_others(): void
    {
        Route::middleware(['web', 'auth', 'role:guru,tendik'])
            ->get('/_test-role-middleware', fn () => response('ok'));

        $guru = User::factory()->create(['role' => 'guru', 'jenis_pegawai' => 'guru']);
        $tendik = User::factory()->create(['role' => 'tendik', 'jenis_pegawai' => 'tenaga_kependidikan']);
        $kepsek = User::factory()->create(['role' => 'kepsek']);
        $admin = User::factory()->admin()->create();

        $this->actingAs($guru)->get('/_test-role-middleware')->assertOk();
        $this->actingAs($tendik)->get('/_test-role-middleware')->assertOk();
        $this->actingAs($kepsek)->get('/_test-role-middleware')->assertForbidden();
        $this->actingAs($admin)->get('/_test-role-middleware')->assertForbidden();
    }
}
