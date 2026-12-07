import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { CheckCircle2, Clock, Link2, MessageSquareText, RotateCw, Search, XCircle } from 'lucide-react';
import { useState } from 'react';

const STATUS_BADGE = {
    terkirim: 'bg-[#82F5C1]/50 text-[#002114] border border-[#006C4A]/30',
    antrian: 'bg-amber-100 text-amber-800 border border-amber-300',
    gagal: 'bg-[#C41E1E]/10 text-[#C41E1E] border border-[#C41E1E]/30',
};

const JENIS_BADGE = {
    alfa: 'bg-[#C41E1E]/10 text-[#C41E1E]',
    sakit: 'bg-amber-100 text-amber-800',
    izin: 'bg-[#CFD9F0] text-[#111C2D]',
};

export default function Index({ logs, stats, filters, waEnabled = false }) {
    const { flash } = usePage().props;
    const [search, setSearch] = useState(filters?.search ?? '');
    const [status, setStatus] = useState(filters?.status ?? 'all');
    const [tanggal, setTanggal] = useState(filters?.tanggal ?? '');
    const [retryingId, setRetryingId] = useState(null);

    const applyFilters = (next = {}) => {
        router.get(
            route('admin.notifikasi-wa.index'),
            {
                search: next.search ?? search,
                status: next.status ?? status,
                tanggal: next.tanggal ?? tanggal,
            },
            { preserveState: true, replace: true }
        );
    };

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        applyFilters({ search });
    };

    const handleReset = () => {
        setSearch('');
        setStatus('all');
        setTanggal('');
        router.get(route('admin.notifikasi-wa.index'));
    };

    const handleRetry = (logId) => {
        setRetryingId(logId);
        router.post(
            route('admin.notifikasi-wa.retry', logId),
            {},
            {
                preserveScroll: true,
                onFinish: () => setRetryingId(null),
            }
        );
    };

    const rows = logs?.data ?? [];

    return (
        <AuthenticatedLayout header="Log Notifikasi WhatsApp">
            <Head title="Log Notifikasi WhatsApp - SiSADA" />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111C2D] tracking-tight">
                            Log Notifikasi WhatsApp
                        </h1>
                        <p className="text-xs sm:text-sm text-[#3F463F] mt-1">
                            Riwayat pengiriman blast WhatsApp (Fonnte) ke orang tua/wali murid dan fitur kirim ulang.
                        </p>
                    </div>
                </div>

                {/* Banner WA Nonaktif */}
                {!waEnabled && (
                    <div className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900">
                        Fitur pengiriman WhatsApp blast otomatis sedang dinonaktifkan sementara (`FONNTE_ENABLED=false`) hingga ada persetujuan Kepala Sekolah.
                    </div>
                )}

                {/* Flash alerts */}
                {flash?.success && (
                    <div className="rounded-xl border border-[#006C4A]/30 bg-[#82F5C1]/30 px-4 py-3 text-xs font-bold text-[#002114]">
                        {flash.success}
                    </div>
                )}
                {flash?.error && (
                    <div className="rounded-xl border border-[#C41E1E]/30 bg-[#C41E1E]/10 px-4 py-3 text-xs font-bold text-[#C41E1E]">
                        {flash.error}
                    </div>
                )}

                {/* 4 Metric Summary Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="rounded-[24px] bg-[#E8EEFF] border border-[#C5CEE3] p-5 shadow-border flex items-center gap-3.5">
                        <div className="w-11 h-11 rounded-xl bg-[#143823] text-[#82F5C1] flex items-center justify-center shrink-0">
                            <MessageSquareText className="w-5 h-5" />
                        </div>
                        <div>
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[#3F463F] block">
                                Total Log
                            </span>
                            <span className="text-2xl font-extrabold text-[#111C2D] tabular-nums">
                                {stats?.total ?? 0}
                            </span>
                        </div>
                    </div>

                    <div className="rounded-[24px] bg-[#E8EEFF] border border-[#C5CEE3] p-5 shadow-border flex items-center gap-3.5">
                        <div className="w-11 h-11 rounded-xl bg-[#006C4A] text-white flex items-center justify-center shrink-0">
                            <CheckCircle2 className="w-5 h-5" />
                        </div>
                        <div>
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[#006C4A] block">
                                Terkirim
                            </span>
                            <span className="text-2xl font-extrabold text-[#111C2D] tabular-nums">
                                {stats?.terkirim ?? 0}
                            </span>
                        </div>
                    </div>

                    <div className="rounded-[24px] bg-[#E8EEFF] border border-[#C5CEE3] p-5 shadow-border flex items-center gap-3.5">
                        <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                            <Clock className="w-5 h-5" />
                        </div>
                        <div>
                            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800 block">
                                Pending / Antrian
                            </span>
                            <span className="text-2xl font-extrabold text-[#111C2D] tabular-nums">
                                {stats?.pending ?? 0}
                            </span>
                        </div>
                    </div>

                    <div className="rounded-[24px] bg-[#E8EEFF] border border-[#C5CEE3] p-5 shadow-border flex items-center gap-3.5">
                        <div className="w-11 h-11 rounded-xl bg-[#C41E1E]/15 text-[#C41E1E] flex items-center justify-center shrink-0">
                            <XCircle className="w-5 h-5" />
                        </div>
                        <div>
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[#C41E1E] block">
                                Gagal
                            </span>
                            <span className="text-2xl font-extrabold text-[#111C2D] tabular-nums">
                                {stats?.gagal ?? 0}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Filter Bar + Table */}
                <div className="rounded-[24px] bg-[#E8EEFF] border border-[#C5CEE3] shadow-border overflow-hidden">
                    <div className="p-4 sm:p-5 border-b border-[#C5CEE3] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
                            <div className="relative flex-1 max-w-sm">
                                <Search className="w-4 h-4 text-[#3F463F] absolute left-3 top-1/2 -translate-y-1/2" />
                                <input
                                    type="text"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Search siswa, NIS, atau No. WA..."
                                    className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#C5CEE3] bg-[#F5F8FF] text-xs text-[#111C2D] focus:bg-white focus:border-[#006C4A] focus:ring-[#006C4A]"
                                />
                            </div>
                            <button
                                type="submit"
                                className="px-4 py-2 rounded-lg bg-[#002114] text-white text-xs font-semibold hover:bg-[#143823] transition"
                            >
                                Cari
                            </button>
                        </form>

                        <div className="flex flex-wrap items-center gap-2.5">
                            <select
                                value={status}
                                onChange={(e) => {
                                    setStatus(e.target.value);
                                    applyFilters({ status: e.target.value });
                                }}
                                className="rounded-lg border border-[#C5CEE3] bg-[#F5F8FF] px-3 py-2 text-xs font-semibold text-[#111C2D] focus:border-[#006C4A] focus:ring-[#006C4A]"
                            >
                                <option value="all">Semua Status</option>
                                <option value="terkirim">Terkirim</option>
                                <option value="antrian">Pending / Antrian</option>
                                <option value="gagal">Gagal</option>
                            </select>

                            <input
                                type="date"
                                value={tanggal}
                                onChange={(e) => {
                                    setTanggal(e.target.value);
                                    applyFilters({ tanggal: e.target.value });
                                }}
                                className="rounded-lg border border-[#C5CEE3] bg-[#F5F8FF] px-3 py-2 text-xs font-semibold text-[#111C2D] focus:border-[#006C4A] focus:ring-[#006C4A]"
                            />

                            {(search || status !== 'all' || tanggal) && (
                                <button
                                    type="button"
                                    onClick={handleReset}
                                    className="px-3 py-2 rounded-lg border border-[#C5CEE3] bg-white text-xs font-semibold text-[#3F463F] hover:text-[#111C2D]"
                                >
                                    Reset
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="overflow-x-auto bg-[#F5F8FF]">
                        <table className="w-full text-left border-collapse min-w-[880px]">
                            <thead>
                                <tr className="bg-[#E8EEFF]/80 border-b border-[#C5CEE3] text-[11px] font-bold uppercase tracking-wider text-[#3F463F]">
                                    <th className="py-3 px-4">Waktu</th>
                                    <th className="py-3 px-4">Siswa &amp; Kelas</th>
                                    <th className="py-3 px-4">No. WA Tujuan</th>
                                    <th className="py-3 px-4 text-center">Jenis</th>
                                    <th className="py-3 px-4 min-w-[260px]">Ringkasan Pesan</th>
                                    <th className="py-3 px-4 text-center">Status</th>
                                    <th className="py-3 px-4 text-center">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#C5CEE3]/60 text-xs">
                                {rows.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="py-12 text-center text-[#3F463F]">
                                            Belum ada riwayat notifikasi WhatsApp.
                                        </td>
                                    </tr>
                                ) : (
                                    rows.map((row) => (
                                        <tr key={row.id} className="hover:bg-[#E8EEFF]/50 transition-colors">
                                            <td className="py-3.5 px-4 font-mono text-[#3F463F] whitespace-nowrap">
                                                {row.waktu}
                                            </td>
                                            <td className="py-3.5 px-4">
                                                <div className="font-bold text-[#111C2D]">{row.siswa_nama}</div>
                                                <div className="text-[11px] text-[#3F463F]">
                                                    NIS {row.siswa_nis} • Kelas {row.kelas_nama}
                                                </div>
                                            </td>
                                            <td className="py-3.5 px-4 font-mono text-[#111C2D] whitespace-nowrap">
                                                {row.no_wa}
                                            </td>
                                            <td className="py-3.5 px-4 text-center">
                                                <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${JENIS_BADGE[row.jenis_pesan] || 'bg-slate-100 text-slate-700'}`}>
                                                    {row.jenis_pesan}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-4">
                                                <p className="text-[#3F463F] line-clamp-2 leading-relaxed">
                                                    {row.ringkasan_pesan}
                                                </p>
                                                {row.has_konfirmasi_link && (
                                                    <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold text-[#006C4A]">
                                                        <Link2 className="w-3 h-3" />
                                                        Tautan konfirmasi terlampir (disamarkan)
                                                    </span>
                                                )}
                                                {row.error_detail && (
                                                    <p className="mt-1 text-[10.5px] font-semibold text-[#C41E1E]">
                                                        Error: {row.error_detail}
                                                    </p>
                                                )}
                                            </td>
                                            <td className="py-3.5 px-4 text-center">
                                                <span className={`inline-block px-2.5 py-1 rounded-full text-[10.5px] font-bold uppercase ${STATUS_BADGE[row.status_delivery] || 'bg-slate-100 text-slate-600'}`}>
                                                    {row.status_delivery === 'antrian' ? 'pending' : row.status_delivery}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-4 text-center">
                                                {row.status_delivery === 'gagal' ? (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleRetry(row.id)}
                                                        disabled={retryingId === row.id}
                                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#002114] text-white text-[11px] font-semibold hover:bg-[#143823] disabled:opacity-50 transition"
                                                    >
                                                        <RotateCw className={`w-3.5 h-3.5 text-[#82F5C1] ${retryingId === row.id ? 'animate-spin' : ''}`} />
                                                        <span>{retryingId === row.id ? 'Mengirim...' : 'Kirim Ulang'}</span>
                                                    </button>
                                                ) : (
                                                    <span className="text-[#3F463F]/40">—</span>
                                                )}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    {logs?.links && logs.links.length > 3 && (
                        <div className="p-4 border-t border-[#C5CEE3] flex flex-wrap items-center justify-between gap-2 text-xs text-[#3F463F]">
                            <span>
                                Menampilkan <strong>{logs.from ?? 0}</strong>–<strong>{logs.to ?? 0}</strong> dari <strong>{logs.total ?? 0}</strong> log
                            </span>
                            <div className="flex flex-wrap items-center gap-1">
                                {logs.links.map((link, idx) => (
                                    <Link
                                        key={idx}
                                        href={link.url || '#'}
                                        preserveScroll
                                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                                            link.active
                                                ? 'bg-[#002114] text-white'
                                                : link.url
                                                  ? 'bg-white border border-[#C5CEE3] text-[#111C2D] hover:bg-[#E8EEFF]'
                                                  : 'opacity-40 pointer-events-none bg-white border border-[#C5CEE3]'
                                        }`}
                                        dangerouslySetInnerHTML={{ __html: link.label }}
                                    />
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
