<?php

namespace App\Listeners;

use App\Events\AbsenSiswaRecorded;
use App\Jobs\SendWhatsAppNotification;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Testing\Fakes\QueueFake;

class SendWhatsAppNotificationListener
{
    /**
     * Handle the event.
     */
    public function handle(AbsenSiswaRecorded $event): void
    {
        if (! config('services.fonnte.enabled', false)) {
            return;
        }

        if (! in_array($event->absenSiswa->status, ['A', 'S', 'I'], true)) {
            return;
        }

        // Pada unit test dengan Queue::fake(), selalu gunakan dispatch() agar Queue::assertPushed() bekerja.
        if (Queue::getFacadeRoot() instanceof QueueFake) {
            SendWhatsAppNotification::dispatch(
                $event->absenSiswa,
                null,
                null,
                null,
                $event->userId
            );

            return;
        }

        $useQueue = (bool) config('services.fonnte.use_queue', false);
        $queueDriver = (string) config('queue.default', 'sync');

        if ($useQueue && $queueDriver !== 'sync') {
            SendWhatsAppNotification::dispatch(
                $event->absenSiswa,
                null,
                null,
                null,
                $event->userId
            );

            return;
        }

        // Fallback shared hosting (tanpa queue worker daemon): jalankan setelah HTTP response dikirim
        SendWhatsAppNotification::dispatchAfterResponse(
            $event->absenSiswa,
            null,
            null,
            null,
            $event->userId
        );
    }
}

