import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import { Transition } from '@headlessui/react';
import { useForm, usePage } from '@inertiajs/react';
import { useRef, useState } from 'react';

export default function UpdatePasswordForm({ className = '' }) {
    const passwordInput = useRef();
    const currentPasswordInput = useRef();
    const user = usePage().props.auth.user;
    const [showPasswords, setShowPasswords] = useState(false);

    const {
        data,
        setData,
        errors,
        put,
        reset,
        processing,
        recentlySuccessful,
    } = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const hasMinLength = data.password.length >= 8;
    const hasMixedCase = /[a-z]/.test(data.password) && /[A-Z]/.test(data.password);
    const hasNumber = /[0-9]/.test(data.password);

    const updatePassword = (e) => {
        e.preventDefault();

        put(route('password.update'), {
            preserveScroll: true,
            onSuccess: () => reset(),
            onError: (errors) => {
                if (errors.password) {
                    reset('password', 'password_confirmation');
                    passwordInput.current?.focus();
                }

                if (errors.current_password) {
                    reset('current_password');
                    currentPasswordInput.current?.focus();
                }
            },
        });
    };

    return (
        <section className={className}>
            <header>
                <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-lg font-bold text-[#111C2D]">
                        Ubah Password
                    </h2>
                    {user?.wajib_ganti_password && (
                        <span className="inline-flex items-center rounded-full bg-[#FEF3C7] border border-[#F59E0B]/40 px-2.5 py-0.5 text-[11px] font-bold text-[#92400E]">
                            Disarankan segera diganti
                        </span>
                    )}
                </div>

                <p className="mt-1 text-sm text-[#3F463F]">
                    Gunakan password yang kuat agar akun Anda aman. Minimal 8 karakter, mengandung huruf besar, huruf kecil, dan angka (simbol tidak wajib).
                </p>
            </header>

            <form onSubmit={updatePassword} className="mt-6 space-y-5">
                <div>
                    <InputLabel
                        htmlFor="current_password"
                        value="Password Saat Ini"
                        className="text-[#111C2D] font-semibold"
                    />

                    <TextInput
                        id="current_password"
                        ref={currentPasswordInput}
                        value={data.current_password}
                        onChange={(e) =>
                            setData('current_password', e.target.value)
                        }
                        type={showPasswords ? 'text' : 'password'}
                        className="mt-1 block w-full bg-[#F5F8FF] border-[#C5CEE3] text-[#111C2D]"
                        autoComplete="current-password"
                    />

                    <InputError
                        message={errors.current_password}
                        className="mt-2"
                    />
                </div>

                <div>
                    <InputLabel
                        htmlFor="password"
                        value="Password Baru"
                        className="text-[#111C2D] font-semibold"
                    />

                    <TextInput
                        id="password"
                        ref={passwordInput}
                        value={data.password}
                        onChange={(e) => setData('password', e.target.value)}
                        type={showPasswords ? 'text' : 'password'}
                        className="mt-1 block w-full bg-[#F5F8FF] border-[#C5CEE3] text-[#111C2D]"
                        autoComplete="new-password"
                    />

                    <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px]">
                        <span className={`inline-flex items-center gap-1.5 ${hasMinLength ? 'text-[#006C4A] font-bold' : 'text-[#111C2D]/80 font-medium'}`}>
                            <span className={`inline-flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold ${hasMinLength ? 'bg-[#006C4A] text-white' : 'bg-[#C5CEE3]/70 text-[#111C2D]'}`}>
                                {hasMinLength ? '✓' : '•'}
                            </span>
                            Minimal 8 karakter
                        </span>
                        <span className={`inline-flex items-center gap-1.5 ${hasMixedCase ? 'text-[#006C4A] font-bold' : 'text-[#111C2D]/80 font-medium'}`}>
                            <span className={`inline-flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold ${hasMixedCase ? 'bg-[#006C4A] text-white' : 'bg-[#C5CEE3]/70 text-[#111C2D]'}`}>
                                {hasMixedCase ? '✓' : '•'}
                            </span>
                            Huruf besar &amp; kecil
                        </span>
                        <span className={`inline-flex items-center gap-1.5 ${hasNumber ? 'text-[#006C4A] font-bold' : 'text-[#111C2D]/80 font-medium'}`}>
                            <span className={`inline-flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold ${hasNumber ? 'bg-[#006C4A] text-white' : 'bg-[#C5CEE3]/70 text-[#111C2D]'}`}>
                                {hasNumber ? '✓' : '•'}
                            </span>
                            Minimal 1 angka
                        </span>
                    </div>

                    <InputError message={errors.password} className="mt-2" />
                </div>

                <div>
                    <InputLabel
                        htmlFor="password_confirmation"
                        value="Konfirmasi Password Baru"
                        className="text-[#111C2D] font-semibold"
                    />

                    <TextInput
                        id="password_confirmation"
                        value={data.password_confirmation}
                        onChange={(e) =>
                            setData('password_confirmation', e.target.value)
                        }
                        type={showPasswords ? 'text' : 'password'}
                        className="mt-1 block w-full bg-[#F5F8FF] border-[#C5CEE3] text-[#111C2D]"
                        autoComplete="new-password"
                    />

                    <InputError
                        message={errors.password_confirmation}
                        className="mt-2"
                    />
                </div>

                <label className="inline-flex items-center gap-2 text-[13px] text-[#3F463F] cursor-pointer select-none">
                    <input
                        type="checkbox"
                        checked={showPasswords}
                        onChange={(e) => setShowPasswords(e.target.checked)}
                        className="rounded border-[#C5CEE3] text-[#006C4A] focus:ring-[#006C4A]"
                    />
                    <span>Tampilkan password</span>
                </label>

                <div className="flex items-center gap-4">
                    <PrimaryButton
                        disabled={processing}
                        className="!bg-[#002114] hover:!bg-[#143823]"
                    >
                        Simpan Password
                    </PrimaryButton>

                    <Transition
                        show={recentlySuccessful}
                        enter="transition ease-in-out"
                        enterFrom="opacity-0"
                        leave="transition ease-in-out"
                        leaveTo="opacity-0"
                    >
                        <p className="text-sm font-semibold text-[#006C4A]">
                            Password berhasil diperbarui.
                        </p>
                    </Transition>
                </div>
            </form>
        </section>
    );
}
