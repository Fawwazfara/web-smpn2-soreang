import Modal from '@/Components/Modal';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    Calendar,
    CalendarDays,
    CalendarRange,
    CheckCircle2,
    ClipboardList,
    Clock,
    Download,
    Filter,
    Image as ImageIcon,
    Paperclip,
    Printer,
    SlidersHorizontal,
    X,
} from 'lucide-react';
import { useState } from 'react';

const PERIODE_OPTIONS = [
    { key: 'harian', label: 'Harian', desc: 'Per Hari', icon: Calendar },
    { key: 'mingguan', label: 'Mingguan', desc: 'Per Minggu', icon: CalendarRange },
    { key: 'bulanan', label: 'Bulanan', desc: 'Per Bulan', icon: CalendarDays },
    { key: 'rentang', label: 'Rentang Tanggal', desc: 'Pilih Bebas', icon: SlidersHorizontal },
];

export default function Rekap({
    rows = [],
    tendikList = [],
    selectedTendik = null,
    canMonitorAll = false,
    kepsek = null,
    tahunAjaranAktif = null,
    filters = {},
    ringkasan = {},
}) {
    const { auth } = usePage().props;
    const currentUser = auth.user;
    const isKepsek = currentUser?.role === 'kepsek';

    const [periode, setPeriode] = useState(filters.periode || 'harian');
    const [tanggal, setTanggal] = useState(filters.tanggal || ringkasan.tanggal_mulai || '');
    const [bulan, setBulan] = useState(filters.bulan || (filters.tanggal || '').slice(0, 7));
    const [tanggalMulai, setTanggalMulai] = useState(filters.tanggal_mulai || '');
    const [tanggalSelesai, setTanggalSelesai] = useState(filters.tanggal_selesai || '');
    const [tendikId, setTendikId] = useState(filters.tendik_id || 'all');

    // Identitas TTD Kepala Sekolah untuk pencetakan laporan / PDF
    const kepsekNama = kepsek?.nama || 'Kepala Sekolah SMPN 2 Soreang';
    const kepsekNim = kepsek?.username || '—';

    const [previewImage, setPreviewImage] = useState(null);

    const applyFilters = (overrides = {}) => {
        const nextPeriode = overrides.periode ?? periode;
        const nextTanggal = overrides.tanggal ?? tanggal;
        const nextBulan = overrides.bulan ?? bulan;
        const nextMulai = overrides.tanggal_mulai ?? tanggalMulai;
        const nextSelesai = overrides.tanggal_selesai ?? tanggalSelesai;
        const nextTendikId = overrides.tendik_id ?? tendikId;

        const params = {
            periode: nextPeriode,
        };

        if (nextPeriode === 'harian' || nextPeriode === 'mingguan') {
            params.tanggal = nextTanggal;
        } else if (nextPeriode === 'bulanan') {
            params.bulan = nextBulan;
        } else {
            params.tanggal_mulai = nextMulai;
            params.tanggal_selesai = nextSelesai;
        }

        if (canMonitorAll) {
            params.tendik_id = nextTendikId;
        }

        router.get(route('tendik.rekap.index'), params, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        applyFilters();
    };

    const handleExportCsv = () => {
        const headers = [
            'No',
            'Tanggal',
            'Nama Tendik',
            'NIP / NIM',
            'Jam Masuk',
            'Jam Pulang',
            'Status Presensi',
            'Jumlah Kegiatan',
            'Rincian Kegiatan & Keterangan',
        ];

        const csvRows = rows.map((row, index) => {
            const kegiatanText =
                row.kegiatan.length === 0
                    ? 'Belum ada kegiatan'
                    : row.kegiatan
                          .map((k, kIdx) => {
                              const waktu = k.waktu_mulai
                                  ? `[${k.waktu_mulai}${k.waktu_selesai ? `-${k.waktu_selesai}` : ''}] `
                                  : '';
                              const lampiran = k.lampiran_nama ? ` (Lampiran: ${k.lampiran_nama})` : '';
                              return `${kIdx + 1}. ${waktu}${k.judul} - ${k.keterangan}${lampiran}`;
                          })
                          .join(' | ');

            const statusLabel = !row.absen
                ? 'Belum Absen'
                : row.absen.status === 'tepat waktu'
                  ? 'Tepat Waktu'
                  : 'Terlambat';

            return [
                index + 1,
                `"${row.tanggal_label}"`,
                `"${(row.user?.nama || '').replace(/"/g, '""')}"`,
                `"${row.user?.username || ''}"`,
                `"${row.absen?.jam_masuk || '-'}"`,
                `"${row.absen?.jam_pulang ? `${row.absen.jam_pulang}${row.absen.is_psw ? ' (PSW)' : ''}` : '-'}"`,
                `"${statusLabel}"`,
                row.jumlah_kegiatan,
                `"${kegiatanText.replace(/"/g, '""')}"`,
            ].join(',');
        });

        const footer = [
            '',
            `"Mengetahui, Kepala SMPN 2 Soreang"`,
            `"Nama: ${kepsekNama.replace(/"/g, '""')}"`,
            `"NIP / NIM: ${kepsekNim.replace(/"/g, '""')}"`,
        ];

        const csvContent =
            'data:text/csv;charset=utf-8,' + [headers.join(','), ...csvRows, ...footer].join('\n');

        const link = document.createElement('a');
        link.setAttribute('href', encodeURI(csvContent));
        link.setAttribute(
            'download',
            `rekap-tendik-${ringkasan.periode || 'harian'}-${ringkasan.tanggal_mulai || 'laporan'}.csv`
        );
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const showUserColumn = canMonitorAll && !selectedTendik;

    return (
        <AuthenticatedLayout>
            <Head title={`Rekap Presensi & Kegiatan Tendik (${ringkasan.periode_label || 'Harian'}) - SiSADA`} />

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
                                    {isKepsek
                                        ? 'Monitoring Eksekutif Read-Only'
                                        : canMonitorAll
                                          ? 'Rekap Operasional Tendik'
                                          : 'Rekap Mandiri Tendik'}
                                </span>
                                <span className="inline-flex items-center rounded-full bg-[#002114] border border-white/15 px-3 py-1 text-[11px] font-bold text-[#E8EEFF]">
                                    {ringkasan.periode_label || 'Rekap Harian'} | {ringkasan.rentang_label}
                                </span>
                            </div>
                            <h1 className="mt-3 text-2xl sm:text-[28px] font-extrabold tracking-tight text-white">
                                {canMonitorAll ? 'Rekap & Kegiatan Tendik' : 'Rekap Tendik'}
                            </h1>
                            <p className="mt-1 text-xs sm:text-sm text-[#E8EEFF]/80 max-w-2xl">
                                Laporan terpadu kehadiran harian dan seluruh kegiatan Tenaga Kependidikan lengkap dengan lembar pengesahan.
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
                            {!canMonitorAll && (
                                <Link
                                    href={route('tendik.kegiatan.index', { tanggal })}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#002114] hover:bg-[#263147] text-white border border-white/15 px-3.5 py-2.5 text-xs font-bold transition"
                                >
                                    <ClipboardList className="w-4 h-4 text-[#82F5C1]" />
                                    <span>Input Kegiatan</span>
                                </Link>
                            )}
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
                                className="inline-flex items-center gap-2 rounded-lg bg-[#82F5C1] hover:bg-white text-[#002114] px-4 py-2.5 text-xs font-extrabold shadow-border transition"
                            >
                                <Printer className="w-4 h-4" />
                                <span>Cetak Laporan / PDF</span>
                            </button>
                        </div>
                    </div>
                </section>

                {/* KOP SURAT SEKOLAH (HANYA MUNCUL SAAT PRINT) */}
                <div className="hidden print:block mb-6 border-b-4 border-double border-black pb-4 text-center">
                    <div className="flex items-center justify-between px-4">
                        <div className="w-16 h-16 flex items-center justify-center font-bold text-xl border border-black rounded-lg">
                            SMP
                        </div>
                        <div className="flex-1 px-4">
                            <h3 className="text-sm font-bold uppercase tracking-widest text-black">
                                PEMERINTAH KABUPATEN BANDUNG
                            </h3>
                            <h4 className="text-xs font-bold uppercase text-black">DINAS PENDIDIKAN</h4>
                            <h2 className="text-xl font-black uppercase text-black tracking-tight mt-0.5">
                                SMP NEGERI 2 SOREANG
                            </h2>
                            <p className="text-[10px] text-gray-700 mt-0.5">
                                Jl. Soreang No. 02, Kec. Soreang, Kab. Bandung, Jawa Barat 40911 | Telp: (022) 5891234 | Email: info@smpn2soreang.sch.id
                            </p>
                        </div>
                        <div className="w-16 h-16 flex items-center justify-center font-bold text-xs border border-black rounded-lg">
                            SADA
                        </div>
                    </div>

                    <div className="mt-4 pt-2 border-t border-black text-center">
                        <h1 className="text-base font-extrabold uppercase text-black underline tracking-wide">
                            LAPORAN REKAPITULASI PRESENSI &amp; KEGIATAN TENAGA KEPENDIDIKAN
                        </h1>
                        <p className="text-xs font-semibold text-black mt-1">
                            {ringkasan.periode_label} | Periode: {ringkasan.rentang_label}
                        </p>
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-left text-xs text-black mt-4 px-2">
                        <div>
                            <div className="flex gap-2">
                                <span className="w-28 font-bold">Pegawai Tendik</span>
                                <span>: {selectedTendik ? selectedTendik.nama : `Semua Tendik (${ringkasan.total_tendik ?? 0} Orang)`}</span>
                            </div>
                            {selectedTendik && (
                                <div className="flex gap-2">
                                    <span className="w-28 font-bold">NIP / NIM</span>
                                    <span>: {selectedTendik.username}</span>
                                </div>
                            )}
                        </div>
                        <div className="text-right">
                            <div className="flex justify-end gap-2">
                                <span className="font-bold">Tahun Ajaran:</span>
                                <span>
                                    {tahunAjaranAktif ? `${tahunAjaranAktif.nama} (${tahunAjaranAktif.semester})` : '—'}
                                </span>
                            </div>
                            <div className="flex justify-end gap-2">
                                <span className="font-bold">Total Kegiatan:</span>
                                <span>{ringkasan.total_kegiatan ?? 0} Kegiatan</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* 2. Period Mode & Date Picker Panel (Hidden on Print) */}
                <section className="rounded-[26px] border border-[#C5CEE3] bg-[#E8EEFF] p-5 sm:p-6 shadow-border space-y-4 print:hidden">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                            <Filter className="w-4 h-4 text-[#006C4A]" />
                            <h2 className="font-extrabold text-sm tracking-wide uppercase text-[#111C2D]">
                                Filter Parameter Rekap
                            </h2>
                        </div>

                        {/* Segmented Period Buttons: Harian / Mingguan / Bulanan / Rentang */}
                        <div className="inline-flex flex-wrap items-center gap-1.5 rounded-xl bg-[#CFD9F0]/75 border border-[#C5CEE3] p-1">
                            {PERIODE_OPTIONS.map((opt) => {
                                const Icon = opt.icon;
                                const active = periode === opt.key;
                                return (
                                    <button
                                        key={opt.key}
                                        type="button"
                                        onClick={() => {
                                            setPeriode(opt.key);
                                            applyFilters({ periode: opt.key });
                                        }}
                                        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                                            active
                                                ? 'bg-[#002114] text-[#82F5C1] shadow-2xs'
                                                : 'text-[#3F463F] hover:text-[#111C2D] hover:bg-white/60'
                                        }`}
                                    >
                                        <Icon className="w-3.5 h-3.5" />
                                        <span>{opt.label}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 items-end pt-2 border-t border-[#C5CEE3]/70">
                        {canMonitorAll && (
                            <div>
                                <label
                                    htmlFor="rekap-tendik-select"
                                    className="block text-[11px] font-bold uppercase tracking-wider text-[#3F463F] mb-1.5"
                                >
                                    Pilih Tenaga Kependidikan
                                </label>
                                <select
                                    id="rekap-tendik-select"
                                    value={tendikId}
                                    onChange={(e) => {
                                        setTendikId(e.target.value);
                                        applyFilters({ tendik_id: e.target.value });
                                    }}
                                    className="w-full rounded-lg border border-[#C5CEE3] bg-[#F5F8FF] px-3 py-2 text-xs font-semibold text-[#111C2D] focus:border-[#006C4A] focus:bg-white focus:ring-[#006C4A]"
                                >
                                    <option value="all">Semua Tendik ({tendikList.length})</option>
                                    {tendikList.map((t) => (
                                        <option key={t.id} value={t.id}>
                                            {t.nama} ({t.username})
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}

                        {(periode === 'harian' || periode === 'mingguan') && (
                            <div>
                                <label
                                    htmlFor="rekap-tanggal"
                                    className="block text-[11px] font-bold uppercase tracking-wider text-[#3F463F] mb-1.5"
                                >
                                    {periode === 'harian' ? 'Tanggal Rekap Harian' : 'Pilih Tanggal pada Pekan'}
                                </label>
                                <input
                                    id="rekap-tanggal"
                                    type="date"
                                    value={tanggal}
                                    onChange={(e) => {
                                        setTanggal(e.target.value);
                                        applyFilters({ tanggal: e.target.value });
                                    }}
                                    className="w-full rounded-lg border border-[#C5CEE3] bg-[#F5F8FF] px-3 py-2 text-xs font-semibold text-[#111C2D] focus:border-[#006C4A] focus:bg-white focus:ring-[#006C4A]"
                                />
                            </div>
                        )}

                        {periode === 'bulanan' && (
                            <div>
                                <label
                                    htmlFor="rekap-bulan"
                                    className="block text-[11px] font-bold uppercase tracking-wider text-[#3F463F] mb-1.5"
                                >
                                    Bulan Rekap
                                </label>
                                <input
                                    id="rekap-bulan"
                                    type="month"
                                    value={bulan}
                                    onChange={(e) => {
                                        setBulan(e.target.value);
                                        applyFilters({ bulan: e.target.value });
                                    }}
                                    className="w-full rounded-lg border border-[#C5CEE3] bg-[#F5F8FF] px-3 py-2 text-xs font-semibold text-[#111C2D] focus:border-[#006C4A] focus:bg-white focus:ring-[#006C4A]"
                                />
                            </div>
                        )}

                        {periode === 'rentang' && (
                            <>
                                <div>
                                    <label
                                        htmlFor="rekap-mulai"
                                        className="block text-[11px] font-bold uppercase tracking-wider text-[#3F463F] mb-1.5"
                                    >
                                        Tanggal Mulai
                                    </label>
                                    <input
                                        id="rekap-mulai"
                                        type="date"
                                        value={tanggalMulai}
                                        onChange={(e) => setTanggalMulai(e.target.value)}
                                        className="w-full rounded-lg border border-[#C5CEE3] bg-[#F5F8FF] px-3 py-2 text-xs font-semibold text-[#111C2D] focus:border-[#006C4A] focus:bg-white focus:ring-[#006C4A]"
                                    />
                                </div>
                                <div>
                                    <label
                                        htmlFor="rekap-selesai"
                                        className="block text-[11px] font-bold uppercase tracking-wider text-[#3F463F] mb-1.5"
                                    >
                                        Tanggal Selesai
                                    </label>
                                    <input
                                        id="rekap-selesai"
                                        type="date"
                                        value={tanggalSelesai}
                                        onChange={(e) => setTanggalSelesai(e.target.value)}
                                        className="w-full rounded-lg border border-[#C5CEE3] bg-[#F5F8FF] px-3 py-2 text-xs font-semibold text-[#111C2D] focus:border-[#006C4A] focus:bg-white focus:ring-[#006C4A]"
                                    />
                                </div>
                            </>
                        )}

                        <div>
                            <button
                                type="submit"
                                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#002114] hover:bg-[#143823] text-white px-4 py-2 text-xs font-bold transition"
                            >
                                <Filter className="w-3.5 h-3.5 text-[#82F5C1]" />
                                <span>Tampilkan Rekap</span>
                            </button>
                        </div>
                    </form>
                </section>

                {/* 3. Summary KPI Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 print:grid-cols-4 print:gap-2">
                    <div className="rounded-[24px] border border-[#C5CEE3] bg-[#E8EEFF] p-5 flex flex-col justify-between shadow-border print:bg-white print:border-black print:rounded-lg print:p-2.5">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold uppercase tracking-wider text-[#143823] print:text-black">
                                Presensi Tercatat
                            </span>
                            <div className="w-8 h-8 rounded-full bg-[#143823] text-[#82F5C1] flex items-center justify-center print:hidden">
                                <CheckCircle2 className="w-4 h-4" />
                            </div>
                        </div>
                        <div className="mt-3 print:mt-1 text-2xl font-extrabold text-[#111C2D] tabular-nums print:text-base print:text-black">
                            {ringkasan.total_hari_absen ?? 0} Hari
                        </div>
                        <p className="mt-1 text-[11px] text-[#006C4A] font-semibold print:text-black">
                            {ringkasan.tepat_waktu ?? 0} tepat waktu | {ringkasan.terlambat ?? 0} terlambat
                        </p>
                    </div>

                    <div className="rounded-[24px] border border-[#C5CEE3] bg-[#E8EEFF] p-5 flex flex-col justify-between shadow-border print:bg-white print:border-black print:rounded-lg print:p-2.5">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold uppercase tracking-wider text-[#006C4A] print:text-black">
                                Total Kegiatan
                            </span>
                            <div className="w-8 h-8 rounded-full bg-[#006C4A] text-white flex items-center justify-center print:hidden">
                                <ClipboardList className="w-4 h-4" />
                            </div>
                        </div>
                        <div className="mt-3 print:mt-1 text-2xl font-extrabold text-[#111C2D] tabular-nums print:text-base print:text-black">
                            {ringkasan.total_kegiatan ?? 0} Kegiatan
                        </div>
                        <p className="mt-1 text-[11px] text-[#3F463F] print:text-black">
                            Tersebar pada {ringkasan.total_hari_berkegiatan ?? 0} hari kerja
                        </p>
                    </div>

                    <div className="rounded-[24px] border border-[#C5CEE3] bg-[#E8EEFF] p-5 flex flex-col justify-between shadow-border print:bg-white print:border-black print:rounded-lg print:p-2.5">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold uppercase tracking-wider text-[#263147] print:text-black">
                                Berlampiran Bukti
                            </span>
                            <div className="w-8 h-8 rounded-full bg-[#263147] text-white flex items-center justify-center print:hidden">
                                <Paperclip className="w-4 h-4" />
                            </div>
                        </div>
                        <div className="mt-3 print:mt-1 text-2xl font-extrabold text-[#111C2D] tabular-nums print:text-base print:text-black">
                            {ringkasan.kegiatan_berlampiran ?? 0} Berkas
                        </div>
                        <p className="mt-1 text-[11px] text-[#3F463F] print:text-black">
                            Foto &amp; dokumen bukti kegiatan
                        </p>
                    </div>

                    <div className="rounded-[24px] border border-[#002114] bg-[#143823] text-white p-5 flex flex-col justify-between shadow-border print:bg-white print:text-black print:border-black print:rounded-lg print:p-2.5">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold uppercase tracking-wider text-[#82F5C1] print:text-black">
                                Presensi Pulang
                            </span>
                            <div className="w-8 h-8 rounded-full bg-[#002114] text-[#82F5C1] flex items-center justify-center print:hidden">
                                <Clock className="w-4 h-4" />
                            </div>
                        </div>
                        <div className="mt-3 print:mt-1 text-2xl font-extrabold text-white tabular-nums print:text-base print:text-black">
                            {ringkasan.sudah_pulang ?? 0} Hari
                        </div>
                        <p className="mt-1 text-[11px] text-[#E8EEFF]/80 print:text-black">
                            Periode {ringkasan.periode_label}
                        </p>
                    </div>
                </div>

                {/* 4. Tabel Rekapitulasi Presensi & Kegiatan */}
                <section className="rounded-[26px] border border-[#C5CEE3] bg-[#E8EEFF] overflow-hidden shadow-border print:bg-white print:border-black print:rounded-none print:shadow-none">
                    <div className="p-5 sm:p-6 border-b border-[#C5CEE3] flex flex-col sm:flex-row sm:items-center justify-between gap-2 print:hidden">
                        <div>
                            <h2 className="text-base font-extrabold text-[#111C2D]">
                                Rincian Presensi &amp; Kegiatan ({ringkasan.rentang_label})
                            </h2>
                            <p className="text-xs text-[#3F463F] mt-0.5">
                                Menampilkan seluruh catatan presensi dan daftar kegiatan harian per tanggal.
                            </p>
                        </div>
                        <span className="rounded-full bg-[#143823] px-3 py-1 text-xs font-extrabold text-[#82F5C1] self-start sm:self-auto">
                            {rows.length} Baris Rekap
                        </span>
                    </div>

                    <div className="overflow-x-auto print:overflow-visible bg-[#F5F8FF] print:bg-white">
                        <table className="w-full text-left text-xs text-[#3F463F] print:text-black print:text-[11px] print:border-collapse">
                            <thead className="bg-[#E8EEFF] text-[#111C2D] text-[10.5px] font-bold uppercase tracking-wider border-b border-[#C5CEE3] print:bg-gray-100 print:text-black print:border-black">
                                <tr>
                                    <th className="py-3 px-3 text-center w-10 print:border print:border-black print:py-1.5">
                                        No
                                    </th>
                                    <th className="py-3 px-4 w-40 print:border print:border-black print:py-1.5 print:px-2">
                                        Tanggal
                                    </th>
                                    {showUserColumn && (
                                        <th className="py-3 px-4 w-44 print:border print:border-black print:py-1.5 print:px-2">
                                            Tendik &amp; NIP
                                        </th>
                                    )}
                                    <th className="py-3 px-4 w-44 print:border print:border-black print:py-1.5 print:px-2">
                                        Presensi Harian
                                    </th>
                                    <th className="py-3 px-4 print:border print:border-black print:py-1.5 print:px-2">
                                        Kegiatan Harian &amp; Keterangan
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#C5CEE3]/70 print:divide-black">
                                {rows.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={showUserColumn ? 5 : 4}
                                            className="py-12 text-center text-xs text-[#3F463F] print:border print:border-black print:py-4"
                                        >
                                            Tidak ada rekaman presensi ataupun kegiatan pada periode {ringkasan.rentang_label}.
                                        </td>
                                    </tr>
                                ) : (
                                    rows.map((row, idx) => (
                                        <tr
                                            key={row.row_key}
                                            className="align-top hover:bg-white transition-colors print:hover:bg-transparent"
                                        >
                                            <td className="py-3.5 px-3 text-center font-bold text-[#111C2D] tabular-nums print:border print:border-black print:py-1.5 print:text-black">
                                                {idx + 1}
                                            </td>
                                            <td className="py-3.5 px-4 whitespace-nowrap print:border print:border-black print:py-1.5 print:px-2 print:text-black">
                                                <div className="font-bold text-[#111C2D] print:text-black">
                                                    {row.tanggal_label}
                                                </div>
                                                <div className="text-[10.5px] text-[#3F463F] mt-0.5 print:text-black">
                                                    {row.jumlah_kegiatan} kegiatan tercatat
                                                </div>
                                            </td>
                                            {showUserColumn && (
                                                <td className="py-3.5 px-4 print:border print:border-black print:py-1.5 print:px-2 print:text-black">
                                                    <div className="font-bold text-[#111C2D] print:text-black">
                                                        {row.user?.nama}
                                                    </div>
                                                    <div className="font-mono text-[10.5px] text-[#3F463F] print:text-black">
                                                        {row.user?.username}
                                                    </div>
                                                </td>
                                            )}
                                            <td className="py-3.5 px-4 whitespace-nowrap print:border print:border-black print:py-1.5 print:px-2 print:text-black">
                                                {row.absen ? (
                                                    <div className="space-y-1">
                                                        <div className="flex items-center gap-1.5">
                                                            <span
                                                                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold print:bg-transparent print:p-0 print:text-black ${
                                                                    row.absen.status === 'tepat waktu'
                                                                        ? 'bg-[#82F5C1] text-[#002114]'
                                                                        : 'bg-amber-100 text-amber-900'
                                                                }`}
                                                            >
                                                                {row.absen.status === 'tepat waktu'
                                                                    ? 'Tepat Waktu'
                                                                    : 'Terlambat'}
                                                            </span>
                                                        </div>
                                                        <div className="font-mono text-[11px] font-bold text-[#111C2D] print:text-black">
                                                            Masuk: {row.absen.jam_masuk}
                                                        </div>
                                                        <div className="font-mono text-[11px] text-[#3F463F] print:text-black flex flex-wrap items-center gap-1">
                                                            <span>Pulang: {row.absen.jam_pulang ?? '—'}</span>
                                                            {row.absen.is_psw && (
                                                                <span className="inline-flex items-center rounded bg-amber-100 px-1.5 py-0.5 font-sans text-[9.5px] font-bold text-amber-900 print:bg-transparent print:p-0 print:text-black">
                                                                    (PSW)
                                                                </span>
                                                            )}
                                                        </div>
                                                        {row.absen.foto_url && (
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    setPreviewImage({
                                                                        title: `Selfie Presensi — ${row.user?.nama}`,
                                                                        subtitle: `${row.tanggal_label} | Masuk ${row.absen.jam_masuk}`,
                                                                        url: row.absen.foto_url,
                                                                    })
                                                                }
                                                                className="mt-1 inline-flex items-center gap-1 rounded-md bg-[#E6F5EE] px-2 py-0.5 text-[10.5px] font-bold text-[#0E7452] hover:bg-[#D5EFE2] print:hidden"
                                                            >
                                                                <ImageIcon className="w-3 h-3" />
                                                                Selfie
                                                            </button>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <span className="inline-flex rounded-full bg-[#FEECEC] px-2.5 py-0.5 text-[10.5px] font-bold text-[#C41E1E] print:bg-transparent print:p-0 print:text-black">
                                                        Belum Absen
                                                    </span>
                                                )}
                                            </td>
                                            <td className="py-3.5 px-4 print:border print:border-black print:py-1.5 print:px-2 print:text-black">
                                                {row.kegiatan.length === 0 ? (
                                                    <span className="text-slate-400 italic print:text-black">
                                                        Belum ada kegiatan dicatat.
                                                    </span>
                                                ) : (
                                                    <ol className="space-y-2.5">
                                                        {row.kegiatan.map((keg, kIdx) => (
                                                            <li
                                                                key={keg.id}
                                                                className="rounded-xl border border-[#C5CEE3]/70 bg-white p-2.5 print:border-0 print:bg-transparent print:p-0"
                                                            >
                                                                <div className="flex flex-wrap items-center gap-2">
                                                                    <span className="font-extrabold text-[#111C2D] print:text-black">
                                                                        {kIdx + 1}. {keg.judul}
                                                                    </span>
                                                                    {(keg.waktu_mulai || keg.waktu_selesai) && (
                                                                        <span className="inline-flex items-center gap-1 rounded bg-[#E8EEFF] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#111C2D] print:bg-transparent print:p-0 print:text-black">
                                                                            <Clock className="w-2.5 h-2.5 print:hidden" />
                                                                            ({keg.waktu_mulai || '--:--'}
                                                                            {keg.waktu_selesai ? `–${keg.waktu_selesai}` : ''})
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                <p className="mt-1 text-[11.5px] text-[#3F463F] whitespace-pre-line leading-relaxed print:text-black">
                                                                    {keg.keterangan}
                                                                </p>
                                                                {keg.lampiran_url && (
                                                                    <div className="mt-1.5">
                                                                        {keg.is_image ? (
                                                                            <button
                                                                                type="button"
                                                                                onClick={() =>
                                                                                    setPreviewImage({
                                                                                        title: keg.judul,
                                                                                        subtitle: `${row.tanggal_label} | ${keg.lampiran_nama || 'Lampiran Foto'}`,
                                                                                        url: keg.lampiran_url,
                                                                                    })
                                                                                }
                                                                                className="inline-flex items-center gap-1 rounded-md bg-[#E6F5EE] px-2 py-0.5 text-[10.5px] font-bold text-[#0E7452] hover:bg-[#D5EFE2] print:hidden"
                                                                            >
                                                                                <ImageIcon className="w-3 h-3" />
                                                                                Lihat Foto Bukti
                                                                            </button>
                                                                        ) : (
                                                                            <a
                                                                                href={keg.lampiran_url}
                                                                                target="_blank"
                                                                                rel="noreferrer"
                                                                                className="inline-flex items-center gap-1 rounded-md border border-[#C5CEE3] bg-[#F5F8FF] px-2 py-0.5 text-[10.5px] font-bold text-[#111C2D] print:hidden"
                                                                            >
                                                                                <Paperclip className="w-3 h-3 text-[#006C4A]" />
                                                                                {keg.lampiran_nama || 'Lampiran'}
                                                                            </a>
                                                                        )}
                                                                        <span className="hidden print:inline text-[10px] italic text-black">
                                                                            [Lampiran: {keg.lampiran_nama || 'Terlampir'}]
                                                                        </span>
                                                                    </div>
                                                                )}
                                                            </li>
                                                        ))}
                                                    </ol>
                                                )}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>

                {/* 5. Kolom Tanda Tangan Kepala Sekolah (Hanya Muncul Saat Cetak / PDF) */}
                <div className="hidden print:block mt-8 pt-4 break-inside-avoid">
                    <div className="flex justify-between items-start gap-8 text-xs text-black px-8">
                        {/* Kiri: TTD Kepala Sekolah */}
                        <div className="text-center w-64">
                            <p>Mengetahui,</p>
                            <p className="font-bold">Kepala SMPN 2 Soreang</p>
                            <div className="h-20" />
                            <p className="font-bold underline">{kepsekNama}</p>
                            <p className="font-mono text-[11px] mt-0.5">NIP / NIM. {kepsekNim}</p>
                        </div>

                        {/* Kanan: TTD Tendik atau Petugas TU */}
                        <div className="text-center w-64">
                            <p>Soreang, {ringkasan.tanggal_cetak}</p>
                            <p className="font-bold">
                                {selectedTendik ? 'Tenaga Kependidikan' : 'Administrator / Tata Usaha'}
                            </p>
                            <div className="h-20" />
                            <p className="font-bold underline">
                                {selectedTendik ? selectedTendik.nama : currentUser?.nama || 'Tata Usaha'}
                            </p>
                            <p className="font-mono text-[11px] mt-0.5">
                                NIP / NIM. {selectedTendik ? selectedTendik.username : currentUser?.username || '—'}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Image Preview Modal */}
            <Modal show={Boolean(previewImage)} onClose={() => setPreviewImage(null)} maxWidth="lg">
                {previewImage && (
                    <div className="p-5 space-y-4">
                        <div className="flex items-start justify-between border-b border-[#E5ECE9] pb-3">
                            <div>
                                <h3 className="text-sm font-extrabold text-[#111C2D]">{previewImage.title}</h3>
                                <p className="text-xs text-[#3F463F] mt-0.5">{previewImage.subtitle}</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setPreviewImage(null)}
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                        <div className="overflow-hidden rounded-xl bg-slate-950">
                            <img
                                src={previewImage.url}
                                alt={previewImage.title}
                                className="max-h-[70vh] w-full object-contain"
                            />
                        </div>
                    </div>
                )}
            </Modal>
        </AuthenticatedLayout>
    );
}
