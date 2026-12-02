import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import DeleteUserForm from './Partials/DeleteUserForm';
import UpdatePasswordForm from './Partials/UpdatePasswordForm';
import UpdateProfileInformationForm from './Partials/UpdateProfileInformationForm';

export default function Edit({ mustVerifyEmail, status }) {
    return (
        <AuthenticatedLayout>
            <Head title="Profil & Keamanan Akun" />

            <div className="max-w-4xl mx-auto space-y-6">
                <div className="flex flex-col gap-1">
                    <h1 className="text-[26px] font-bold tracking-tight text-[#111C2D]">
                        Profil &amp; Keamanan Akun
                    </h1>
                    <p className="text-[13px] text-[#3F463F]">
                        Kelola informasi akun dan perbarui password Anda untuk menjaga keamanan akses sistem.
                    </p>
                </div>

                <div className="rounded-[24px] border border-[#C5CEE3] bg-[#E8EEFF] p-5 sm:p-8 shadow-border">
                    <UpdateProfileInformationForm
                        mustVerifyEmail={mustVerifyEmail}
                        status={status}
                        className="max-w-xl"
                    />
                </div>

                <div
                    id="ubah-password"
                    className="rounded-[24px] border border-[#C5CEE3] bg-[#E8EEFF] p-5 sm:p-8 shadow-border scroll-mt-6"
                >
                    <UpdatePasswordForm className="max-w-xl" />
                </div>

                <div className="rounded-[24px] border border-[#C5CEE3] bg-[#E8EEFF] p-5 sm:p-8 shadow-border">
                    <DeleteUserForm className="max-w-xl" />
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
