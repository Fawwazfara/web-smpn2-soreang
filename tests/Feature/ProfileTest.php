<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ProfileTest extends TestCase
{
    use RefreshDatabase;

    public function test_profile_page_is_displayed(): void
    {
        $user = User::factory()->create();

        $response = $this
            ->actingAs($user)
            ->get('/profile');

        $response->assertOk();
    }

    public function test_profile_information_can_be_updated(): void
    {
        $user = User::factory()->create();

        $response = $this
            ->actingAs($user)
            ->patch('/profile', [
                'nama' => 'Test User',
                'email' => 'test@example.com',
            ]);

        $response
            ->assertSessionHasNoErrors()
            ->assertRedirect('/profile');

        $user->refresh();

        $this->assertSame('Test User', $user->nama);
        $this->assertSame('test@example.com', $user->email);
        $this->assertNull($user->email_verified_at);
    }

    public function test_email_verification_status_is_unchanged_when_the_email_address_is_unchanged(): void
    {
        $user = User::factory()->create();

        $response = $this
            ->actingAs($user)
            ->patch('/profile', [
                'nama' => 'Test User',
                'email' => $user->email,
            ]);

        $response
            ->assertSessionHasNoErrors()
            ->assertRedirect('/profile');

        $this->assertNotNull($user->refresh()->email_verified_at);
    }

    public function test_user_can_delete_their_account(): void
    {
        $user = User::factory()->create();

        $response = $this
            ->actingAs($user)
            ->delete('/profile', [
                'password' => 'password',
            ]);

        $response
            ->assertSessionHasNoErrors()
            ->assertRedirect('/');

        $this->assertGuest();
        $this->assertNull($user->fresh());
    }

    public function test_correct_password_must_be_provided_to_delete_account(): void
    {
        $user = User::factory()->create();

        $response = $this
            ->actingAs($user)
            ->from('/profile')
            ->delete('/profile', [
                'password' => 'wrong-password',
            ]);

        $response
            ->assertSessionHasErrors('password')
            ->assertRedirect('/profile');

        $this->assertNotNull($user->fresh());
    }

    public function test_user_can_upload_view_and_delete_profile_photo_with_optional_email(): void
    {
        Storage::fake('public');

        $user = User::factory()->create([
            'role' => 'guru',
            'aktif' => true,
        ]);

        // 404 when no photo exists
        $this->actingAs($user)
            ->get(route('profile.photo.show', $user->id))
            ->assertNotFound();

        $tinyPng = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==');
        $file = UploadedFile::fake()->createWithContent('avatar.png', $tinyPng);

        $response = $this->actingAs($user)->patch(route('profile.update'), [
            'nama' => 'Guru Hebat',
            'username' => '198801012015011009',
            'email' => '',
            'foto_profil' => $file,
        ]);

        $response->assertSessionHasNoErrors()->assertRedirect('/profile');

        $user->refresh();
        $this->assertSame('Guru Hebat', $user->nama);
        $this->assertSame('198801012015011009', $user->username);
        $this->assertNull($user->email);
        $this->assertNotNull($user->foto_profil);
        Storage::disk('public')->assertExists($user->foto_profil);

        // Shared Inertia prop contains foto_profil_url and username
        $this->actingAs($user)->get('/profile')->assertInertia(fn (Assert $page) => $page
            ->where('auth.user.username', '198801012015011009')
            ->where('auth.user.foto_profil', $user->foto_profil)
            ->where('auth.user.foto_profil_url', fn ($url) => str_contains($url, "/profile/photo/{$user->id}"))
        );

        // Serve profile photo directly without symlink
        $this->actingAs($user)
            ->get(route('profile.photo.show', $user->id))
            ->assertOk();

        // Delete profile photo
        $oldPath = $user->foto_profil;
        $this->actingAs($user)
            ->delete(route('profile.photo.destroy'))
            ->assertRedirect('/profile');

        $user->refresh();
        $this->assertNull($user->foto_profil);
        Storage::disk('public')->assertMissing($oldPath);
    }
}
