<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Password;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\Mailer\Exception\TransportExceptionInterface;

class PasswordResetLinkController extends Controller
{
    /**
     * Display the password reset link request view.
     */
    public function create(): Response
    {
        return Inertia::render('Auth/ForgotPassword', [
            'status' => session('status'),
        ]);
    }

    /**
     * Handle an incoming password reset link request.
     *
     * @throws ValidationException
     */
    public function store(Request $request): RedirectResponse
    {
        $request->merge([
            'email' => strtolower(trim((string) $request->input('email'))),
        ]);

        $validated = $request->validate([
            'email' => ['required', 'email'],
        ], [
            'email.required' => 'Alamat email wajib diisi.',
            'email.email' => 'Format alamat email tidak valid.',
        ]);

        $email = $validated['email'];
        $user = User::query()
            ->whereRaw('LOWER(email) = ?', [$email])
            ->first();

        if (! $user) {
            throw ValidationException::withMessages([
                'email' => ['Alamat email tersebut tidak terdaftar pada sistem. Pastikan email akun Anda sudah diisi oleh Admin TU.'],
            ]);
        }

        if (! $user->aktif) {
            throw ValidationException::withMessages([
                'email' => ['Akun dengan email tersebut sedang nonaktif. Silakan hubungi Admin TU.'],
            ]);
        }

        $fromAddress = trim((string) config('mail.from.address', ''));
        if ($fromAddress === '' || ! filter_var($fromAddress, FILTER_VALIDATE_EMAIL)) {
            config([
                'mail.from.address' => 'noreply@smpn2soreang.sch.id',
                'mail.from.name' => config('mail.from.name') ?: 'SiSADA SMPN 2 Soreang',
            ]);
        }

        try {
            $status = Password::sendResetLink(['email' => $user->email]);
        } catch (TransportExceptionInterface $e) {
            Log::error('Gagal mengirim email reset password (SMTP/Transport error).', [
                'email' => $user->email,
                'mailer' => config('mail.default'),
                'error' => $e->getMessage(),
            ]);

            throw ValidationException::withMessages([
                'email' => ['Gagal mengirim email reset kata sandi karena layanan email sedang bermasalah atau belum dikonfigurasi. Silakan coba lagi nanti atau hubungi Admin TU.'],
            ]);
        } catch (\Throwable $e) {
            Log::error('Gagal memproses permintaan reset password.', [
                'email' => $user->email,
                'error' => $e->getMessage(),
            ]);

            throw ValidationException::withMessages([
                'email' => ['Terjadi kendala saat mengirim tautan reset kata sandi. Silakan coba kembali atau hubungi Admin TU.'],
            ]);
        }

        if ($status == Password::RESET_LINK_SENT) {
            return back()->with('status', 'Tautan pengaturan ulang kata sandi telah dikirim ke email Anda. Silakan periksa kotak masuk atau folder spam.');
        }

        $message = match ($status) {
            Password::INVALID_USER => 'Alamat email tersebut tidak terdaftar pada sistem. Pastikan email akun Anda sudah diisi oleh Admin TU.',
            Password::RESET_THROTTLED => 'Permintaan terlalu cepat. Mohon tunggu 1 menit sebelum mengirim ulang tautan reset kata sandi.',
            default => trans($status),
        };

        throw ValidationException::withMessages([
            'email' => [$message],
        ]);
    }
}
