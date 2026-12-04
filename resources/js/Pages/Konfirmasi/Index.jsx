import { Head, useForm, Link } from '@inertiajs/react';
import { useState, useRef } from 'react';

export default function Index({
    state = 'active',
    dataSiswa = null,
    token = '',
    message = null,
    flash = {},
}) {
    const fileInputRef = useRef(null);
    const [filePreview, setFilePreview] = useState(null);
    const [selectedFileName, setSelectedFileName] = useState('');
    const [selectedFileSize, setSelectedFileSize] = useState('');
    const [isPdf, setIsPdf] = useState(false);

    const { data, setData, post, processing, errors, reset } = useForm({
        alasan_klarifikasi: '',
        bukti: null,
        keterangan: '',
    });

    const handleFileChange = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setData('bukti', file);
        setSelectedFileName(file.name);
        setSelectedFileSize((file.size / 1024 / 1024).toFixed(2) + ' MB');

        if (file.type === 'application/pdf') {
            setIsPdf(true);
            setFilePreview(null);
        } else if (file.type.startsWith('image/')) {
            setIsPdf(false);
            const reader = new FileReader();
            reader.onload = (event) => {
                setFilePreview(event.target?.result);
            };
            reader.readAsDataURL(file);
        } else {
            setIsPdf(false);
            setFilePreview(null);
        }
    };

    const handleRemoveFile = () => {
        setData('bukti', null);
        setFilePreview(null);
        setSelectedFileName('');
        setSelectedFileSize('');
        setIsPdf(false);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        post(route('konfirmasi.store', token), {
            forceFormData: true,
            preserveScroll: true,
            onError: () => {
                // Keep file in form state
            },
        });
    };

    const isSuccessState = state === 'already_used' || Boolean(flash?.success);

    return (
        <div className="min-h-screen bg-[#CFD9F0] text-[#3F463F] font-sans flex flex-col justify-between selection:bg-[#143823] selection:text-white">
            <Head title={`Konfirmasi Kehadiran Siswa — SMPN 2 Soreang`} />

            {/* HEADER BRANDING */}
            <header className="bg-[#143823] border-b border-[#002114] text-white shadow-md">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
                    <Link href="/" className="flex items-center gap-3 group focus:outline-none">
                        <div className="w-10 h-10 rounded-xl bg-[#F5F8FF] p-1 border border-[#82F5C1]/30 flex items-center justify-center flex-shrink-0 motion-safe:group-hover:scale-105 transition-transform duration-150 ease-out">
                            <img
                                src="/images/logo-smpn2-soreang.png"
                                alt="Logo SMPN 2 Soreang"
                                className="w-full h-full object-contain"
                            />
                        </div>
                        <div>
                            <span className="block font-extrabold text-base tracking-tight text-white group-hover:text-[#82F5C1] transition-colors">
                                SMPN 2 SOREANG
                            </span>
                            <span className="block text-[#82F5C1] text-[11px] font-medium tracking-wider uppercase">
                                Portal Presensi & Layanan Kehadiran Siswa
                            </span>
                        </div>
                    </Link>

                    <div className="hidden sm:flex items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#002114] border border-[#82F5C1]/20 px-3 py-1 text-[11px] font-bold text-[#82F5C1]">
                            <span className="w-2 h-2 rounded-full bg-[#82F5C1] motion-safe:animate-pulse"></span>
                            Konfirmasi Resmi
                        </span>
                    </div>
                </div>
            </header>

            {/* MAIN CONTENT AREA */}
            <main className="max-w-2xl w-full mx-auto px-4 py-8 sm:py-12 flex-1 flex flex-col justify-center">
                {/* 1. STATE: TOKEN TIDAK DITEMUKAN */}
                {state === 'not_found' && (
                    <div className="bg-[#E8EEFF] rounded-[28px] p-6 sm:p-10 border border-[#C5CEE3] shadow-border text-center ui-stagger-item">
                        <div className="w-16 h-16 rounded-full bg-[#C41E1E]/10 text-[#C41E1E] flex items-center justify-center mx-auto mb-4">
                            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                        </div>
                        <h1 className="text-xl sm:text-2xl font-extrabold text-[#111C2D]">
                            Tautan Tidak Ditemukan
                        </h1>
                        <p className="mt-3 text-sm text-[#3F463F] leading-relaxed max-w-md mx-auto">
                            {message || 'Tautan konfirmasi tidak ditemukan atau telah diubah. Pastikan membuka tautan resmi yang dikirimkan oleh sekolah melalui WhatsApp.'}
                        </p>
                        <div className="mt-8 pt-6 border-t border-[#C5CEE3] flex flex-col sm:flex-row items-center justify-center gap-3">
                            <Link
                                href="/"
                                className="w-full sm:w-auto px-6 py-2.5 rounded-lg bg-[#002114] text-white text-xs font-bold hover:bg-[#143823] transition-[transform,background-color] duration-150 ease-out motion-safe:active:scale-[0.96]"
                            >
                                Kembali ke Beranda
                            </Link>
                            <Link
                                href="/kontak"
                                className="w-full sm:w-auto px-6 py-2.5 rounded-lg border border-[#C5CEE3] bg-[#F5F8FF] text-[#111C2D] text-xs font-bold hover:bg-white transition-[transform,background-color] duration-150 ease-out motion-safe:active:scale-[0.96]"
                            >
                                Hubungi Layanan Sekolah
                            </Link>
                        </div>
                    </div>
                )}

                {/* 2. STATE: KADALUARSA (LEBIH DARI 1 MINGGU) */}
                {state === 'expired' && dataSiswa && (
                    <div className="bg-[#E8EEFF] rounded-[28px] p-6 sm:p-10 border border-[#C5CEE3] shadow-border ui-stagger-item">
                        <div className="w-14 h-14 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center mx-auto mb-4">
                            <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                        </div>
                        <div className="text-center">
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 border border-amber-300 px-3 py-1 text-[11px] font-bold text-amber-900">
                                Batas Waktu Berakhir (1 Minggu)
                            </span>
                            <h1 className="mt-2 text-xl sm:text-2xl font-extrabold text-[#111C2D]">
                                Tautan Konfirmasi Telah Kadaluarsa
                            </h1>
                            <p className="mt-2 text-xs sm:text-sm text-[#3F463F] leading-relaxed max-w-lg mx-auto">
                                Masa berlaku tautan konfirmasi ini (1 minggu) telah berakhir pada{' '}
                                <strong className="text-[#111C2D]">{dataSiswa.berlaku_sampai || '-'}</strong>.
                                Sesuai ketentuan, formulir unggah bukti ketidakhadiran telah ditutup otomatis.
                            </p>
                        </div>

                        {/* RINGKASAN DATA SISWA */}
                        <div className="mt-6 rounded-2xl bg-[#F5F8FF] border border-[#C5CEE3] p-4 sm:p-5 text-xs">
                            <h3 className="font-bold text-[#111C2D] uppercase tracking-wider text-[11px] mb-3">
                                Data Presensi Terdata
                            </h3>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[#3F463F]">
                                <div>
                                    <span className="text-[#3F463F]/75 block text-[11px]">Nama Siswa:</span>
                                    <span className="font-bold text-[#111C2D] text-sm">{dataSiswa.nama}</span>
                                </div>
                                <div>
                                    <span className="text-[#3F463F]/75 block text-[11px]">NIS &amp; Kelas:</span>
                                    <span className="font-semibold text-[#111C2D]">{dataSiswa.nis} • Kelas {dataSiswa.kelas}</span>
                                </div>
                                <div>
                                    <span className="text-[#3F463F]/75 block text-[11px]">Tanggal Presensi:</span>
                                    <span className="font-semibold text-[#111C2D]">{dataSiswa.tanggal_presensi}</span>
                                </div>
                                <div>
                                    <span className="text-[#3F463F]/75 block text-[11px]">Status Kehadiran:</span>
                                    <span className="inline-flex items-center gap-1 font-bold text-amber-800">
                                        <span className="w-1.5 h-1.5 rounded-full bg-amber-600"></span>
                                        {dataSiswa.status_label} (Tetap Tercatat Sesuai Guru)
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className="mt-6 p-4 rounded-2xl bg-[#F5F8FF] border border-[#C5CEE3] text-xs text-[#3F463F] leading-relaxed">
                            <strong className="text-[#111C2D] block mb-1">Catatan Penting:</strong>
                            Status ketidakhadiran ananda tetap tercatat sebagai <strong>{dataSiswa.status_label}</strong> di buku presensi sekolah. Jika Anda memiliki surat keterangan yang ingin diserahkan secara langsung, silakan hubungi wali kelas atau staf Tata Usaha sekolah.
                        </div>

                        <div className="mt-6 text-center">
                            <Link
                                href="/kontak"
                                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#002114] text-white text-xs font-bold hover:bg-[#143823] transition-[transform,background-color] duration-150 ease-out motion-safe:active:scale-[0.96]"
                            >
                                Hubungi Layanan Sekolah
                            </Link>
                        </div>
                    </div>
                )}

                {/* 3. STATE: SUDAH PERNAH DIGUNAKAN / TERKONFIRMASI */}
                {state === 'already_used' && dataSiswa && (
                    <div className="bg-[#E8EEFF] rounded-[28px] p-6 sm:p-10 border border-[#C5CEE3] shadow-border ui-stagger-item">
                        <div className="w-14 h-14 rounded-full bg-[#82F5C1]/50 text-[#002114] flex items-center justify-center mx-auto mb-4">
                            <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                            </svg>
                        </div>
                        <div className="text-center">
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#82F5C1] px-3 py-1 text-[11px] font-bold text-[#002114]">
                                Berhasil Dikonfirmasi
                            </span>
                            <h1 className="mt-2 text-xl sm:text-2xl font-extrabold text-[#111C2D]">
                                Bukti Kehadiran Sudah Diterima
                            </h1>
                            <p className="mt-2 text-xs sm:text-sm text-[#3F463F] leading-relaxed max-w-lg mx-auto">
                                Bukti surat ketidakhadiran untuk ananda <strong className="text-[#111C2D]">{dataSiswa.nama}</strong> telah berhasil diunggah sebelumnya pada{' '}
                                <strong className="text-[#111C2D]">{dataSiswa.bukti_diunggah_pada || dataSiswa.tanggal_presensi}</strong>.
                            </p>
                        </div>

                        {/* RINGKASAN DATA SISWA */}
                        <div className="mt-6 rounded-2xl bg-[#F5F8FF] border border-[#C5CEE3] p-4 sm:p-5 text-xs">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[#3F463F]">
                                <div>
                                    <span className="text-[#3F463F]/75 block text-[11px]">Nama Siswa:</span>
                                    <span className="font-bold text-[#111C2D] text-sm">{dataSiswa.nama}</span>
                                </div>
                                <div>
                                    <span className="text-[#3F463F]/75 block text-[11px]">NIS &amp; Kelas:</span>
                                    <span className="font-semibold text-[#111C2D]">{dataSiswa.nis} • Kelas {dataSiswa.kelas}</span>
                                </div>
                                <div>
                                    <span className="text-[#3F463F]/75 block text-[11px]">Tanggal Presensi:</span>
                                    <span className="font-semibold text-[#111C2D]">{dataSiswa.tanggal_presensi}</span>
                                </div>
                                <div>
                                    <span className="text-[#3F463F]/75 block text-[11px]">Status Kehadiran:</span>
                                    <span className="inline-flex items-center gap-1 font-bold text-[#006C4A]">
                                        <span className="w-1.5 h-1.5 rounded-full bg-[#006C4A]"></span>
                                        {dataSiswa.status_label} (Terkonfirmasi Bukti)
                                    </span>
                                </div>
                            </div>

                            {dataSiswa.keterangan_konfirmasi && (
                                <div className="mt-3 pt-3 border-t border-[#C5CEE3]">
                                    <span className="text-[#3F463F]/75 block text-[11px]">Catatan dari Orang Tua:</span>
                                    <p className="mt-0.5 text-xs text-[#111C2D] italic font-medium">
                                        &ldquo;{dataSiswa.keterangan_konfirmasi}&rdquo;
                                    </p>
                                </div>
                            )}

                            {dataSiswa.bukti_path && (
                                <div className="mt-4 pt-3 border-t border-[#C5CEE3] flex items-center justify-between">
                                    <span className="text-[11px] text-[#3F463F]">Berkas Bukti Terunggah:</span>
                                    <a
                                        href={dataSiswa.bukti_path}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#006C4A] hover:text-[#143823] hover:underline transition-colors"
                                    >
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                        </svg>
                                        Lihat Berkas Terunggah
                                    </a>
                                </div>
                            )}
                        </div>

                        <div className="mt-6 text-center text-xs text-[#3F463F]">
                            Terima kasih atas kerja samanya dalam mengonfirmasi presensi siswa SMPN 2 Soreang.
                        </div>
                    </div>
                )}

                {/* 4. STATE: AKTIF & MENUNGGU UPLOAD BUKTI */}
                {state === 'active' && dataSiswa && (
                    <div className="bg-[#E8EEFF] rounded-[28px] p-6 sm:p-9 border border-[#C5CEE3] shadow-border ui-stagger-item">
                        {/* Title & Banner */}
                        <div className="text-center pb-6 border-b border-[#C5CEE3]">
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#82F5C1] px-3.5 py-1 text-xs font-bold text-[#002114]">
                                Formulir Konfirmasi Orang Tua / Wali
                            </span>
                            <h1 className="mt-2.5 text-xl sm:text-2xl font-extrabold text-[#111C2D]">
                                {dataSiswa.status === 'A'
                                    ? 'Klarifikasi & Unggah Bukti Kehadiran'
                                    : 'Unggah Bukti Kehadiran Siswa'}
                            </h1>
                            <p className="mt-1.5 text-xs sm:text-sm text-[#3F463F] leading-relaxed max-w-md mx-auto">
                                {dataSiswa.status === 'A'
                                    ? 'Ananda tercatat Alfa di kelas. Mohon pilih alasan klarifikasi dan lampirkan bukti pendukung (surat dokter/izin) jika berhalangan hadir.'
                                    : 'Mohon lampirkan foto surat dokter atau surat izin dari orang tua/wali untuk verifikasi ketidakhadiran ananda di sekolah.'}
                            </p>
                        </div>

                        {/* Flash Error / Message */}
                        {flash?.error && (
                            <div className="mt-4 p-3.5 rounded-xl bg-[#C41E1E]/10 border border-[#C41E1E]/30 text-xs text-[#C41E1E] font-medium flex items-center gap-2">
                                <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                <span>{flash.error}</span>
                            </div>
                        )}

                        {/* DETAIL SISWA CARD */}
                        <div className="mt-6 rounded-2xl bg-[#F5F8FF] border border-[#C5CEE3] p-4 sm:p-5 text-xs">
                            <div className="flex items-center justify-between pb-3 border-b border-[#C5CEE3]">
                                <div>
                                    <span className="text-[#3F463F]/75 text-[11px] block">Nama Peserta Didik</span>
                                    <span className="text-base font-extrabold text-[#111C2D]">{dataSiswa.nama}</span>
                                </div>
                                <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-extrabold ${
                                    dataSiswa.status === 'A'
                                        ? 'bg-[#C41E1E]/10 text-[#C41E1E] border border-[#C41E1E]/30'
                                        : dataSiswa.status === 'S'
                                            ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                            : 'bg-[#CFD9F0] text-[#111C2D] border border-[#C5CEE3]'
                                }`}>
                                    Status: {dataSiswa.status_label}
                                </span>
                            </div>

                            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[#3F463F]">
                                <div>
                                    <span className="text-[#3F463F]/75 text-[11px] block">NIS &amp; Rombel:</span>
                                    <span className="font-semibold text-[#111C2D]">{dataSiswa.nis} • Kelas {dataSiswa.kelas}</span>
                                </div>
                                <div>
                                    <span className="text-[#3F463F]/75 text-[11px] block">Hari &amp; Tanggal:</span>
                                    <span className="font-semibold text-[#111C2D]">{dataSiswa.tanggal_presensi}</span>
                                </div>
                                {dataSiswa.mapel && (
                                    <div>
                                        <span className="text-[#3F463F]/75 text-[11px] block">Sesi Mata Pelajaran:</span>
                                        <span className="font-semibold text-[#111C2D]">
                                            {dataSiswa.mapel} {dataSiswa.jam_ke ? `(Jam Ke-${dataSiswa.jam_ke})` : ''}
                                        </span>
                                    </div>
                                )}
                                <div>
                                    <span className="text-[#3F463F]/75 text-[11px] block">Batas Akhir Konfirmasi:</span>
                                    <span className="font-semibold text-[#143823]">{dataSiswa.berlaku_sampai || '1 Minggu'}</span>
                                </div>
                            </div>

                            {dataSiswa.catatan_guru && (
                                <div className="mt-3 pt-2.5 border-t border-[#C5CEE3]">
                                    <span className="text-[#3F463F]/75 text-[11px] block">Catatan Guru di Kelas:</span>
                                    <span className="text-[#111C2D] italic">&ldquo;{dataSiswa.catatan_guru}&rdquo;</span>
                                </div>
                            )}
                        </div>

                        {/* FORM UNGGAH BUKTI */}
                        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                            {/* PILIHAN ALASAN KLARIFIKASI (KHUSUS STATUS ALFA) */}
                            {dataSiswa.status === 'A' && (
                                <div>
                                    <label className="block text-xs font-extrabold text-[#111C2D] mb-1.5 uppercase tracking-wider">
                                        Alasan Klarifikasi Ketidakhadiran <span className="text-[#C41E1E]">*</span>
                                    </label>
                                    <p className="text-[11px] text-[#3F463F] mb-2.5">
                                        Pilih alasan mengapa ananda tidak hadir di kelas saat pencatatan berlangsung.
                                    </p>
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                        {['Sakit', 'Izin', 'Klarifikasi Lainnya'].map((opsi) => {
                                            const active = data.alasan_klarifikasi === opsi;
                                            return (
                                                <button
                                                    key={opsi}
                                                    type="button"
                                                    onClick={() => setData('alasan_klarifikasi', opsi)}
                                                    className={`px-3.5 py-2.5 rounded-xl border text-xs font-bold transition-all text-left flex items-center justify-between ${
                                                        active
                                                            ? 'border-[#143823] bg-[#143823] text-white shadow-sm'
                                                            : 'border-[#C5CEE3] bg-[#F5F8FF] text-[#111C2D] hover:bg-white'
                                                    }`}
                                                >
                                                    <span>{opsi}</span>
                                                    {active && (
                                                        <span className="w-2 h-2 rounded-full bg-[#82F5C1]" />
                                                    )}
                                                </button>
                                            );
                                        })}
                                    </div>
                                    {errors.alasan_klarifikasi && (
                                        <p className="mt-1.5 text-xs text-[#C41E1E] font-semibold">
                                            {errors.alasan_klarifikasi}
                                        </p>
                                    )}
                                </div>
                            )}

                            {/* FILE UPLOAD DROPZONE */}
                            <div>
                                <label className="block text-xs font-extrabold text-[#111C2D] mb-1.5 uppercase tracking-wider">
                                    Berkas Bukti Surat / Foto <span className="text-[#C41E1E]">*</span>
                                </label>
                                <p className="text-[11px] text-[#3F463F] mb-2.5">
                                    Unggah foto surat dokter, surat permohonan izin dari orang tua, atau dokumen PDF (maksimal 5 MB).
                                </p>

                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept=".jpg,.jpeg,.png,.pdf"
                                    onChange={handleFileChange}
                                    className="hidden"
                                    id="file-upload"
                                />

                                {!data.bukti ? (
                                    <label
                                        htmlFor="file-upload"
                                        className={`flex flex-col items-center justify-center p-6 sm:p-8 rounded-2xl border-2 border-dashed transition-[border-color,background-color] duration-150 ease-out cursor-pointer text-center ${
                                            errors.bukti
                                                ? 'border-[#C41E1E] bg-[#C41E1E]/5 hover:bg-[#C41E1E]/10'
                                                : 'border-[#006C4A]/45 bg-[#F5F8FF] hover:bg-white hover:border-[#006C4A]'
                                        }`}
                                    >
                                        <div className="w-12 h-12 rounded-xl bg-[#E8EEFF] text-[#006C4A] flex items-center justify-center mb-3 border border-[#C5CEE3]">
                                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                            </svg>
                                        </div>
                                        <span className="text-xs font-bold text-[#111C2D]">
                                            Ketuk untuk Memilih Berkas Foto atau Dokumen
                                        </span>
                                        <span className="text-[11px] text-[#3F463F] mt-1">
                                            Format yang didukung: JPG, JPEG, PNG, atau PDF (maks. 5MB)
                                        </span>
                                    </label>
                                ) : (
                                    <div className="rounded-2xl border border-[#C5CEE3] p-4 bg-[#F5F8FF] space-y-3">
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-3 min-w-0">
                                                <div className="w-10 h-10 rounded-lg bg-[#006C4A] text-white flex items-center justify-center flex-shrink-0">
                                                    {isPdf ? (
                                                        <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                                                            <path d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" />
                                                        </svg>
                                                    ) : (
                                                        <svg className="w-5 h-5 text-[#82F5C1]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                                        </svg>
                                                    )}
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="text-xs font-bold text-[#111C2D] truncate">
                                                        {selectedFileName}
                                                    </p>
                                                    <p className="text-[11px] text-[#3F463F]">
                                                        {selectedFileSize} • Berkas siap dikirim
                                                    </p>
                                                </div>
                                            </div>

                                            <button
                                                type="button"
                                                onClick={handleRemoveFile}
                                                className="px-2.5 py-1 text-xs font-semibold text-[#C41E1E] hover:bg-[#C41E1E]/10 rounded-lg transition-[transform,background-color] duration-150 ease-out motion-safe:enabled:active:scale-[0.96]"
                                            >
                                                Ganti Berkas
                                            </button>
                                        </div>

                                        {/* Image Preview Thumbnail */}
                                        {filePreview && (
                                            <div className="relative mt-2 rounded-lg overflow-hidden max-h-56 bg-[#CFD9F0]/40 flex items-center justify-center">
                                                <img
                                                    src={filePreview}
                                                    alt="Pratinjau Bukti"
                                                    className="w-full h-auto max-h-56 object-contain ui-content-image rounded-lg"
                                                />
                                            </div>
                                        )}
                                    </div>
                                )}

                                {errors.bukti && (
                                    <p className="mt-1.5 text-xs text-[#C41E1E] font-semibold">
                                        {errors.bukti}
                                    </p>
                                )}
                            </div>

                            {/* KETERANGAN TAMBAHAN */}
                            <div>
                                <label className="block text-xs font-extrabold text-[#111C2D] mb-1.5 uppercase tracking-wider">
                                    Catatan / Keterangan Orang Tua (Opsional)
                                </label>
                                <textarea
                                    rows="3"
                                    value={data.keterangan}
                                    onChange={(e) => setData('keterangan', e.target.value)}
                                    placeholder="Contoh: Ananda berobat ke dokter dan disarankan istirahat selama 2 hari..."
                                    className="w-full rounded-lg border border-[#C5CEE3] bg-[#F5F8FF] p-3 text-xs text-[#111C2D] placeholder:text-[#3F463F]/60 focus:bg-white focus:border-[#006C4A] focus:ring-1 focus:ring-[#006C4A] transition-[border-color,background-color] duration-150"
                                    maxLength="500"
                                />
                                {errors.keterangan && (
                                    <p className="mt-1 text-xs text-[#C41E1E] font-semibold">
                                        {errors.keterangan}
                                    </p>
                                )}
                            </div>

                            {/* PRIVACY & SINGLE-USE NOTICE */}
                            <div className="p-3.5 rounded-xl bg-[#F5F8FF] border border-[#C5CEE3] flex items-start gap-2 text-[11px] text-[#3F463F] leading-relaxed">
                                <svg className="w-4 h-4 text-[#006C4A] flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                <span>
                                    Tautan ini bersifat <strong>sekali pakai</strong>. Setelah bukti dikirimkan, tautan akan terkunci dan berkas langsung diverifikasi ke dalam rekapitulasi kehadiran ananda di SMPN 2 Soreang.
                                </span>
                            </div>

                            {/* SUBMIT BUTTON */}
                            <button
                                type="submit"
                                disabled={processing || !data.bukti || (dataSiswa.status === 'A' && !data.alasan_klarifikasi)}
                                className={`w-full py-3.5 ps-3.5 pe-4 rounded-lg font-extrabold text-xs tracking-wide uppercase flex items-center justify-center gap-2 transition-[transform,background-color,box-shadow] duration-150 ease-out shadow-border ${
                                    processing || !data.bukti || (dataSiswa.status === 'A' && !data.alasan_klarifikasi)
                                        ? 'bg-[#C5CEE3] text-[#3F463F] cursor-not-allowed'
                                        : 'bg-[#002114] text-white hover:bg-[#143823] motion-safe:enabled:active:scale-[0.96]'
                                }`}
                            >
                                {processing ? (
                                    <>
                                        <svg className="w-4 h-4 motion-safe:animate-spin text-white" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
                                        </svg>
                                        <span>Mengunggah Berkas Bukti...</span>
                                    </>
                                ) : (
                                    <>
                                        <svg className="w-4 h-4 text-[#82F5C1]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                                        </svg>
                                        <span>Kirim Bukti Kehadiran</span>
                                    </>
                                )}
                            </button>
                        </form>
                    </div>
                )}
            </main>

            {/* FOOTER */}
            <footer className="bg-[#143823] text-[#E8EEFF]/75 border-t border-[#002114] py-4 text-center text-xs">
                <div className="max-w-4xl mx-auto px-4">
                    <p>&copy; {new Date().getFullYear()} SMP Negeri 2 Soreang • Layanan Terpadu Konfirmasi Kehadiran Siswa</p>
                </div>
            </footer>
        </div>
    );
}

