<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class PasswordResetTest extends TestCase
{
    use RefreshDatabase;

    public function test_reset_password_link_screen_can_be_rendered(): void
    {
        $response = $this->get('/forgot-password');

        $response->assertStatus(200);
    }

    public function test_reset_password_link_can_be_requested(): void
    {
        Notification::fake();

        $user = User::factory()->create();

        $this->post('/forgot-password', ['email' => $user->email]);

        Notification::assertSentTo($user, ResetPassword::class);
    }

    public function test_reset_password_screen_can_be_rendered(): void
    {
        Notification::fake();

        $user = User::factory()->create();

        $this->post('/forgot-password', ['email' => $user->email]);

        Notification::assertSentTo($user, ResetPassword::class, function ($notification) {
            $response = $this->get('/reset-password/'.$notification->token);

            $response->assertStatus(200);

            return true;
        });
    }

    public function test_password_can_be_reset_with_valid_token(): void
    {
        Notification::fake();

        $user = User::factory()->create([
            'wajib_ganti_password' => true,
        ]);

        $this->post('/forgot-password', ['email' => $user->email]);

        Notification::assertSentTo($user, ResetPassword::class, function ($notification) use ($user) {
            $response = $this->post('/reset-password', [
                'token' => $notification->token,
                'email' => $user->email,
                'password' => 'ResetPass123',
                'password_confirmation' => 'ResetPass123',
            ]);

            $response
                ->assertSessionHasNoErrors()
                ->assertRedirect(route('login'));

            $this->assertFalse((bool) $user->refresh()->wajib_ganti_password);

            return true;
        });
    }

    public function test_mail_transport_failure_returns_validation_error_instead_of_server_error(): void
    {
        $user = User::factory()->create(['aktif' => true]);

        config([
            'mail.default' => 'smtp',
            'mail.mailers.smtp.host' => '127.0.0.1',
            'mail.mailers.smtp.port' => 1,
            'mail.mailers.smtp.timeout' => 1,
        ]);

        $response = $this->from('/forgot-password')->post('/forgot-password', [
            'email' => $user->email,
        ]);

        $response->assertRedirect('/forgot-password');
        $response->assertSessionHasErrors('email');
    }

    public function test_inactive_user_cannot_request_password_reset_link(): void
    {
        Notification::fake();

        $inactiveUser = User::factory()->create(['aktif' => false]);

        $response = $this->from('/forgot-password')->post('/forgot-password', [
            'email' => $inactiveUser->email,
        ]);

        $response->assertRedirect('/forgot-password');
        $response->assertSessionHasErrors('email');
        Notification::assertNothingSent();
    }

    public function test_reset_password_link_matches_email_case_insensitively(): void
    {
        Notification::fake();

        $user = User::factory()->create([
            'email' => 'GuruPiket.Mixed@smpn2soreang.sch.id',
            'aktif' => true,
        ]);

        $response = $this->from('/forgot-password')->post('/forgot-password', [
            'email' => '  gurupiket.mixed@smpn2soreang.sch.id  ',
        ]);

        $response->assertRedirect('/forgot-password');
        $response->assertSessionHasNoErrors();
        $response->assertSessionHas('status');
        Notification::assertSentTo($user, ResetPassword::class);
    }
}
