<?php

namespace App\Providers;

use App\Events\AbsenSiswaRecorded;
use App\Listeners\SendWhatsAppNotificationListener;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Vite;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Vite::prefetch(concurrency: 3);

        Password::defaults(function () {
            return Password::min(8)
                ->mixedCase()
                ->numbers();
        });

        ResetPassword::toMailUsing(function (object $notifiable, string $token): MailMessage {
            $resetUrl = url(route('password.reset', [
                'token' => $token,
                'email' => $notifiable->getEmailForPasswordReset(),
            ], false));

            $expireMinutes = (int) config('auth.passwords.'.config('auth.defaults.passwords').'.expire', 60);

            return (new MailMessage)
                ->subject('Reset Kata Sandi - SiSADA SMPN 2 Soreang')
                ->greeting('Halo, '.($notifiable->nama ?? 'Pengguna').'!')
                ->line('Anda menerima email ini karena kami menerima permintaan pengaturan ulang kata sandi untuk akun SiSADA SMPN 2 Soreang Anda.')
                ->action('Atur Ulang Kata Sandi', $resetUrl)
                ->line("Tautan reset kata sandi ini berlaku selama {$expireMinutes} menit.")
                ->line('Jika Anda tidak merasa mengajukan permintaan ini, abaikan saja email ini.');
        });

        Event::listen(AbsenSiswaRecorded::class, SendWhatsAppNotificationListener::class);
    }
}
