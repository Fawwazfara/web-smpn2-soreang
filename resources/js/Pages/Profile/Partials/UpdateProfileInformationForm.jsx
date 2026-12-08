import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import { Transition } from '@headlessui/react';
import { Link, router, useForm, usePage } from '@inertiajs/react';
import { Camera, Trash2, User } from 'lucide-react';
import { useRef, useState } from 'react';

export default function UpdateProfileInformation({
    mustVerifyEmail,
    status,
    className = '',
}) {
    const user = usePage().props.auth.user;
    const fileInputRef = useRef(null);
    const [photoPreview, setPhotoPreview] = useState(null);

    const { data, setData, post, errors, processing, recentlySuccessful } =
        useForm({
            _method: 'patch',
            nama: user.nama || '',
            username: user.username || '',
            email: user.email || '',
            foto_profil: null,
        });

    const handlePhotoChange = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setData('foto_profil', file);
        const reader = new FileReader();
        reader.onload = (ev) => setPhotoPreview(ev.target?.result);
        reader.readAsDataURL(file);
    };

    const handleDeletePhoto = () => {
        if (!confirm('Hapus foto profil saat ini?')) return;
        router.delete(route('profile.photo.destroy'), {
            preserveScroll: true,
            onSuccess: () => {
                setPhotoPreview(null);
                setData('foto_profil', null);
                if (fileInputRef.current) fileInputRef.current.value = '';
            },
        });
    };

    const submit = (e) => {
        e.preventDefault();

        post(route('profile.update'), {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                setPhotoPreview(null);
                setData('foto_profil', null);
                if (fileInputRef.current) fileInputRef.current.value = '';
            },
        });
    };

    const activePhotoUrl = photoPreview || user.foto_profil_url;
    const initials = (user.nama || '')
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() || '')
        .join('');

    return (
        <section className={className}>
            <header>
                <h2 className="text-lg font-bold text-[#111C2D]">
                    Informasi Profil
                </h2>

                <p className="mt-1 text-sm text-[#3F463F]">
                    Perbarui foto profil, nama lengkap, NIP/NUPTK, dan alamat email akun Anda.
                </p>
            </header>

            <form onSubmit={submit} className="mt-6 space-y-6">
                {/* Foto Profil */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-4 rounded-2xl border border-[#C5CEE3] bg-[#F5F8FF] p-4">
                    <div className="relative h-20 w-20 shrink-0 rounded-full border-2 border-[#006C4A] bg-[#143823] text-[#82F5C1] flex items-center justify-center overflow-hidden">
                        {activePhotoUrl ? (
                            <img
                                src={activePhotoUrl}
                                alt={user.nama}
                                className="h-full w-full object-cover"
                            />
                        ) : initials ? (
                            <span className="text-xl font-extrabold">{initials}</span>
                        ) : (
                            <User className="w-8 h-8" />
                        )}
                    </div>

                    <div className="flex-1 space-y-2">
                        <div>
                            <p className="text-sm font-bold text-[#111C2D]">Foto Profil Pegawai</p>
                            <p className="text-xs text-[#3F463F]">
                                Format JPG, JPEG, PNG, atau WEBP. Maksimal 2 MB.
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                onChange={handlePhotoChange}
                                className="hidden"
                            />
                            <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-[#002114] px-3 py-2 text-xs font-semibold text-white hover:bg-[#143823] transition"
                            >
                                <Camera className="w-4 h-4 text-[#82F5C1]" />
                                <span>{activePhotoUrl ? 'Ganti Foto' : 'Pilih Foto'}</span>
                            </button>

                            {(user.foto_profil_url || photoPreview) && (
                                <button
                                    type="button"
                                    onClick={
                                        photoPreview
                                            ? () => {
                                                  setPhotoPreview(null);
                                                  setData('foto_profil', null);
                                                  if (fileInputRef.current) fileInputRef.current.value = '';
                                              }
                                            : handleDeletePhoto
                                    }
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#C41E1E]/30 bg-white px-3 py-2 text-xs font-semibold text-[#C41E1E] hover:bg-rose-50 transition"
                                >
                                    <Trash2 className="w-4 h-4" />
                                    <span>{photoPreview ? 'Batal Pilih' : 'Hapus Foto'}</span>
                                </button>
                            )}
                        </div>
                        <InputError className="mt-1" message={errors.foto_profil} />
                    </div>
                </div>

                <div>
                    <InputLabel htmlFor="nama" value="Nama Lengkap" />

                    <TextInput
                        id="nama"
                        className="mt-1 block w-full"
                        value={data.nama}
                        onChange={(e) => setData('nama', e.target.value)}
                        required
                        isFocused
                        autoComplete="name"
                    />

                    <InputError className="mt-2" message={errors.nama} />
                </div>

                <div>
                    <InputLabel htmlFor="username" value="NIP / NUPTK" />

                    <TextInput
                        id="username"
                        className="mt-1 block w-full font-mono"
                        value={data.username}
                        onChange={(e) => setData('username', e.target.value)}
                        required
                        autoComplete="username"
                    />

                    <InputError className="mt-2" message={errors.username} />
                </div>

                <div>
                    <InputLabel htmlFor="email" value="Email (Opsional)" />

                    <TextInput
                        id="email"
                        type="email"
                        className="mt-1 block w-full"
                        value={data.email}
                        onChange={(e) => setData('email', e.target.value)}
                        placeholder="contoh@smpn2soreang.sch.id"
                        autoComplete="email"
                    />

                    <InputError className="mt-2" message={errors.email} />
                </div>

                {mustVerifyEmail && user.email_verified_at === null && (
                    <div>
                        <p className="mt-2 text-sm text-gray-800">
                            Your email address is unverified.
                            <Link
                                href={route('verification.send')}
                                method="post"
                                as="button"
                                className="rounded-md text-sm text-gray-600 underline hover:text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                            >
                                Click here to re-send the verification email.
                            </Link>
                        </p>

                        {status === 'verification-link-sent' && (
                            <div className="mt-2 text-sm font-medium text-green-600">
                                A new verification link has been sent to your
                                email address.
                            </div>
                        )}
                    </div>
                )}

                <div className="flex items-center gap-4">
                    <PrimaryButton
                        disabled={processing}
                        className="!bg-[#002114] hover:!bg-[#143823]"
                    >
                        Simpan Profil
                    </PrimaryButton>

                    <Transition
                        show={recentlySuccessful}
                        enter="transition ease-in-out"
                        enterFrom="opacity-0"
                        leave="transition ease-in-out"
                        leaveTo="opacity-0"
                    >
                        <p className="text-sm font-semibold text-[#006C4A]">
                            Tersimpan.
                        </p>
                    </Transition>
                </div>
            </form>
        </section>
    );
}
