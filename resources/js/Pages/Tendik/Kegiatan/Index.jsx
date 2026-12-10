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
    Clock,
    Edit3,
    Image as ImageIcon,
    Paperclip,
    Plus,
    Trash2,
    Upload,
    X,
} from 'lucide-react';
import { useRef, useState } from 'react';

export default function Index({
    tanggal = '',
    tanggalLabel = '',
    todayStr = '',
    absenTanggalDipilih = null,
    kegiatanList = [],
    riwayatBulanIni = [],
    ringkasanBulan = {},
}) {
    const { errors = {} } = usePage().props;
    const fileInputRef = useRef(null);

    const [selectedDate, setSelectedDate] = useState(tanggal || todayStr);
    const [editingItem, setEditingItem] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [previewLampiran, setPreviewLampiran] = useState(null);
    const [searchRiwayat, setSearchRiwayat] = useState('');

    const [form, setForm] = useState({
        tanggal: tanggal || todayStr,
        waktu_mulai: '',
        waktu_selesai: '',
        judul: '',
        keterangan: '',
        lampiran: null,
        hapus_lampiran: false,
    });

    const handleDateChange = (nextDate) => {
        setSelectedDate(nextDate);
        if (!editingItem) {
            setForm((prev) => ({ ...prev, tanggal: nextDate }));
        }
        router.get(
            route('tendik.kegiatan.index'),
            { tanggal: nextDate },
            { preserveState: true, preserveScroll: true, replace: true }
        );
    };

    const resetForm = (targetDate = selectedDate) => {
        setEditingItem(null);
        setForm({
            tanggal: targetDate || todayStr,
            waktu_mulai: '',
            waktu_selesai: '',
            judul: '',
            keterangan: '',
            lampiran: null,
            hapus_lampiran: false,
        });
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const startEdit = (item) => {
        setEditingItem(item);
        setForm({
            tanggal: item.tanggal || selectedDate,
            waktu_mulai: item.waktu_mulai || '',
            waktu_selesai: item.waktu_selesai || '',
            judul: item.judul || '',
            keterangan: item.keterangan || '',
            lampiran: null,
            hapus_lampiran: false,
        });
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        setSubmitting(true);

        const targetUrl = editingItem
            ? route('tendik.kegiatan.update', editingItem.id)
            : route('tendik.kegiatan.store');

        const payload = {
            tanggal: form.tanggal,
            waktu_mulai: form.waktu_mulai || '',
            waktu_selesai: form.waktu_selesai || '',
            judul: form.judul,
            keterangan: form.keterangan,
            hapus_lampiran: form.hapus_lampiran ? 1 : 0,
            redirect_to: 'index',
        };

        if (form.lampiran) {
            payload.lampiran = form.lampiran;
        }

        router.post(targetUrl, payload, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                setSelectedDate(form.tanggal);
                resetForm(form.tanggal);
            },
            onFinish: () => setSubmitting(false),
        });
    };

    const handleDelete = (item) => {
        if (!confirm(`Hapus kegiatan "${item.judul}"?`)) return;
        router.delete(route('tendik.kegiatan.destroy', item.id), {
            preserveScroll: true,
            onSuccess: () => {
                if (editingItem?.id === item.id) {
                    resetForm(selectedDate);
                }
            },
        });
    };

    const filteredRiwayat = riwayatBulanIni.filter((item) => {
        const q = searchRiwayat.trim().toLowerCase();
        if (!q) return true;
        return (
            item.judul?.toLowerCase().includes(q) ||
            item.keterangan?.toLowerCase().includes(q) ||
            item.tanggal_label?.toLowerCase().includes(q)
        );
    });

    return (
        <AuthenticatedLayout>
            <Head title="Kegiatan Harian Tendik - SiSADA" />

            <div className="space-y-6">
                {/* Standardized Page Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111C2D]">
                            Kegiatan Harian
                        </h1>
                        <p className="text-sm text-[#3F463F] mt-1">
                            Unggah dan catat seluruh kegiatan pekerjaan harian beserta keterangan dan bukti dokumentasi.
                        </p>
                    </div>
                </div>

                {/* 1. Toolbar & Date Selector */}
                <section className="relative overflow-hidden rounded-[26px] bg-[#143823] border border-[#002114] p-6 text-white shadow-border">
                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                        <div className="inline-flex items-center gap-2 rounded-full bg-[#82F5C1] px-3 py-1 text-[11px] font-extrabold text-[#002114] self-start">
                            Jurnal &amp; Unggah Kegiatan Harian Tendik
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <Link
                                href={route('tendik.rekap.index', { periode: 'harian', tanggal: selectedDate })}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-[#82F5C1] hover:bg-white text-[#002114] px-3.5 py-2 text-xs font-extrabold transition"
                            >
                                <Calendar className="w-3.5 h-3.5" />
                                <span>Rekap Harian</span>
                            </Link>
                            <Link
                                href={route('tendik.rekap.index', { periode: 'mingguan', tanggal: selectedDate })}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-[#002114] hover:bg-[#263147] text-white border border-white/15 px-3.5 py-2 text-xs font-bold transition"
                            >
                                <CalendarRange className="w-3.5 h-3.5 text-[#82F5C1]" />
                                <span>Rekap Mingguan</span>
                            </Link>
                            <Link
                                href={route('tendik.rekap.index', { periode: 'bulanan', bulan: (selectedDate || todayStr).slice(0, 7) })}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white px-3.5 py-2 text-xs font-bold transition"
                            >
                                <CalendarDays className="w-3.5 h-3.5 text-[#82F5C1]" />
                                <span>Rekap Bulanan</span>
                            </Link>
                        </div>
                    </div>

                    {/* Date Filter & Attendance Strip */}
                    <div className="mt-5 pt-4 border-t border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2.5">
                            <label htmlFor="kegiatan-filter-tanggal" className="text-xs font-bold text-[#82F5C1]">
                                Pilih Tanggal:
                            </label>
                            <input
                                id="kegiatan-filter-tanggal"
                                type="date"
                                value={selectedDate}
                                onChange={(e) => handleDateChange(e.target.value)}
                                className="rounded-lg border border-white/20 bg-[#002114] px-3 py-1.5 text-xs font-bold text-white focus:border-[#82F5C1] focus:ring-[#82F5C1]"
                            />
                            {selectedDate !== todayStr && (
                                <button
                                    type="button"
                                    onClick={() => handleDateChange(todayStr)}
                                    className="rounded-lg bg-white/10 hover:bg-white/20 px-3 py-1.5 text-xs font-bold text-white transition"
                                >
                                    Kembali ke Hari Ini
                                </button>
                            )}
                            <span className="text-xs font-semibold text-[#E8EEFF]/80">
                                {tanggalLabel}
                            </span>
                        </div>

                        <div className="flex items-center gap-2 text-xs">
                            {absenTanggalDipilih ? (
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#002114] border border-[#82F5C1]/40 px-3 py-1 font-bold text-[#82F5C1]">
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    Presensi: Masuk {absenTanggalDipilih.jam_masuk}
                                    {absenTanggalDipilih.jam_pulang ? ` | Pulang ${absenTanggalDipilih.jam_pulang}` : ''}
                                </span>
                            ) : (
                                <Link
                                    href={route('absen-harian.index')}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 border border-amber-300/40 px-3 py-1 font-bold text-amber-200 hover:bg-amber-400/30 transition"
                                >
                                    <Camera className="w-3.5 h-3.5" />
                                    Belum Presensi pada Tanggal Ini
                                </Link>
                            )}
                        </div>
                    </div>
                </section>

                {/* 2. Monthly KPI Strip */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="rounded-[22px] border border-[#C5CEE3] bg-[#E8EEFF] p-4 shadow-border">
                        <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#3F463F]">
                            Kegiatan Tanggal Dipilih
                        </div>
                        <div className="mt-1.5 text-2xl font-extrabold text-[#111C2D] tabular-nums">
                            {ringkasanBulan.kegiatan_hari_dipilih ?? kegiatanList.length} Kegiatan
                        </div>
                    </div>
                    <div className="rounded-[22px] border border-[#C5CEE3] bg-[#E8EEFF] p-4 shadow-border">
                        <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#3F463F]">
                            Total ({ringkasanBulan.bulan_label || 'Bulan Ini'})
                        </div>
                        <div className="mt-1.5 text-2xl font-extrabold text-[#006C4A] tabular-nums">
                            {ringkasanBulan.total_kegiatan ?? 0} Kegiatan
                        </div>
                    </div>
                    <div className="rounded-[22px] border border-[#C5CEE3] bg-[#E8EEFF] p-4 shadow-border">
                        <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#3F463F]">
                            Hari Aktif Berkegiatan
                        </div>
                        <div className="mt-1.5 text-2xl font-extrabold text-[#111C2D] tabular-nums">
                            {ringkasanBulan.total_hari_aktif ?? 0} Hari
                        </div>
                    </div>
                    <div className="rounded-[22px] border border-[#C5CEE3] bg-[#E8EEFF] p-4 shadow-border">
                        <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#3F463F]">
                            Dengan Lampiran Bukti
                        </div>
                        <div className="mt-1.5 text-2xl font-extrabold text-[#111C2D] tabular-nums">
                            {ringkasanBulan.kegiatan_berlampiran ?? 0} Berkas
                        </div>
                    </div>
                </div>

                {/* 3. Main 2-Column Area: Form Input + Daftar Kegiatan Hari Dipilih */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                    {/* Form Input / Edit (5 cols) */}
                    <section className="lg:col-span-5 rounded-[26px] border border-[#C5CEE3] bg-[#E8EEFF] p-5 sm:p-6 shadow-border">
                        <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#C5CEE3]">
                            <div>
                                <h2 className="text-base font-extrabold text-[#111C2D]">
                                    {editingItem ? 'Ubah Kegiatan Harian' : 'Input / Upload Kegiatan Baru'}
                                </h2>
                                <p className="text-[11px] text-[#3F463F] mt-0.5">
                                    {editingItem
                                        ? `Memperbarui: ${editingItem.judul}`
                                        : 'Tambahkan kegiatan ke-1, ke-2, dst. untuk tanggal terpilih.'}
                                </p>
                            </div>
                            {editingItem && (
                                <button
                                    type="button"
                                    onClick={() => resetForm(selectedDate)}
                                    className="rounded-lg border border-[#C5CEE3] bg-white px-2.5 py-1 text-[11px] font-bold text-[#3F463F] hover:text-[#111C2D]"
                                >
                                    Batal
                                </button>
                            )}
                        </div>

                        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
                            <div>
                                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#3F463F] mb-1">
                                    Tanggal Kegiatan *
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

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label
                                        htmlFor="kegiatan-waktu-mulai"
                                        className="block text-[11px] font-bold uppercase tracking-wider text-[#3F463F] mb-1"
                                    >
                                        Jam Mulai (24 Jam)
                                    </label>
                                    <TimeInput24
                                        id="kegiatan-waktu-mulai"
                                        value={form.waktu_mulai}
                                        onChange={(val) => setForm({ ...form, waktu_mulai: val })}
                                        ariaLabel="Jam Mulai"
                                    />
                                    {errors.waktu_mulai && <p className="mt-1 text-[11px] text-[#C41E1E]">{errors.waktu_mulai}</p>}
                                </div>
                                <div>
                                    <label
                                        htmlFor="kegiatan-waktu-selesai"
                                        className="block text-[11px] font-bold uppercase tracking-wider text-[#3F463F] mb-1"
                                    >
                                        Jam Selesai (24 Jam)
                                    </label>
                                    <TimeInput24
                                        id="kegiatan-waktu-selesai"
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
                                    Nama / Judul Kegiatan *
                                </label>
                                <input
                                    type="text"
                                    value={form.judul}
                                    onChange={(e) => setForm({ ...form, judul: e.target.value })}
                                    placeholder="Contoh: Pelayanan Legalisir Ijazah Alumni"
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
                                    placeholder="Uraikan rincian kegiatan, capaian, atau pihak terkait..."
                                    required
                                    className="w-full rounded-xl border-[#C5CEE3] bg-[#F5F8FF] text-xs text-[#111C2D] focus:border-[#006C4A] focus:bg-white focus:ring-[#006C4A]"
                                />
                                {errors.keterangan && <p className="mt-1 text-[11px] text-[#C41E1E]">{errors.keterangan}</p>}
                            </div>

                            <div>
                                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#3F463F] mb-1">
                                    Upload Dokumentasi / Berkas (Opsional)
                                </label>
                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept=".jpg,.jpeg,.png,.webp,.pdf,.doc,.docx"
                                    onChange={(e) =>
                                        setForm({
                                            ...form,
                                            lampiran: e.target.files?.[0] ?? null,
                                            hapus_lampiran: false,
                                        })
                                    }
                                    className="w-full rounded-xl border border-dashed border-[#C5CEE3] bg-[#F5F8FF] p-2.5 text-xs text-[#111C2D] file:mr-3 file:rounded-lg file:border-0 file:bg-[#143823] file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-[#82F5C1] hover:file:bg-[#002114]"
                                />
                                <p className="mt-1 text-[10.5px] text-[#3F463F]">
                                    Format: JPG, PNG, WEBP, PDF, DOC, DOCX (Maks. 5 MB).
                                </p>

                                {editingItem?.lampiran_url && !form.lampiran && (
                                    <div className="mt-2 flex items-center justify-between rounded-xl border border-[#C5CEE3] bg-white px-3 py-2 text-[11px]">
                                        <span className="truncate font-semibold text-[#111C2D]">
                                            Berkas saat ini: {editingItem.lampiran_nama || 'Lampiran'}
                                        </span>
                                        <label className="inline-flex items-center gap-1.5 text-[#C41E1E] font-bold cursor-pointer shrink-0 ml-2">
                                            <input
                                                type="checkbox"
                                                checked={form.hapus_lampiran}
                                                onChange={(e) =>
                                                    setForm({ ...form, hapus_lampiran: e.target.checked })
                                                }
                                                className="rounded border-[#C5CEE3] text-[#C41E1E] focus:ring-[#C41E1E]"
                                            />
                                            Hapus
                                        </label>
                                    </div>
                                )}
                                {errors.lampiran && <p className="mt-1 text-[11px] text-[#C41E1E]">{errors.lampiran}</p>}
                            </div>

                            <button
                                type="submit"
                                disabled={submitting}
                                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#002114] hover:bg-[#143823] text-[#82F5C1] py-2.5 px-4 text-xs font-extrabold shadow-border disabled:opacity-60 transition"
                            >
                                {editingItem ? <Edit3 className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                                <span>
                                    {submitting
                                        ? 'Menyimpan...'
                                        : editingItem
                                          ? 'Simpan Perubahan Kegiatan'
                                          : 'Simpan & Tambah Kegiatan'}
                                </span>
                            </button>
                        </form>
                    </section>

                    {/* Daftar Kegiatan pada Tanggal Terpilih (7 cols) */}
                    <section className="lg:col-span-7 rounded-[26px] border border-[#C5CEE3] bg-[#E8EEFF] p-5 sm:p-6 shadow-border space-y-4">
                        <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#C5CEE3]">
                            <div>
                                <h2 className="text-base font-extrabold text-[#111C2D]">
                                    Kegiatan Tercatat — {tanggalLabel}
                                </h2>
                                <p className="text-[11px] text-[#3F463F] mt-0.5">
                                    Semua kegiatan yang Anda input pada tanggal ini akan otomatis masuk ke laporan rekap.
                                </p>
                            </div>
                            <span className="rounded-full bg-[#143823] px-3 py-1 text-xs font-extrabold text-[#82F5C1] tabular-nums shrink-0">
                                {kegiatanList.length} Kegiatan
                            </span>
                        </div>

                        {kegiatanList.length === 0 ? (
                            <div className="rounded-2xl border border-dashed border-[#C5CEE3] bg-[#F5F8FF] p-10 text-center">
                                <Upload className="w-8 h-8 mx-auto text-[#006C4A]" />
                                <p className="mt-3 text-sm font-extrabold text-[#111C2D]">
                                    Belum ada kegiatan pada {tanggalLabel}
                                </p>
                                <p className="mt-1 text-xs text-[#3F463F]">
                                    Gunakan formulir di sebelah kiri untuk mengunggah kegiatan pertama Anda pada tanggal ini.
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {kegiatanList.map((item, idx) => (
                                    <article
                                        key={item.id}
                                        className={`rounded-2xl border p-4 transition ${
                                            editingItem?.id === item.id
                                                ? 'border-[#006C4A] bg-white ring-1 ring-[#006C4A]'
                                                : 'border-[#C5CEE3] bg-[#F5F8FF]'
                                        }`}
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="flex items-start gap-2.5 min-w-0">
                                                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#143823] text-xs font-extrabold text-[#82F5C1]">
                                                    #{idx + 1}
                                                </span>
                                                <div className="min-w-0">
                                                    <h3 className="text-sm font-extrabold text-[#111C2D]">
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
                                                            <span>Dicatat pukul {item.created_at_label}</span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-1.5 shrink-0">
                                                <button
                                                    type="button"
                                                    onClick={() => startEdit(item)}
                                                    className="rounded-lg border border-[#C5CEE3] bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#111C2D] hover:border-[#006C4A] hover:text-[#006C4A] transition"
                                                >
                                                    Ubah
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDelete(item)}
                                                    className="rounded-lg bg-[#FFF5F5] px-2.5 py-1.5 text-[11px] font-bold text-[#C41E1E] hover:bg-[#FEECEC] transition"
                                                >
                                                    Hapus
                                                </button>
                                            </div>
                                        </div>

                                        <p className="mt-2.5 pl-9 text-xs text-[#3F463F] leading-relaxed whitespace-pre-line">
                                            {item.keterangan}
                                        </p>

                                        {item.lampiran_url && (
                                            <div className="mt-3 pl-9">
                                                {item.is_image ? (
                                                    <button
                                                        type="button"
                                                        onClick={() => setPreviewLampiran(item)}
                                                        className="group inline-flex items-center gap-2.5 rounded-xl border border-[#CBE9DA] bg-[#E6F5EE] p-1.5 pr-3 text-[11px] font-bold text-[#0E7452] hover:bg-[#D5EFE2] transition"
                                                    >
                                                        <img
                                                            src={item.lampiran_url}
                                                            alt={item.judul}
                                                            className="h-9 w-12 rounded-lg object-cover"
                                                        />
                                                        <span className="inline-flex items-center gap-1">
                                                            <ImageIcon className="w-3.5 h-3.5" />
                                                            Lihat Bukti Foto
                                                        </span>
                                                    </button>
                                                ) : (
                                                    <a
                                                        href={item.lampiran_url}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#C5CEE3] bg-white px-3 py-1.5 text-[11px] font-bold text-[#111C2D] hover:bg-[#E8EEFF] transition"
                                                    >
                                                        <Paperclip className="w-3.5 h-3.5 text-[#006C4A]" />
                                                        <span>{item.lampiran_nama || 'Unduh Berkas Lampiran'}</span>
                                                    </a>
                                                )}
                                            </div>
                                        )}
                                    </article>
                                ))}
                            </div>
                        )}
                    </section>
                </div>

                {/* 4. Riwayat Kegiatan Bulan Ini */}
                <section className="rounded-[26px] border border-[#C5CEE3] bg-[#E8EEFF] overflow-hidden shadow-border">
                    <div className="p-5 sm:p-6 border-b border-[#C5CEE3] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                            <h2 className="text-base font-extrabold text-[#111C2D]">
                                Riwayat Kegiatan — {ringkasanBulan.bulan_label || 'Bulan Ini'} ({filteredRiwayat.length})
                            </h2>
                            <p className="text-xs text-[#3F463F] mt-0.5">
                                Klik tanggal untuk melihat atau menambah kegiatan pada hari tersebut.
                            </p>
                        </div>
                        <input
                            type="text"
                            value={searchRiwayat}
                            onChange={(e) => setSearchRiwayat(e.target.value)}
                            placeholder="Cari judul atau keterangan..."
                            className="w-full sm:w-64 rounded-lg border border-[#C5CEE3] bg-[#F5F8FF] px-3.5 py-2 text-xs text-[#111C2D] focus:border-[#006C4A] focus:bg-white focus:ring-[#006C4A]"
                        />
                    </div>

                    <div className="overflow-x-auto bg-[#F5F8FF]">
                        <table className="min-w-full divide-y divide-[#C5CEE3]/70 text-xs">
                            <thead className="bg-[#E8EEFF] text-[#111C2D] text-[10.5px] font-bold uppercase tracking-wider">
                                <tr>
                                    <th className="px-5 py-3 text-left">Tanggal</th>
                                    <th className="px-4 py-3 text-left">Waktu</th>
                                    <th className="px-4 py-3 text-left">Judul &amp; Keterangan Kegiatan</th>
                                    <th className="px-4 py-3 text-left">Lampiran</th>
                                    <th className="px-5 py-3 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#C5CEE3]/60">
                                {filteredRiwayat.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="px-5 py-10 text-center text-[#3F463F]">
                                            Belum ada riwayat kegiatan tercatat pada bulan ini.
                                        </td>
                                    </tr>
                                ) : (
                                    filteredRiwayat.map((item) => (
                                        <tr key={item.id} className="hover:bg-white transition-colors">
                                            <td className="px-5 py-3 whitespace-nowrap">
                                                <button
                                                    type="button"
                                                    onClick={() => handleDateChange(item.tanggal)}
                                                    className="font-bold text-[#006C4A] hover:underline"
                                                >
                                                    {item.tanggal_label}
                                                </button>
                                            </td>
                                            <td className="px-4 py-3 whitespace-nowrap font-mono text-[11px] text-[#3F463F]">
                                                {item.waktu_mulai
                                                    ? `${item.waktu_mulai}${item.waktu_selesai ? ` – ${item.waktu_selesai}` : ''}`
                                                    : '—'}
                                            </td>
                                            <td className="px-4 py-3 max-w-md">
                                                <div className="font-bold text-[#111C2D]">{item.judul}</div>
                                                <div className="text-[11px] text-[#3F463F] line-clamp-2 mt-0.5">
                                                    {item.keterangan}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 whitespace-nowrap">
                                                {item.lampiran_url ? (
                                                    item.is_image ? (
                                                        <button
                                                            type="button"
                                                            onClick={() => setPreviewLampiran(item)}
                                                            className="inline-flex items-center gap-1 rounded-md bg-[#E6F5EE] px-2.5 py-1 text-[11px] font-bold text-[#0E7452] hover:bg-[#D5EFE2]"
                                                        >
                                                            <ImageIcon className="w-3.5 h-3.5" />
                                                            Foto
                                                        </button>
                                                    ) : (
                                                        <a
                                                            href={item.lampiran_url}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="inline-flex items-center gap-1 rounded-md bg-white border border-[#C5CEE3] px-2.5 py-1 text-[11px] font-bold text-[#111C2D]"
                                                        >
                                                            <Paperclip className="w-3.5 h-3.5" />
                                                            Berkas
                                                        </a>
                                                    )
                                                ) : (
                                                    <span className="text-slate-400">—</span>
                                                )}
                                            </td>
                                            <td className="px-5 py-3 whitespace-nowrap text-right">
                                                <div className="inline-flex items-center gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => startEdit(item)}
                                                        className="rounded-lg border border-[#C5CEE3] bg-white px-2.5 py-1 text-[11px] font-bold text-[#111C2D] hover:text-[#006C4A]"
                                                    >
                                                        Ubah
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDelete(item)}
                                                        className="rounded-lg bg-[#FFF5F5] px-2.5 py-1 text-[11px] font-bold text-[#C41E1E] hover:bg-[#FEECEC]"
                                                    >
                                                        Hapus
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>

            {/* Preview Lampiran Image Modal */}
            <Modal show={Boolean(previewLampiran)} onClose={() => setPreviewLampiran(null)} maxWidth="lg">
                {previewLampiran && (
                    <div className="p-5 space-y-4">
                        <div className="flex items-start justify-between border-b border-[#E5ECE9] pb-3">
                            <div>
                                <h3 className="text-sm font-extrabold text-[#111C2D]">{previewLampiran.judul}</h3>
                                <p className="text-xs text-[#3F463F] mt-0.5">
                                    {previewLampiran.tanggal_label} | {previewLampiran.lampiran_nama}
                                </p>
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
                        <p className="text-xs text-[#3F463F] whitespace-pre-line">{previewLampiran.keterangan}</p>
                    </div>
                )}
            </Modal>
        </AuthenticatedLayout>
    );
}
