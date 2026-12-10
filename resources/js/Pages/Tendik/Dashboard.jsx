import Modal from '@/Components/Modal';
import TimeInput24 from '@/Components/TimeInput24';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    Calendar,
    CalendarDays,
    CalendarRange,
    Camera,
    CheckCircle2,
    ClipboardList,
    Clock,
    FileText,
    Image as ImageIcon,
    Paperclip,
    Plus,
    Trash2,
    Upload,
    X,
} from 'lucide-react';
import { useEffect, useState } from 'react';

export default function Dashboard({
    tahunAjaranAktif = null,
    absenHariIni = null,
    aturanJam = {},
    logPekanIni = [],
    ringkasanBulanIni = {},
    kegiatanHariIni = [],
    ringkasanKegiatan = {},
    flashStatus = null,
}) {
    const { auth, errors = {} } = usePage().props;
    const user = auth.user;

    const [now, setNow] = useState(() => new Date());
    const [showQuickModal, setShowQuickModal] = useState(false);
    const [previewLampiran, setPreviewLampiran] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    const todayStr = aturanJam.tanggal_hari_ini || new Date().toISOString().slice(0, 10);

    const [form, setForm] = useState({
        tanggal: todayStr,
        waktu_mulai: '',
        waktu_selesai: '',
        judul: '',
        keterangan: '',
        lampiran: null,
    });

    useEffect(() => {
        const timer = setInterval(() => setNow(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    const hour = now.getHours();
    const greeting =
        hour < 11
            ? 'Selamat Pagi'
            : hour < 15
              ? 'Selamat Siang'
              : hour < 18
                ? 'Selamat Sore'
                : 'Selamat Malam';

    const liveClock = now
        .toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false,
        })
        .replace(/\./g, ':');

    const formattedFullDate = now.toLocaleDateString('id-ID', {
        weekday: 'long',
        day: '2-digit',
        month: 'long',
        year: 'numeric',
    });

    const resetQuickForm = () => {
        setForm({
            tanggal: todayStr,
            waktu_mulai: '',
            waktu_selesai: '',
            judul: '',
            keterangan: '',
            lampiran: null,
        });
    };

    const handleQuickSubmit = (e) => {
        e.preventDefault();
        setSubmitting(true);

        router.post(
            route('tendik.kegiatan.store'),
            {
                ...form,
                redirect_to: 'dashboard',
            },
            {
                forceFormData: true,
                preserveScroll: true,
                onSuccess: () => {
                    resetQuickForm();
                    setShowQuickModal(false);
                },
                onFinish: () => setSubmitting(false),
            }
        );
    };

    const handleDeleteKegiatan = (item) => {
        if (!confirm(`Hapus kegiatan "${item.judul}"?`)) return;
        router.delete(route('tendik.kegiatan.destroy', item.id), {
            data: { redirect_to: 'dashboard' },
            preserveScroll: true,
        });
    };

    return (
        <AuthenticatedLayout>
            <Head title="Dashboard Tendik - SiSADA SMPN 2 Soreang" />

            <div className="space-y-6">
                {/* 1. Forest Bento Hero */}
                <section className="relative overflow-hidden rounded-[26px] bg-[#143823] border border-[#002114] p-6 sm:p-7 text-white shadow-border">
                    <div
                        className="absolute inset-0 pointer-events-none opacity-35"
                        style={{
                            backgroundImage:
                                'linear-gradient(to right, rgba(130, 245, 193, 0.07) 1px, transparent 1px), linear-gradient(to bottom, rgba(130, 245, 193, 0.07) 1px, transparent 1px)',
                            backgroundSize: '36px 36px',
                        }}
                    />

                    <div className="relative z-10 flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
                        <div className="max-w-2xl">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#82F5C1] px-3 py-1 text-[11px] font-extrabold text-[#002114]">
                                    Tenaga Kependidikan (Tendik)
                                </span>
                                {tahunAjaranAktif && (
                                    <span className="inline-flex items-center rounded-full bg-[#002114] border border-white/15 px-3 py-1 text-[11px] font-bold text-[#E8EEFF]">
                                        TA {tahunAjaranAktif.nama} | {tahunAjaranAktif.semester}
                                    </span>
                                )}
                            </div>
                            <h1 className="mt-3.5 text-2xl sm:text-[28px] font-extrabold tracking-tight text-white">
                                {greeting}, {user.nama}
                            </h1>
                            <p className="mt-1.5 text-xs sm:text-sm text-[#E8EEFF]/80 leading-relaxed">
                                Lakukan presensi harian melalui kamera live, catat serta unggah bukti kegiatan harian Anda (bisa lebih dari 1 kegiatan per hari), dan cetak rekap harian, mingguan, atau bulanan.
                            </p>
                        </div>

                        <div className="shrink-0 rounded-2xl bg-[#002114] border border-white/15 px-4 py-3 text-left lg:text-right">
                            <div className="text-[11px] font-bold uppercase tracking-wider text-[#82F5C1]">
                                Waktu Server WIB
                            </div>
                            <div className="mt-0.5 font-mono text-lg font-extrabold text-white tabular-nums">
                                {liveClock} WIB
                            </div>
                            <div className="text-[11px] text-[#E8EEFF]/75">{formattedFullDate}</div>
                        </div>
                    </div>

                    <div className="relative z-10 mt-6 pt-5 border-t border-white/10 flex flex-wrap items-center gap-2.5">
                        <Link
                            href={route('absen-harian.index')}
                            className="inline-flex items-center gap-2 rounded-lg bg-[#82F5C1] hover:bg-white text-[#002114] px-4 py-2.5 text-xs font-extrabold transition"
                        >
                            <Camera className="w-4 h-4" />
                            <span>{absenHariIni ? 'Lihat Presensi Hari Ini' : 'Presensi Masuk Sekarang'}</span>
                        </Link>
                        <button
                            type="button"
                            onClick={() => setShowQuickModal(true)}
                            className="inline-flex items-center gap-2 rounded-lg bg-[#002114] hover:bg-[#263147] text-white border border-white/15 px-4 py-2.5 text-xs font-bold transition"
                        >
                            <Plus className="w-4 h-4 text-[#82F5C1]" />
                            <span>Tambah Kegiatan Hari Ini</span>
                        </button>
                        <Link
                            href={route('tendik.rekap.index', { periode: 'harian' })}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white px-3.5 py-2.5 text-xs font-semibold transition"
                        >
                            <Calendar className="w-3.5 h-3.5 text-[#82F5C1]" />
                            <span>Rekap Harian</span>
                        </Link>
                        <Link
                            href={route('tendik.rekap.index', { periode: 'mingguan' })}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white px-3.5 py-2.5 text-xs font-semibold transition"
                        >
                            <CalendarRange className="w-3.5 h-3.5 text-[#82F5C1]" />
                            <span>Rekap Mingguan</span>
                        </Link>
                        <Link
                            href={route('tendik.rekap.index', { periode: 'bulanan' })}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white px-3.5 py-2.5 text-xs font-semibold transition"
                        >
                            <CalendarDays className="w-3.5 h-3.5 text-[#82F5C1]" />
                            <span>Rekap Bulanan</span>
                        </Link>
                    </div>
                </section>

                {flashStatus && (
                    <div className="rounded-2xl border border-[#CBE9DA] bg-[#E6F5EE] px-4 py-3 text-xs font-bold text-[#0E7452] flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>{flashStatus}</span>
                    </div>
                )}

                {/* 2. Four Bento KPI Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                    <div className="rounded-[24px] border border-[#C5CEE3] bg-[#E8EEFF] p-5 shadow-border flex flex-col justify-between">
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[#3F463F]">
                                Presensi Hari Ini
                            </span>
                            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#143823] text-[#82F5C1]">
                                <Clock className="w-4 h-4" />
                            </span>
                        </div>
                        <div className="mt-3">
                            {absenHariIni ? (
                                <>
                                    <div className="text-2xl font-extrabold text-[#111C2D] tabular-nums">
                                        {absenHariIni.jam_masuk}
                                    </div>
                                    <p className="mt-1 text-xs font-semibold text-[#006C4A]">
                                        {absenHariIni.status === 'tepat waktu' ? 'Tepat Waktu' : 'Terlambat'}
                                        {absenHariIni.jam_pulang
                                            ? ` | Pulang ${absenHariIni.jam_pulang}${absenHariIni.is_psw ? ' (PSW)' : ''}`
                                            : ' | Belum Pulang'}
                                    </p>
                                </>
                            ) : (
                                <>
                                    <div className="text-2xl font-extrabold text-[#C41E1E]">Belum Absen</div>
                                    <p className="mt-1 text-xs text-[#3F463F]">
                                        Batas tepat waktu {aturanJam.batas_tepat_waktu || '08:30'} WIB
                                    </p>
                                </>
                            )}
                        </div>
                    </div>

                    <div className="rounded-[24px] border border-[#C5CEE3] bg-[#E8EEFF] p-5 shadow-border flex flex-col justify-between">
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[#3F463F]">
                                Kegiatan Hari Ini
                            </span>
                            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#006C4A] text-white">
                                <ClipboardList className="w-4 h-4" />
                            </span>
                        </div>
                        <div className="mt-3">
                            <div className="text-3xl font-extrabold text-[#111C2D] tabular-nums">
                                {ringkasanKegiatan.hari_ini ?? kegiatanHariIni.length}
                            </div>
                            <p className="mt-1 text-xs text-[#006C4A] font-semibold">
                                Bisa input lebih dari 1 kegiatan/hari
                            </p>
                        </div>
                    </div>

                    <div className="rounded-[24px] border border-[#C5CEE3] bg-[#E8EEFF] p-5 shadow-border flex flex-col justify-between">
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[#3F463F]">
                                Kegiatan Pekan &amp; Bulan
                            </span>
                            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#263147] text-white">
                                <FileText className="w-4 h-4" />
                            </span>
                        </div>
                        <div className="mt-3">
                            <div className="text-3xl font-extrabold text-[#111C2D] tabular-nums">
                                {ringkasanKegiatan.bulan_ini ?? 0}
                            </div>
                            <p className="mt-1 text-xs text-[#3F463F]">
                                {ringkasanKegiatan.pekan_ini ?? 0} pekan ini | {ringkasanKegiatan.berlampiran_bulan_ini ?? 0} berlampiran
                            </p>
                        </div>
                    </div>

                    <div className="rounded-[24px] border border-[#002114] bg-[#143823] text-white p-5 shadow-border flex flex-col justify-between">
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[#82F5C1]">
                                Kehadiran {ringkasanBulanIni.bulan_label || 'Bulan Ini'}
                            </span>
                            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#002114] text-[#82F5C1]">
                                <CheckCircle2 className="w-4 h-4" />
                            </span>
                        </div>
                        <div className="mt-3">
                            <div className="text-3xl font-extrabold text-white tabular-nums">
                                {ringkasanBulanIni.persentase_kehadiran ?? '0.0'}%
                            </div>
                            <p className="mt-1 text-xs text-[#82F5C1]">
                                {ringkasanBulanIni.hadir_tepat_waktu ?? 0} tepat waktu | {ringkasanBulanIni.terlambat ?? 0} terlambat
                            </p>
                        </div>
                    </div>
                </div>

                {/* 3. Main 2-Column Content */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                    {/* Left: Kegiatan Hari Ini (7 cols) */}
                    <section className="lg:col-span-7 rounded-[26px] border border-[#C5CEE3] bg-[#E8EEFF] p-5 sm:p-6 shadow-border space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#C5CEE3]">
                            <div>
                                <h2 className="text-base sm:text-lg font-extrabold text-[#111C2D]">
                                    Daftar Kegiatan Hari Ini ({kegiatanHariIni.length})
                                </h2>
                                <p className="text-xs text-[#3F463F] mt-0.5">
                                    Catatan dan unggahan dokumentasi pekerjaan harian Anda pada {formattedFullDate}.
                                </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                                <button
                                    type="button"
                                    onClick={() => setShowQuickModal(true)}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#002114] hover:bg-[#143823] text-[#82F5C1] px-3.5 py-2 text-xs font-extrabold transition"
                                >
                                    <Plus className="w-3.5 h-3.5" />
                                    <span>Tambah</span>
                                </button>
                                <Link
                                    href={route('tendik.kegiatan.index')}
                                    className="inline-flex items-center rounded-lg border border-[#C5CEE3] bg-[#F5F8FF] hover:bg-white px-3 py-2 text-xs font-bold text-[#111C2D] transition"
                                >
                                    Kelola Semua &rarr;
                                </Link>
                            </div>
                        </div>

                        {kegiatanHariIni.length === 0 ? (
                            <div className="rounded-2xl border border-dashed border-[#C5CEE3] bg-[#F5F8FF] p-8 text-center">
                                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#143823] text-[#82F5C1]">
                                    <Upload className="w-5 h-5" />
                                </div>
                                <p className="mt-3 text-sm font-extrabold text-[#111C2D]">
                                    Belum ada kegiatan dicatat hari ini
                                </p>
                                <p className="mt-1 text-xs text-[#3F463F] max-w-md mx-auto">
                                    Catat setiap tugas atau kegiatan yang Anda kerjakan hari ini beserta keterangannya. Anda bisa mengunggah lebih dari 1 kegiatan per hari.
                                </p>
                                <button
                                    type="button"
                                    onClick={() => setShowQuickModal(true)}
                                    className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#006C4A] hover:bg-[#002114] text-white px-4 py-2 text-xs font-bold transition"
                                >
                                    <Plus className="w-4 h-4" />
                                    <span>Input Kegiatan Pertama Hari Ini</span>
                                </button>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {kegiatanHariIni.map((item, idx) => (
                                    <div
                                        key={item.id}
                                        className="rounded-2xl border border-[#C5CEE3] bg-[#F5F8FF] p-4 space-y-2.5"
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="flex items-start gap-2.5 min-w-0">
                                                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#143823] text-[11px] font-extrabold text-[#82F5C1]">
                                                    {idx + 1}
                                                </span>
                                                <div className="min-w-0">
                                                    <h3 className="text-sm font-extrabold text-[#111C2D] leading-snug">
                                                        {item.judul}
                                                    </h3>
                                                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-[#3F463F]">
                                                        {(item.waktu_mulai || item.waktu_selesai) && (
                                                            <span className="inline-flex items-center gap-1 rounded-md bg-[#E8EEFF] px-2 py-0.5 font-mono font-bold text-[#111C2D]">
                                                                <Clock className="w-3 h-3 text-[#006C4A]" />
                                                                {item.waktu_mulai || '--:--'}
                                                                {item.waktu_selesai ? ` – ${item.waktu_selesai}` : ''} WIB
                                                            </span>
                                                        )}
                                                        {item.created_at_label && (
                                                            <span>Diunggah {item.created_at_label}</span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>

                                            <button
                                                type="button"
                                                onClick={() => handleDeleteKegiatan(item)}
                                                className="rounded-lg p-1.5 text-slate-400 hover:bg-[#FEECEC] hover:text-[#C41E1E] transition"
                                                title="Hapus kegiatan"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>

                                        <p className="text-xs text-[#3F463F] leading-relaxed whitespace-pre-line pl-8">
                                            {item.keterangan}
                                        </p>

                                        {item.lampiran_url && (
                                            <div className="pl-8 pt-1">
                                                {item.is_image ? (
                                                    <button
                                                        type="button"
                                                        onClick={() => setPreviewLampiran(item)}
                                                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBE9DA] bg-[#E6F5EE] px-3 py-1.5 text-[11px] font-bold text-[#0E7452] hover:bg-[#D5EFE2] transition"
                                                    >
                                                        <ImageIcon className="w-3.5 h-3.5" />
                                                        <span>Lihat Foto Lampiran</span>
                                                    </button>
                                                ) : (
                                                    <a
                                                        href={item.lampiran_url}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#C5CEE3] bg-white px-3 py-1.5 text-[11px] font-bold text-[#111C2D] hover:bg-[#E8EEFF] transition"
                                                    >
                                                        <Paperclip className="w-3.5 h-3.5 text-[#006C4A]" />
                                                        <span className="truncate max-w-[220px]">
                                                            {item.lampiran_nama || 'Unduh Lampiran'}
                                                        </span>
                                                    </a>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                ))}

                                <button
                                    type="button"
                                    onClick={() => setShowQuickModal(true)}
                                    className="w-full rounded-xl border border-dashed border-[#006C4A]/40 bg-[#F5F8FF] hover:bg-white py-2.5 text-xs font-extrabold text-[#006C4A] flex items-center justify-center gap-1.5 transition"
                                >
                                    <Plus className="w-4 h-4" />
                                    <span>Tambah Kegiatan Lain untuk Hari Ini</span>
                                </button>
                            </div>
                        )}
                    </section>

                    {/* Right: Presensi & Rekap Shortcuts (5 cols) */}
                    <div className="lg:col-span-5 space-y-5">
                        {/* Pintasan Rekap */}
                        <section className="rounded-[26px] border border-[#C5CEE3] bg-[#E8EEFF] p-5 sm:p-6 shadow-border">
                            <h2 className="text-base font-extrabold text-[#111C2D]">
                                Rekap Presensi &amp; Kegiatan
                            </h2>
                            <p className="text-xs text-[#3F463F] mt-1">
                                Pilih periode rekap dan tanggal untuk melihat laporan resmi lengkap dengan kolom TTD Kepala Sekolah.
                            </p>
                            <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                <Link
                                    href={route('tendik.rekap.index', { periode: 'harian' })}
                                    className="rounded-2xl border border-[#C5CEE3] bg-[#F5F8FF] hover:bg-white p-3.5 transition flex flex-col justify-between"
                                >
                                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#143823] text-[#82F5C1]">
                                        <Calendar className="w-4 h-4" />
                                    </span>
                                    <div className="mt-3">
                                        <div className="text-xs font-extrabold text-[#111C2D]">Harian</div>
                                        <div className="text-[11px] text-[#3F463F]">Pilih 1 tanggal</div>
                                    </div>
                                </Link>
                                <Link
                                    href={route('tendik.rekap.index', { periode: 'mingguan' })}
                                    className="rounded-2xl border border-[#C5CEE3] bg-[#F5F8FF] hover:bg-white p-3.5 transition flex flex-col justify-between"
                                >
                                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#006C4A] text-white">
                                        <CalendarRange className="w-4 h-4" />
                                    </span>
                                    <div className="mt-3">
                                        <div className="text-xs font-extrabold text-[#111C2D]">Mingguan</div>
                                        <div className="text-[11px] text-[#3F463F]">Senin – Minggu</div>
                                    </div>
                                </Link>
                                <Link
                                    href={route('tendik.rekap.index', { periode: 'bulanan' })}
                                    className="rounded-2xl border border-[#C5CEE3] bg-[#F5F8FF] hover:bg-white p-3.5 transition flex flex-col justify-between"
                                >
                                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#263147] text-white">
                                        <CalendarDays className="w-4 h-4" />
                                    </span>
                                    <div className="mt-3">
                                        <div className="text-xs font-extrabold text-[#111C2D]">Bulanan</div>
                                        <div className="text-[11px] text-[#3F463F]">Rekap 1 bulan</div>
                                    </div>
                                </Link>
                            </div>
                        </section>

                        {/* Log Presensi 3 Hari Terakhir */}
                        <section className="rounded-[26px] border border-[#C5CEE3] bg-[#E8EEFF] p-5 sm:p-6 shadow-border">
                            <div className="flex items-center justify-between gap-2 mb-4">
                                <div>
                                    <h2 className="text-base font-extrabold text-[#111C2D]">
                                        Log Presensi Terkini
                                    </h2>
                                    <p className="text-[11px] text-[#3F463F]">
                                        Ringkasan kehadiran 3 hari kerja terakhir
                                    </p>
                                </div>
                                <Link
                                    href={route('absen-harian.index')}
                                    className="text-xs font-bold text-[#006C4A] hover:underline"
                                >
                                    Presensi &rarr;
                                </Link>
                            </div>

                            <div className="space-y-2.5">
                                {logPekanIni.map((item) => (
                                    <div
                                        key={item.tanggal}
                                        className="flex items-center justify-between gap-3 rounded-2xl border border-[#C5CEE3] bg-[#F5F8FF] px-3.5 py-3"
                                    >
                                        <div>
                                            <div className="text-xs font-extrabold text-[#111C2D]">
                                                {item.label}
                                            </div>
                                            <div className="text-[11px] text-[#3F463F]">
                                                {item.status_text}
                                            </div>
                                        </div>
                                        <span
                                            className={`rounded-full px-2.5 py-1 font-mono text-[11px] font-extrabold ${
                                                item.tone === 'emerald'
                                                    ? 'bg-[#82F5C1] text-[#002114]'
                                                    : item.tone === 'amber'
                                                      ? 'bg-amber-100 text-amber-900'
                                                      : 'bg-[#CFD9F0] text-[#111C2D]'
                                            }`}
                                        >
                                            {item.jam}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </section>
                    </div>
                </div>
            </div>

            {/* Quick Add Kegiatan Modal */}
            <Modal show={showQuickModal} onClose={() => !submitting && setShowQuickModal(false)} maxWidth="lg">
                <form onSubmit={handleQuickSubmit} className="p-6 space-y-4">
                    <div className="flex items-start justify-between border-b border-[#E5ECE9] pb-3.5">
                        <div>
                            <h3 className="text-lg font-extrabold text-[#111C2D]">
                                Tambah Kegiatan Harian Tendik
                            </h3>
                            <p className="text-xs text-[#3F463F] mt-0.5">
                                Catat kegiatan beserta keterangan dan unggah dokumentasi (foto/PDF/dokumen).
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setShowQuickModal(false)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#3F463F] mb-1">
                                Tanggal *
                            </label>
                            <input
                                type="date"
                                value={form.tanggal}
                                onChange={(e) => setForm({ ...form, tanggal: e.target.value })}
                                required
                                className="w-full rounded-xl border-[#C5CEE3] bg-[#F5F8FF] text-xs font-semibold text-[#111C2D] focus:border-[#006C4A] focus:bg-white focus:ring-[#006C4A]"
                            />
                            {errors.tanggal && <p className="mt-1 text-[11px] text-[#C41E1E]">{errors.tanggal}</p>}
                        </div>
                        <div>
                            <label
                                htmlFor="quick-waktu-mulai"
                                className="block text-[11px] font-bold uppercase tracking-wider text-[#3F463F] mb-1"
                            >
                                Jam Mulai (24 Jam)
                            </label>
                            <TimeInput24
                                id="quick-waktu-mulai"
                                value={form.waktu_mulai}
                                onChange={(val) => setForm({ ...form, waktu_mulai: val })}
                                ariaLabel="Jam Mulai"
                            />
                            {errors.waktu_mulai && <p className="mt-1 text-[11px] text-[#C41E1E]">{errors.waktu_mulai}</p>}
                        </div>
                        <div>
                            <label
                                htmlFor="quick-waktu-selesai"
                                className="block text-[11px] font-bold uppercase tracking-wider text-[#3F463F] mb-1"
                            >
                                Jam Selesai (24 Jam)
                            </label>
                            <TimeInput24
                                id="quick-waktu-selesai"
                                value={form.waktu_selesai}
                                onChange={(val) => setForm({ ...form, waktu_selesai: val })}
                                ariaLabel="Jam Selesai"
                                placeholder="09.00"
                            />
                            {errors.waktu_selesai && <p className="mt-1 text-[11px] text-[#C41E1E]">{errors.waktu_selesai}</p>}
                        </div>
                    </div>

                    <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-[#3F463F] mb-1">
                            Judul Kegiatan *
                        </label>
                        <input
                            type="text"
                            value={form.judul}
                            onChange={(e) => setForm({ ...form, judul: e.target.value })}
                            placeholder="Contoh: Pengarsipan Surat Masuk & Pembaruan Buku Induk"
                            required
                            className="w-full rounded-xl border-[#C5CEE3] bg-[#F5F8FF] text-xs text-[#111C2D] focus:border-[#006C4A] focus:bg-white focus:ring-[#006C4A]"
                        />
                        {errors.judul && <p className="mt-1 text-[11px] text-[#C41E1E]">{errors.judul}</p>}
                    </div>

                    <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-[#3F463F] mb-1">
                            Informasi Keterangan Kegiatan *
                        </label>
                        <textarea
                            rows={4}
                            value={form.keterangan}
                            onChange={(e) => setForm({ ...form, keterangan: e.target.value })}
                            placeholder="Jelaskan detail kegiatan, hasil pekerjaan, atau catatan penting lainnya..."
                            required
                            className="w-full rounded-xl border-[#C5CEE3] bg-[#F5F8FF] text-xs text-[#111C2D] focus:border-[#006C4A] focus:bg-white focus:ring-[#006C4A]"
                        />
                        {errors.keterangan && <p className="mt-1 text-[11px] text-[#C41E1E]">{errors.keterangan}</p>}
                    </div>

                    <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-[#3F463F] mb-1">
                            Upload Bukti / Dokumentasi (Opsional | JPG, PNG, WEBP, PDF, DOC maks. 5MB)
                        </label>
                        <input
                            type="file"
                            accept=".jpg,.jpeg,.png,.webp,.pdf,.doc,.docx"
                            onChange={(e) => setForm({ ...form, lampiran: e.target.files?.[0] ?? null })}
                            className="w-full rounded-xl border border-dashed border-[#C5CEE3] bg-[#F5F8FF] p-2.5 text-xs text-[#111C2D] file:mr-3 file:rounded-lg file:border-0 file:bg-[#143823] file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-[#82F5C1] hover:file:bg-[#002114]"
                        />
                        {errors.lampiran && <p className="mt-1 text-[11px] text-[#C41E1E]">{errors.lampiran}</p>}
                    </div>

                    <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#E5ECE9]">
                        <button
                            type="button"
                            onClick={() => setShowQuickModal(false)}
                            disabled={submitting}
                            className="rounded-xl border border-[#C5CEE3] bg-white px-4 py-2 text-xs font-bold text-[#3F463F] hover:bg-[#F5F8FF]"
                        >
                            Batal
                        </button>
                        <button
                            type="submit"
                            disabled={submitting}
                            className="rounded-xl bg-[#002114] hover:bg-[#143823] text-[#82F5C1] px-5 py-2 text-xs font-extrabold disabled:opacity-60 transition"
                        >
                            {submitting ? 'Menyimpan...' : 'Simpan Kegiatan'}
                        </button>
                    </div>
                </form>
            </Modal>

            {/* Preview Image Modal */}
            <Modal show={Boolean(previewLampiran)} onClose={() => setPreviewLampiran(null)} maxWidth="lg">
                {previewLampiran && (
                    <div className="p-5 space-y-4">
                        <div className="flex items-start justify-between border-b border-[#E5ECE9] pb-3">
                            <div>
                                <h3 className="text-sm font-extrabold text-[#111C2D]">{previewLampiran.judul}</h3>
                                <p className="text-xs text-[#3F463F] mt-0.5">{previewLampiran.lampiran_nama}</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setPreviewLampiran(null)}
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                        <div className="overflow-hidden rounded-xl bg-slate-950">
                            <img
                                src={previewLampiran.lampiran_url}
                                alt={previewLampiran.judul}
                                className="max-h-[70vh] w-full object-contain"
                            />
                        </div>
                    </div>
                )}
            </Modal>
        </AuthenticatedLayout>
    );
}
