import Modal from '@/Components/Modal';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router, usePage } from '@inertiajs/react';
import { AlertCircle, CheckCircle2, Clock, Download, Filter, Printer, Search, UserCheck } from 'lucide-react';
import { useState } from 'react';

function getInitials(nama = '') {
    return nama
        .replace(/[^A-Za-zÀ-ÿ\s]/g, ' ')
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() ?? '')
        .join('') || 'PG';
}

export default function Rekap({
    rows = [],
    kepsek = null,
    ringkasan = {},
    filters = {},
    aturanJam = {},
    tahunAjaranAktif = null,
    flashStatus = null,
}) {
    const { auth } = usePage().props;
    const user = auth.user;
    const isKepsek = user.role === 'kepsek';

    const [tanggal, setTanggal] = useState(filters.tanggal || ringkasan.tanggal || '');
    const [kategori, setKategori] = useState(filters.kategori || 'all');
    const [status, setStatus] = useState(filters.status || 'all');
    const [search, setSearch] = useState(filters.search || '');
    const [selectedSelfie, setSelectedSelfie] = useState(null);
    const [resetFaceTarget, setResetFaceTarget] = useState(null);
    const [resettingFace, setResettingFace] = useState(false);

    const handleConfirmResetFace = () => {
        if (!resetFaceTarget || isKepsek) return;
        setResettingFace(true);

        router.delete(route('absen-harian.reset-face', resetFaceTarget.user_id), {
            data: { tanggal, kategori, status, search },
            preserveScroll: true,
            onFinish: () => {
                setResettingFace(false);
                setResetFaceTarget(null);
            },
        });
    };

    const applyFilters = (next = {}) => {
        const params = {
            tanggal: next.tanggal ?? tanggal,
            kategori: next.kategori ?? kategori,
            status: next.status ?? status,
            search: next.search ?? search,
        };

        router.get(route('absen-harian.rekap'), params, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        applyFilters({ search });
    };

    const handleExportCsv = () => {
        const headers = [
            'Nama Pegawai',
            'NIP / Username',
            'Kategori',
            'Tanggal',
            'Jam Masuk',
            'Jam Pulang',
            'Status',
            'Sumber',
            'Lokasi & Keterangan',
        ];

        const csvRows = rows.map((r) => [
            `"${(r.nama ?? '').replace(/"/g, '""')}"`,
            `"${r.username ?? ''}"`,
            `"${r.jabatan_label ?? ''}"`,
            `"${ringkasan.tanggal ?? ''}"`,
            `"${r.jam_masuk ?? '-'}"`,
            `"${r.jam_pulang ?? '-'}"`,
            `"${
                r.status === 'tepat waktu'
                    ? 'Tepat Waktu'
                    : r.status === 'terlambat'
                      ? 'Terlambat'
                      : 'Belum Absen'
            }"`,
            `"${r.sumber ?? '-'}"`,
            `"${(r.keterangan ?? '').replace(/"/g, '""')}"`,
        ]);

        const csvContent =
            'data:text/csv;charset=utf-8,' +
            [headers.join(','), ...csvRows.map((line) => line.join(','))].join('\n');

        const link = document.createElement('a');
        link.setAttribute('href', encodeURI(csvContent));
        link.setAttribute('download', `rekap-presensi-pegawai-${ringkasan.tanggal || 'harian'}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <AuthenticatedLayout>
            <Head title="Presensi Guru & Staff (Live Camera) - SADA" />

            <div className="space-y-5 print:p-0 print:m-0 print:w-full">
                {/* 1. Forest Bento Emerald Header Banner (Hidden on Print) */}
                <section className="relative overflow-hidden rounded-[26px] bg-[#143823] border border-[#002114] p-6 sm:p-7 text-white shadow-border print:hidden">
                    <div
                        className="absolute inset-0 pointer-events-none opacity-35"
                        style={{
                            backgroundImage:
                                'linear-gradient(to right, rgba(130, 245, 193, 0.07) 1px, transparent 1px), linear-gradient(to bottom, rgba(130, 245, 193, 0.07) 1px, transparent 1px)',
                            backgroundSize: '36px 36px',
                        }}
                    />

                    <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                        <div>
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="inline-flex items-center rounded-full bg-[#82F5C1] px-3 py-1 text-[11px] font-extrabold text-[#002114]">
                                    {isKepsek ? 'Monitoring Eksekutif Read-Only' : 'Rekap Operasional TU'}
                                </span>
                                {tahunAjaranAktif && (
                                    <span className="inline-flex items-center rounded-full bg-[#002114] border border-white/15 px-3 py-1 text-[11px] font-bold text-[#E8EEFF]">
                                        T.A. {tahunAjaranAktif.nama} | {tahunAjaranAktif.semester}
                                    </span>
                                )}
                            </div>
                            <h1 className="mt-3 text-2xl sm:text-[28px] font-extrabold tracking-tight text-white">
                                Rekap Presensi Pegawai
                            </h1>
                            <p className="mt-1 text-xs sm:text-sm text-[#E8EEFF]/80 max-w-2xl">
                                Rekap kehadiran berbasis kamera live untuk Guru, Tendik, dan Guru Piket (Tepat waktu &le; {aturanJam.batas_tepat_waktu || '08:30'} WIB | Pulang {aturanJam.jam_pulang || '15:30'} WIB).
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
                            <button
                                type="button"
                                onClick={handleExportCsv}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white px-3.5 py-2.5 text-xs font-bold transition"
                            >
                                <Download className="w-4 h-4 text-[#82F5C1]" />
                                <span>Unduh CSV</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => window.print()}
                                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#82F5C1] hover:bg-white text-[#002114] text-xs font-extrabold transition-[transform,background-color] duration-150 ease-out motion-safe:enabled:active:scale-[0.96] shadow-border"
                            >
                                <Printer className="w-4 h-4" />
                                <span>Cetak Laporan / PDF</span>
                            </button>
                        </div>
                    </div>
                </section>

                {flashStatus && (
                    <div className="rounded-xl border border-[#CBE9DA] bg-[#E6F5EE] px-4 py-3 text-xs font-bold text-[#0E7452] flex items-center gap-2 print:hidden">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>{flashStatus}</span>
                    </div>
                )}

                {/* 2. Kartu Filter Parameter Rekap */}
                <section className="bg-[#E8EEFF] border border-[#C5CEE3] rounded-[26px] p-5 sm:p-6 shadow-border space-y-4 print:hidden">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                            <Filter className="w-5 h-5 text-[#006C4A]" />
                            <h2 className="font-extrabold text-sm tracking-wide uppercase text-[#111C2D]">
                                Filter Parameter Rekap
                            </h2>
                        </div>

                        {/* Category Tabs */}
                        <div className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-[#CFD9F0]/75 border border-[#C5CEE3] p-1 text-xs self-start md:self-auto">
                            {[
                                { key: 'all', label: 'Semua Pegawai' },
                                { key: 'guru', label: 'Guru Pengajar' },
                                { key: 'tendik', label: 'Tenaga Kependidikan' },
                                { key: 'guru_piket', label: 'Guru Piket' },
                            ].map((tab) => (
                                <button
                                    key={tab.key}
                                    type="button"
                                    onClick={() => {
                                        setKategori(tab.key);
                                        applyFilters({ kategori: tab.key });
                                    }}
                                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                                        kategori === tab.key
                                            ? 'bg-[#002114] text-[#82F5C1] shadow-2xs'
                                            : 'text-[#3F463F] hover:text-[#111C2D] hover:bg-white/60'
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end pt-2 border-t border-[#C5CEE3]/70">
                        <div>
                            <label htmlFor="rekap-pegawai-tanggal" className="block text-[11px] font-bold text-[#3F463F] mb-1.5 uppercase tracking-wider">
                                Tanggal Presensi
                            </label>
                            <input
                                id="rekap-pegawai-tanggal"
                                type="date"
                                value={tanggal}
                                onChange={(e) => {
                                    setTanggal(e.target.value);
                                    applyFilters({ tanggal: e.target.value });
                                }}
                                className="w-full bg-[#F5F8FF] border border-[#C5CEE3] focus:border-[#006C4A] focus:bg-white focus:ring-[#006C4A] rounded-lg px-3.5 py-2.5 text-xs text-[#111C2D] font-semibold transition-colors"
                            />
                        </div>

                        <div>
                            <label htmlFor="rekap-pegawai-status" className="block text-[11px] font-bold text-[#3F463F] mb-1.5 uppercase tracking-wider">
                                Status Kehadiran
                            </label>
                            <select
                                id="rekap-pegawai-status"
                                value={status}
                                onChange={(e) => {
                                    setStatus(e.target.value);
                                    applyFilters({ status: e.target.value });
                                }}
                                className="w-full bg-[#F5F8FF] border border-[#C5CEE3] focus:border-[#006C4A] focus:bg-white focus:ring-[#006C4A] rounded-lg px-3.5 py-2.5 text-xs text-[#111C2D] font-semibold transition-colors"
                            >
                                <option value="all">Semua Status</option>
                                <option value="tepat waktu">Tepat Waktu</option>
                                <option value="terlambat">Terlambat</option>
                                <option value="belum_absen">Belum Absen</option>
                            </select>
                        </div>

                        <div>
                            <label htmlFor="rekap-pegawai-search" className="block text-[11px] font-bold text-[#3F463F] mb-1.5 uppercase tracking-wider">
                                Cari Nama / NIP
                            </label>
                            <div className="relative">
                                <Search className="w-4 h-4 text-[#3F463F] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                                <input
                                    id="rekap-pegawai-search"
                                    type="text"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Cari nama atau NIP..."
                                    className="w-full bg-[#F5F8FF] border border-[#C5CEE3] focus:border-[#006C4A] focus:bg-white focus:ring-[#006C4A] rounded-lg pl-9 pr-3.5 py-2.5 text-xs text-[#111C2D] placeholder:text-[#3F463F]/65 transition-colors"
                                />
                            </div>
                        </div>

                        <div>
                            <button
                                type="submit"
                                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#002114] hover:bg-[#143823] text-white text-xs font-bold transition-[transform,background-color] duration-150 ease-out motion-safe:enabled:active:scale-[0.96] shadow-border"
                            >
                                <Filter className="w-4 h-4 text-[#82F5C1]" />
                                Terapkan Filter
                            </button>
                        </div>
                    </form>
                </section>

                {/* 3. Bento KPI Stat Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 print:grid-cols-4 print:gap-2">
                    <div className="bg-[#E8EEFF] border border-[#C5CEE3] rounded-[24px] p-5 flex flex-col justify-between shadow-border print:bg-white print:border-black print:rounded-lg print:p-2.5">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-[#143823] uppercase tracking-wider print:text-black">Hadir Tepat Waktu</span>
                            <div className="w-8 h-8 rounded-full bg-[#143823] text-[#82F5C1] flex items-center justify-center print:hidden">
                                <CheckCircle2 className="w-4 h-4" />
                            </div>
                        </div>
                        <div className="mt-3 print:mt-1 tabular-nums">
                            <span className="text-2xl font-extrabold text-[#111C2D] print:text-base print:text-black">
                                {ringkasan.tepat_waktu ?? 0}
                            </span>
                            <span className="text-xs text-[#3F463F] ml-1.5 font-medium print:text-[10px] print:text-black">pegawai</span>
                        </div>
                        <p className="mt-1 text-[11px] text-[#3F463F] print:text-black">
                            Masuk &le; {aturanJam.batas_tepat_waktu || '08:30'} WIB
                        </p>
                    </div>

                    <div className="bg-[#E8EEFF] border border-[#C5CEE3] rounded-[24px] p-5 flex flex-col justify-between shadow-border print:bg-white print:border-black print:rounded-lg print:p-2.5">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-[#B45309] uppercase tracking-wider print:text-black">Terlambat Masuk</span>
                            <div className="w-8 h-8 rounded-full bg-amber-600 text-white flex items-center justify-center print:hidden">
                                <Clock className="w-4 h-4" />
                            </div>
                        </div>
                        <div className="mt-3 print:mt-1 tabular-nums">
                            <span className="text-2xl font-extrabold text-[#111C2D] print:text-base print:text-black">
                                {ringkasan.terlambat ?? 0}
                            </span>
                            <span className="text-xs text-[#3F463F] ml-1.5 font-medium print:text-[10px] print:text-black">pegawai</span>
                        </div>
                        <p className="mt-1 text-[11px] text-[#3F463F] print:text-black">
                            Masuk &gt; {aturanJam.batas_tepat_waktu || '08:30'} WIB
                        </p>
                    </div>

                    <div className="bg-[#E8EEFF] border border-[#C5CEE3] rounded-[24px] p-5 flex flex-col justify-between shadow-border print:bg-white print:border-black print:rounded-lg print:p-2.5">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-[#C41E1E] uppercase tracking-wider print:text-black">Belum Presensi</span>
                            <div className="w-8 h-8 rounded-full bg-[#C41E1E] text-white flex items-center justify-center print:hidden">
                                <AlertCircle className="w-4 h-4" />
                            </div>
                        </div>
                        <div className="mt-3 print:mt-1 tabular-nums">
                            <span className="text-2xl font-extrabold text-[#C41E1E] print:text-base print:text-black">
                                {ringkasan.belum_absen ?? 0}
                            </span>
                            <span className="text-xs text-[#3F463F] ml-1.5 font-medium print:text-[10px] print:text-black">pegawai</span>
                        </div>
                        <p className="mt-1 text-[11px] text-[#3F463F] print:text-black">
                            {ringkasan.tanggal_label}
                        </p>
                    </div>

                    <div className="bg-[#143823] text-white border border-[#002114] rounded-[24px] p-5 flex flex-col justify-between shadow-border print:bg-white print:text-black print:border-black print:rounded-lg print:p-2.5">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-[#82F5C1] uppercase tracking-wider print:text-black">Total Hadir</span>
                            <div className="w-8 h-8 rounded-full bg-[#002114] text-[#82F5C1] flex items-center justify-center print:hidden">
                                <UserCheck className="w-4 h-4" />
                            </div>
                        </div>
                        <div className="mt-3 print:mt-1 tabular-nums">
                            <span className="text-2xl font-extrabold text-white print:text-base print:text-black">
                                {ringkasan.persentase_hadir ?? '0.0'}%
                            </span>
                            <span className="text-xs text-[#82F5C1] ml-1.5 font-medium print:text-[10px] print:text-black">
                                ({ringkasan.total_hadir ?? 0}/{ringkasan.total_wajib_absen ?? 0})
                            </span>
                        </div>
                        <p className="mt-1 text-[11px] text-[#E8EEFF]/80 print:text-black">
                            {ringkasan.sudah_pulang ?? 0} Pulang | {ringkasan.wajah_terdaftar ?? 0} Face ID
                        </p>
                    </div>
                </div>

                {/* 4. Tabel Rekapitulasi Pegawai */}
                <section className="bg-[#E8EEFF] border border-[#C5CEE3] rounded-[26px] overflow-hidden shadow-border print:bg-white print:border-black print:rounded-none print:shadow-none">
                    <div className="p-5 sm:p-6 border-b border-[#C5CEE3] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 print:hidden">
                        <div>
                            <h2 className="font-extrabold text-base text-[#111C2D]">
                                Daftar Presensi Pegawai ({rows.length} Baris)
                            </h2>
                            <p className="text-xs text-[#3F463F] mt-0.5">
                                Menampilkan catatan presensi harian berbasis kamera live pada {ringkasan.tanggal_label || 'tanggal terpilih'}.
                            </p>
                        </div>
                        <span className="rounded-full bg-[#143823] px-3 py-1 text-xs font-extrabold text-[#82F5C1] self-start sm:self-auto">
                            {ringkasan.total_hadir ?? 0} / {ringkasan.total_wajib_absen ?? 0} Hadir
                        </span>
                    </div>

                    <div className="overflow-x-auto print:overflow-visible bg-[#F5F8FF] print:bg-white">
                        <table className="w-full text-left text-xs text-[#3F463F] print:text-black print:text-[11px] print:border-collapse">
                            <thead className="bg-[#E8EEFF] text-[#111C2D] text-[11px] font-bold uppercase tracking-wider border-b border-[#C5CEE3] print:bg-gray-100 print:text-black print:border-black">
                                <tr>
                                    <th className="py-3.5 px-4">Pegawai &amp; NIP</th>
                                    <th className="py-3.5 px-3">Kategori</th>
                                    <th className="py-3.5 px-3">Jam Masuk</th>
                                    <th className="py-3.5 px-3">Jam Pulang</th>
                                    <th className="py-3.5 px-3">Status</th>
                                    <th className="py-3.5 px-3">Lokasi &amp; Sumber</th>
                                    <th className="py-3.5 px-4 text-right">Bukti Kamera</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#C5CEE3]/60 print:divide-black">
                                {rows.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="py-12 text-center text-xs text-slate-400">
                                            Tidak ada data pegawai yang cocok dengan filter pencarian.
                                        </td>
                                    </tr>
                                ) : (
                                    rows.map((row) => (
                                        <tr key={row.user_id} className="hover:bg-[#FAFDFB] transition">
                                            <td className="py-3.5 pl-4 pr-3">
                                                <div className="flex items-center gap-3">
                                                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#E6F5EE] text-[11px] font-extrabold text-[#0E7452]">
                                                        {getInitials(row.nama)}
                                                    </span>
                                                    <div>
                                                        <div className="text-xs font-bold text-slate-900">
                                                            {row.nama}
                                                        </div>
                                                        <div className="font-mono text-[10.5px] text-slate-400">
                                                            NIP: {row.username}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="py-3.5 px-3 text-xs font-semibold text-slate-700 whitespace-nowrap">
                                                <div>{row.jabatan_label}</div>
                                                <span
                                                    className={`mt-1 inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[9.5px] font-bold ${
                                                        row.face_registered
                                                            ? 'bg-[#E6F5EE] text-[#0E7452]'
                                                            : 'bg-slate-100 text-slate-500'
                                                    }`}
                                                >
                                                    {row.face_registered
                                                        ? '🔒 Face ID Aktif'
                                                        : 'Belum Daftar Wajah'}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-3 font-mono text-xs font-bold text-slate-900 whitespace-nowrap">
                                                {row.jam_masuk}
                                            </td>
                                            <td className="py-3.5 px-3 font-mono text-xs text-slate-600 whitespace-nowrap">
                                                <div className="flex items-center gap-1.5">
                                                    <span>{row.jam_pulang ?? '-'}</span>
                                                    {row.is_psw && (
                                                        <span className="inline-flex items-center rounded bg-amber-100 px-1.5 py-0.5 font-sans text-[10px] font-bold text-amber-900" title="Pulang Sebelum Waktunya">
                                                            PSW
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="py-3.5 px-3 whitespace-nowrap">
                                                {row.status === 'tepat waktu' ? (
                                                    <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F5EE] px-2.5 py-1 text-[10.5px] font-bold text-[#0E7452]">
                                                        <span>✓</span>
                                                        <span>Tepat Waktu</span>
                                                    </span>
                                                ) : row.status === 'terlambat' ? (
                                                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3E2] px-2.5 py-1 text-[10.5px] font-bold text-[#B45309]">
                                                        <span>⚠</span>
                                                        <span>Terlambat</span>
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FEECEC] px-2.5 py-1 text-[10.5px] font-bold text-[#DC2626]">
                                                        <span>Belum Absen</span>
                                                    </span>
                                                )}
                                            </td>
                                            <td className="py-3.5 px-3 text-xs text-slate-600">
                                                <div className="flex items-center gap-2">
                                                    {row.sudah_absen && (
                                                        <span className="rounded bg-[#0F382A] px-1.5 py-0.5 font-mono text-[9.5px] font-bold uppercase text-[#8CE9BE] shrink-0">
                                                            {row.sumber || 'LIVE'}
                                                        </span>
                                                    )}
                                                    <span className="truncate max-w-[230px]">
                                                        {row.keterangan}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="py-3.5 pl-3 pr-4 text-right whitespace-nowrap">
                                                <div className="inline-flex items-center justify-end gap-1.5">
                                                    {row.foto_url ? (
                                                        <button
                                                            type="button"
                                                            onClick={() => setSelectedSelfie(row)}
                                                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#EFF6F3] px-3 py-1.5 text-[11px] font-bold text-[#0E7452] hover:bg-[#DFEFE8] transition"
                                                        >
                                                            Lihat Selfie
                                                        </button>
                                                    ) : !isKepsek && row.no_wa ? (
                                                        <a
                                                            href={`https://wa.me/${row.no_wa}`}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="inline-flex items-center gap-1 rounded-lg border border-[#E5ECE9] bg-white px-2.5 py-1 text-[10.5px] font-bold text-slate-600 hover:bg-[#F6F9F8] transition"
                                                        >
                                                            Konfirmasi WA
                                                        </a>
                                                    ) : isKepsek || !row.face_registered ? (
                                                        <span className="text-xs text-slate-300">-</span>
                                                    ) : null}

                                                    {!isKepsek && row.face_registered && (
                                                        <button
                                                            type="button"
                                                            onClick={() => setResetFaceTarget(row)}
                                                            className="inline-flex items-center gap-1 rounded-lg border border-[#FAD4D4] bg-[#FFF8F8] px-2.5 py-1.5 text-[10.5px] font-bold text-[#DC2626] hover:bg-[#FEECEC] transition"
                                                            title="Reset Kunci Biometrik Wajah (Hanya Admin)"
                                                        >
                                                            Reset Wajah
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    <div className="px-5 py-4 border-t border-[#C5CEE3] bg-[#E8EEFF]/50 flex flex-wrap items-center justify-between gap-2 text-xs text-[#3F463F] print:hidden">
                        <span>
                            Menampilkan <strong className="text-[#111C2D]">{rows.length}</strong> dari{' '}
                            <strong className="text-[#111C2D]">
                                {ringkasan.total_wajib_absen ?? 0}
                            </strong>{' '}
                            pegawai wajib presensi (Admin &amp; Kepala Sekolah dikecualikan).
                        </span>
                        <span className="font-bold text-[#006C4A]">
                            {ringkasan.tanggal_label}
                        </span>
                    </div>
                </section>

                {/* Kolom TTD Kepala Sekolah (Muncul saat Print / PDF) */}
                <div className="hidden print:block mt-8 pt-4">
                    <div className="flex justify-end px-8 text-xs text-black">
                        <div className="text-center w-64">
                            <p>Soreang, {ringkasan.tanggal_label || ringkasan.tanggal}</p>
                            <p>Mengetahui,</p>
                            <p className="font-bold">Kepala SMPN 2 Soreang</p>
                            <div className="h-20" />
                            <p className="font-bold underline">
                                {kepsek?.nama || 'Kepala Sekolah SMPN 2 Soreang'}
                            </p>
                            <p className="font-mono text-[11px]">
                                NIP / NIM. {kepsek?.username || '—'}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Selfie Modal */}
            <Modal
                show={Boolean(selectedSelfie)}
                onClose={() => setSelectedSelfie(null)}
                maxWidth="md"
            >
                {selectedSelfie && (
                    <div className="p-5 sm:p-6">
                        <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#EDF2F0]">
                            <div>
                                <h3 className="font-serif text-lg font-bold text-slate-900">
                                    Bukti Tangkapan Kamera Live
                                </h3>
                                <p className="text-xs text-slate-500 mt-0.5">
                                    {selectedSelfie.nama} | NIP: {selectedSelfie.username} (
                                    {selectedSelfie.jabatan_label})
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedSelfie(null)}
                                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                            >
                                ✕
                            </button>
                        </div>

                        <div className="mt-4 overflow-hidden rounded-2xl bg-[#0A221A] aspect-[4/3] relative">
                            <img
                                src={selectedSelfie.foto_url}
                                alt={`Selfie ${selectedSelfie.nama}`}
                                className="h-full w-full object-cover ui-content-image"
                            />
                            <div className="absolute inset-x-3 bottom-3 rounded-xl border border-white/15 bg-[#0A241B]/80 px-3 py-2 text-white backdrop-blur-xs text-[11px] font-mono">
                                {selectedSelfie.keterangan}
                            </div>
                        </div>

                        <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-[#F6F9F8] p-3.5 text-xs">
                            <div>
                                <span className="block text-[10px] font-bold uppercase text-slate-400">
                                    WAKTU MASUK SERVER
                                </span>
                                <span className="mt-0.5 block font-mono font-bold text-slate-900">
                                    {selectedSelfie.jam_masuk_full}
                                </span>
                            </div>
                            <div>
                                <span className="block text-[10px] font-bold uppercase text-slate-400">
                                    JAM PULANG
                                </span>
                                <span className="mt-0.5 block font-mono font-bold text-slate-900">
                                    {selectedSelfie.jam_pulang ?? 'Belum Pulang'}
                                </span>
                            </div>
                            <div>
                                <span className="block text-[10px] font-bold uppercase text-slate-400">
                                    SUMBER & IP PERANGKAT
                                </span>
                                <span className="mt-0.5 block font-mono text-slate-700">
                                    {(selectedSelfie.sumber || 'live').toUpperCase()} |{' '}
                                    {selectedSelfie.ip_address || '-'}
                                </span>
                            </div>
                            <div>
                                <span className="block text-[10px] font-bold uppercase text-slate-400">
                                    STATUS KEHADIRAN
                                </span>
                                <span className="mt-0.5 block font-bold text-[#0E7452]">
                                    {selectedSelfie.status === 'tepat waktu'
                                        ? 'Tepat Waktu'
                                        : 'Terlambat'}
                                </span>
                            </div>
                        </div>
                    </div>
                )}
            </Modal>

            {/* Admin-Only Reset Face Biometric Modal */}
            <Modal
                show={Boolean(resetFaceTarget) && !isKepsek}
                onClose={() => !resettingFace && setResetFaceTarget(null)}
                maxWidth="sm"
            >
                {resetFaceTarget && (
                    <div className="p-5 sm:p-6">
                        <h3 className="font-serif text-lg font-bold text-slate-900">
                            Reset Data Biometrik Wajah
                        </h3>
                        <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                            Apakah Anda yakin ingin menghapus kunci Face Recognition untuk{' '}
                            <strong className="text-slate-900">{resetFaceTarget.nama}</strong> (NIP:{' '}
                            {resetFaceTarget.username})? Setelah di-reset, pegawai ini dapat mendaftarkan wajah baru melalui kamera live.
                        </p>

                        <div className="mt-5 flex items-center justify-end gap-2.5">
                            <button
                                type="button"
                                onClick={() => setResetFaceTarget(null)}
                                disabled={resettingFace}
                                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                            >
                                Batal
                            </button>
                            <button
                                type="button"
                                onClick={handleConfirmResetFace}
                                disabled={resettingFace}
                                className="rounded-xl bg-[#DC2626] px-4 py-2 text-xs font-bold text-white hover:bg-[#B91C1C] disabled:opacity-60"
                            >
                                {resettingFace ? 'Mereset...' : 'Ya, Reset Wajah'}
                            </button>
                        </div>
                    </div>
                )}
            </Modal>
        </AuthenticatedLayout>
    );
}
