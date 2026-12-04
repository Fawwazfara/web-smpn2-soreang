import InputError from '@/Components/InputError';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link, useForm } from '@inertiajs/react';

export default function ResetPassword({ token, email }) {
    const { data, setData, post, processing, errors, reset } = useForm({
        token: token || '',
        email: email || '',
        password: '',
        password_confirmation: '',
    });

    const submit = (e) => {
        e.preventDefault();

        post(route('password.store'), {
            onFinish: () => reset('password', 'password_confirmation'),
        });
    };

    return (
        <GuestLayout>
            <Head title="Atur Ulang Kata Sandi - SiSADA SMPN 2 Soreang" />

            <div className="mb-5">
                <h1 className="text-2xl font-extrabold tracking-tight text-[#111C2D]">
                    Atur Ulang Kata Sandi
                </h1>
                <p className="mt-1.5 text-xs sm:text-sm text-[#3F463F] leading-relaxed">
                    Buat kata sandi baru minimal 8 karakter dengan kombinasi huruf besar, huruf kecil, dan angka.
                </p>
            </div>

            <form onSubmit={submit} className="space-y-4">
                <div>
                    <label
                        htmlFor="email"
                        className="block text-[11px] font-bold text-[#3F463F] mb-1.5 uppercase tracking-wider"
                    >
                        Alamat Email
                    </label>

                    <TextInput
                        id="email"
                        type="email"
                        name="email"
                        value={data.email}
                        className="mt-1 block w-full text-sm bg-white"
                        autoComplete="username"
                        onChange={(e) => setData('email', e.target.value)}
                    />

                    <InputError message={errors.email} className="mt-1.5 text-[#C41E1E]" />
                </div>

                <div>
                    <label
                        htmlFor="password"
                        className="block text-[11px] font-bold text-[#3F463F] mb-1.5 uppercase tracking-wider"
                    >
                        Kata Sandi Baru
                    </label>

                    <TextInput
                        id="password"
                        type="password"
                        name="password"
                        value={data.password}
                        placeholder="Minimal 8 karakter (huruf besar, kecil, angka)"
                        className="mt-1 block w-full text-sm bg-white"
                        autoComplete="new-password"
                        isFocused={true}
                        onChange={(e) => setData('password', e.target.value)}
                    />

                    <InputError message={errors.password} className="mt-1.5 text-[#C41E1E]" />
                </div>

                <div>
                    <label
                        htmlFor="password_confirmation"
                        className="block text-[11px] font-bold text-[#3F463F] mb-1.5 uppercase tracking-wider"
                    >
                        Konfirmasi Kata Sandi Baru
                    </label>

                    <TextInput
                        type="password"
                        id="password_confirmation"
                        name="password_confirmation"
                        value={data.password_confirmation}
                        placeholder="Ulangi kata sandi baru"
                        className="mt-1 block w-full text-sm bg-white"
                        autoComplete="new-password"
                        onChange={(e) => setData('password_confirmation', e.target.value)}
                    />

                    <InputError message={errors.password_confirmation} className="mt-1.5 text-[#C41E1E]" />
                </div>

                <div className="pt-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <Link
                        href={route('login')}
                        className="text-xs font-semibold text-[#006C4A] hover:text-[#143823] hover:underline transition-colors"
                    >
                        &larr; Kembali ke halaman masuk
                    </Link>

                    <PrimaryButton type="submit" disabled={processing} className="w-full sm:w-auto py-2.5">
                        {processing ? 'Menyimpan...' : 'Simpan Kata Sandi Baru'}
                    </PrimaryButton>
                </div>
            </form>
        </GuestLayout>
    );
}
