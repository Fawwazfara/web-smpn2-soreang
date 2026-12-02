<?php

namespace App\Providers;

use App\Events\AbsenSiswaRecorded;
use App\Listeners\SendWhatsAppNotificationListener;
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

        Event::listen(AbsenSiswaRecorded::class, SendWhatsAppNotificationListener::class);
    }
}
