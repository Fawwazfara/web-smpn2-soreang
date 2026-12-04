import InputError from '@/Components/InputError';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link, useForm, usePage } from '@inertiajs/react';

export default function ForgotPassword({ status }) {
    const { flash } = usePage().props;
    const statusMessage = status || flash?.status;

    const { data, setData, post, processing, errors, clearErrors } = useForm({
        email: '',
    });

    const submit = (e) => {
        e.preventDefault();
        clearErrors();

        post(route('password.email'), {
            preserveScroll: true,
        });
    };

    return (
        <GuestLayout>
            <Head title="Lupa Kata Sandi - SiSADA SMPN 2 Soreang" />

            <div className="mb-5">
                <h1 className="text-2xl font-extrabold tracking-tight text-[#111C2D]">
                    Lupa Kata Sandi
                </h1>
                <p className="mt-1.5 text-xs sm:text-sm text-[#3F463F] leading-relaxed">
                    Masukkan alamat email yang terdaftar pada akun Anda. Kami akan mengirimkan tautan untuk mengatur ulang kata sandi.
                </p>
            </div>

            {statusMessage && (
                <div className="mb-4 rounded-xl border border-[#006C4A]/25 bg-[#82F5C1]/40 px-3.5 py-2.5 text-xs font-semibold text-[#002114]">
                    {statusMessage}
                </div>
            )}

            <form onSubmit={submit} className="space-y-4">
                <div>
                    <label
                        htmlFor="email"
                        className="block text-[11px] font-bold text-[#3F463F] mb-1.5 uppercase tracking-wider"
                    >
                        Alamat Email Terdaftar
                    </label>
                    <TextInput
                        id="email"
                        type="email"
                        name="email"
                        value={data.email}
                        placeholder="contoh@smpn2soreang.sch.id"
                        className="mt-1 block w-full text-sm bg-white"
                        autoComplete="email"
                        isFocused={true}
                        onChange={(e) => setData('email', e.target.value)}
                    />

                    <InputError message={errors.email} className="mt-1.5 text-[#C41E1E]" />
                </div>

                <div className="pt-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <Link
                        href={route('login')}
                        className="text-xs font-semibold text-[#006C4A] hover:text-[#143823] hover:underline transition-colors"
                    >
                        &larr; Kembali ke halaman masuk
                    </Link>

                    <PrimaryButton type="submit" disabled={processing} className="w-full sm:w-auto py-2.5">
                        {processing ? 'Mengirim...' : 'Kirim Tautan Reset Kata Sandi'}
                    </PrimaryButton>
                </div>
            </form>
        </GuestLayout>
    );
}
