import Checkbox from '@/Components/Checkbox';
import InputError from '@/Components/InputError';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import { useState } from 'react';

export default function Login({ status, canResetPassword }) {
    const { data, setData, post, processing, errors, reset } = useForm({
        username: '',
        password: '',
        remember: false,
    });
    const [showPassword, setShowPassword] = useState(false);

    const submit = (e) => {
        e.preventDefault();

        post(route('login'), {
            onFinish: () => reset('password'),
        });
    };

    return (
        <GuestLayout>
            <Head title="Masuk - SiSADA SMPN 2 Soreang" />

            <div className="mb-6">
                <h1 className="text-2xl font-extrabold tracking-tight text-[#111C2D]">
                    Masuk ke Workspace SiSADA
                </h1>
                <p className="mt-1.5 text-xs sm:text-sm text-[#3F463F] leading-relaxed">
                    Masukkan NIP / NUPTK / Username dan kata sandi Anda. Sistem mengarahkan otomatis sesuai peran akun.
                </p>
            </div>

            {status && (
                <div className="mb-4 rounded-xl border border-[#006C4A]/25 bg-[#82F5C1]/40 px-3.5 py-2.5 text-xs font-semibold text-[#002114]">
                    {status}
                </div>
            )}

            <form onSubmit={submit} className="space-y-4">
                <div>
                    <label htmlFor="username" className="block text-[11px] font-bold text-[#3F463F] mb-1.5 uppercase tracking-wider">
                        NIP / NUPTK / Username
                    </label>

                    <TextInput
                        id="username"
                        name="username"
                        value={data.username}
                        placeholder="Contoh: 198401012010011001"
                        className="mt-1 block w-full text-sm bg-white"
                        autoComplete="username"
                        isFocused={true}
                        onChange={(e) => setData('username', e.target.value)}
                    />

                    <InputError message={errors.username} className="mt-1.5 text-[#C41E1E]" />
                </div>

                <div>
                    <div className="flex items-center justify-between mb-1.5">
                        <label htmlFor="password" className="block text-[11px] font-bold text-[#3F463F] uppercase tracking-wider">
                            Kata Sandi
                        </label>
                        {canResetPassword && (
                            <Link
                                href={route('password.request')}
                                className="text-xs font-semibold text-[#006C4A] hover:text-[#143823] hover:underline transition-colors"
                            >
                                Lupa password?
                            </Link>
                        )}
                    </div>

                    <div className="relative mt-1">
                        <TextInput
                            id="password"
                            type={showPassword ? 'text' : 'password'}
                            name="password"
                            value={data.password}
                            placeholder="Masukkan kata sandi"
                            className="block w-full pr-11 text-sm bg-white"
                            autoComplete="current-password"
                            onChange={(e) => setData('password', e.target.value)}
                        />
                        <button
                            type="button"
                            onClick={() => setShowPassword((prev) => !prev)}
                            className="absolute inset-y-0 right-0 flex items-center px-3 text-[#3F463F] hover:text-[#111C2D] transition-colors"
                            aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                        >
                            {showPassword ? (
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth="1.9" stroke="currentColor" aria-hidden="true">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
                                </svg>
                            ) : (
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth="1.9" stroke="currentColor" aria-hidden="true">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                </svg>
                            )}
                        </button>
                    </div>

                    <InputError message={errors.password} className="mt-1.5 text-[#C41E1E]" />
                </div>

                <div className="pt-0.5">
                    <label className="inline-flex items-center cursor-pointer">
                        <Checkbox
                            name="remember"
                            checked={data.remember}
                            onChange={(e) => setData('remember', e.target.checked)}
                        />
                        <span className="ms-2 text-xs font-medium text-[#3F463F]">
                            Ingat perangkat ini
                        </span>
                    </label>
                </div>

                <div className="pt-2">
                    <PrimaryButton
                        type="submit"
                        disabled={processing}
                        className="w-full py-3"
                    >
                        {processing ? 'Memproses...' : 'Masuk ke Sistem'}
                    </PrimaryButton>
                </div>
            </form>

            <div className="mt-6 pt-4 border-t border-[#C5CEE3]">
                <p className="text-xs font-bold text-[#111C2D]">
                    Akses Role Terintegrasi
                </p>
                <p className="mt-1 text-xs text-[#3F463F] leading-relaxed">
                    Admin TU • Guru &amp; Tendik • Guru Piket • Kepala Sekolah. Akun dibuat dan dikelola oleh Admin TU.
                </p>
            </div>
        </GuestLayout>
    );
}
