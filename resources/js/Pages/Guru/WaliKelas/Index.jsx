import { useEffect, useMemo, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import {
    BookOpen,
    CalendarDays,
    CheckCircle2,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    ChevronUp,
    Clock,
    Eye,
    Search,
    Users,
} from 'lucide-react';

const STATUS_BADGES = {
    H: { label: 'Hadir', cls: 'bg-[#82F5C1]/60 text-[#002114]' },
    S: { label: 'Sakit', cls: 'bg-[#263147]/15 text-[#263147]' },
    I: { label: 'Izin', cls: 'bg-[#006C4A]/15 text-[#006C4A]' },
    A: { label: 'Alfa', cls: 'bg-[#C41E1E]/15 text-[#C41E1E]' },
};

function addDays(isoDate, deltaDays) {
    const dt = new Date(`${isoDate}T00:00:00`);
    dt.setDate(dt.getDate() + deltaDays);
    return dt.toISOString().slice(0, 10);
}

function getMonthBounds(baseIso, offsetMonths = 0) {
    const [y, m] = baseIso.split('-').map(Number);
    const first = new Date(Date.UTC(y, m - 1 + offsetMonths, 1));
    const end =
        offsetMonths === 0
            ? new Date(`${baseIso}T00:00:00Z`)
            : new Date(Date.UTC(y, m + offsetMonths, 0));
    return {
        start: first.toISOString().slice(0, 10),
        end: end.toISOString().slice(0, 10),
    };
}

export default function Index({
    kelasList = [],
    selectedKelas = null,
    mapelOptions = [],
    selectedDayRecord = null,
    rekapSiswa = [],
    rekapPeriodLabel = '',
    ringkasan = {},
    filters = {},
    tahunAjaranAktif = null,
    todayDate = '',
}) {
    const [tabView, setTabView] = useState('perMapel');
    const [kelasId, setKelasId] = useState(String(filters.kelas_id ?? selectedKelas?.id ?? ''));
    const [selectedDate, setSelectedDate] = useState(filters.tanggal ?? todayDate);
    const [tanggalMulai, setTanggalMulai] = useState(filters.tanggal_mulai ?? '');
    const [tanggalSelesai, setTanggalSelesai] = useState(filters.tanggal_selesai ?? '');
    const [mapelId, setMapelId] = useState(String(filters.mapel_id ?? ''));
    const [searchSiswa, setSearchSiswa] = useState('');
    const [expandedSesiId, setExpandedSesiId] = useState(null);

    useEffect(() => {
        setSelectedDate(filters.tanggal ?? todayDate);
        setTanggalMulai(filters.tanggal_mulai ?? '');
        setTanggalSelesai(filters.tanggal_selesai ?? '');
        setExpandedSesiId(null);
    }, [filters.tanggal, filters.tanggal_mulai, filters.tanggal_selesai, filters.mapel_id, filters.kelas_id, todayDate]);

    const applyFilters = (next = {}) => {
        const params = {
            kelas_id: next.kelas_id ?? kelasId,
            tanggal: next.tanggal ?? selectedDate,
            tanggal_mulai: next.tanggal_mulai ?? tanggalMulai,
            tanggal_selesai: next.tanggal_selesai ?? tanggalSelesai,
            mapel_id: next.mapel_id ?? mapelId,
        };

        if (!params.mapel_id) {
            delete params.mapel_id;
        }

        router.get(route('guru.wali-kelas.index'), params, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const handleChangeDay = (targetDate) => {
        if (!targetDate) return;
        setExpandedSesiId(null);
        setSelectedDate(targetDate);
        applyFilters({ tanggal: targetDate });
    };

    const handlePresetMonth = (offsetMonths) => {
        const { start, end } = getMonthBounds(todayDate || tanggalSelesai, offsetMonths);
        setTanggalMulai(start);
        setTanggalSelesai(end);
        applyFilters({ tanggal_mulai: start, tanggal_selesai: end });
    };

    const handlePresetDays = (daysBack) => {
        const end = todayDate || tanggalSelesai;
        const start = daysBack === 0 ? end : addDays(end, -daysBack);
        setTanggalMulai(start);
        setTanggalSelesai(end);
        applyFilters({ tanggal_mulai: start, tanggal_selesai: end });
    };

    const filteredRekapSiswa = useMemo(() => {
        const q = searchSiswa.trim().toLowerCase();
        if (!q) return rekapSiswa;
        return rekapSiswa.filter(
            (row) => row.nama.toLowerCase().includes(q) || row.nis.toLowerCase().includes(q)
        );
    }, [rekapSiswa, searchSiswa]);

    const dayRecord = selectedDayRecord ?? {
        tanggal: selectedDate,
        tanggal_label: selectedDate,
        is_hari_ini: selectedDate === todayDate,
        prev_tanggal: addDays(selectedDate, -1),
        next_tanggal: selectedDate < todayDate ? addDays(selectedDate, 1) : null,
        total_sesi: 0,
        sesi_terabsen: 0,
        counts: { H: 0, S: 0, I: 0, A: 0 },
        sesi_list: [],
    };

    const activeStats =
        tabView === 'perMapel'
            ? {
                  sesiTerabsen: dayRecord.sesi_terabsen ?? 0,
                  totalSesi: dayRecord.total_sesi ?? 0,
                  hadir: dayRecord.counts?.H ?? 0,
                  sakit: dayRecord.counts?.S ?? 0,
                  izin: dayRecord.counts?.I ?? 0,
                  alfa: dayRecord.counts?.A ?? 0,
                  sublabel: dayRecord.tanggal_label,
              }
            : {
                  sesiTerabsen: ringkasan.sesi_terabsen ?? 0,
                  totalSesi: ringkasan.total_sesi ?? 0,
                  hadir: ringkasan.total_hadir ?? 0,
                  sakit: ringkasan.total_sakit ?? 0,
                  izin: ringkasan.total_izin ?? 0,
                  alfa: ringkasan.total_alfa ?? 0,
                  sublabel: `${ringkasan.persentase_kehadiran ?? 0}% (${rekapPeriodLabel})`,
              };

    return (
        <AuthenticatedLayout>
            <Head title={`Monitoring Wali Kelas ${selectedKelas?.nama ?? ''} - SiSADA`} />

            <div className="space-y-5 pb-12">
                {/* 1. Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div>
                        <div className="inline-flex items-center gap-1.5 rounded-full bg-[#143823] px-3 py-1 text-[11px] font-bold text-[#82F5C1] mb-2">
                            <Eye className="w-3.5 h-3.5 shrink-0" />
                            <span>Mode Read-Only Wali Kelas • Hanya Lihat</span>
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111C2D] tracking-tight">
                            Monitoring Absen Kelas {selectedKelas?.nama ?? '—'}
                        </h1>
                        <p className="text-sm text-[#3F463F] mt-1">
                            Pantau kehadiran siswa kelas perwalian Anda per hari &amp; per mata pelajaran, atau lihat rekap bulanan siswa.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
                        {kelasList.length > 1 && (
                            <select
                                value={kelasId}
                                onChange={(e) => {
                                    setKelasId(e.target.value);
                                    applyFilters({ kelas_id: e.target.value });
                                }}
                                className="rounded-xl border border-[#C5CEE3] bg-[#E8EEFF] px-3 py-2 text-xs font-bold text-[#111C2D]"
                            >
                                {kelasList.map((k) => (
                                    <option key={k.id} value={k.id}>
                                        Kelas {k.nama}
                                    </option>
                                ))}
                            </select>
                        )}
                        {tahunAjaranAktif && (
                            <div className="rounded-2xl border border-[#C5CEE3] bg-[#E8EEFF] px-4 py-2.5 text-xs font-bold text-[#111C2D]">
                                T.A. {tahunAjaranAktif.nama} ({tahunAjaranAktif.semester}) • {selectedKelas?.siswa_count ?? 0} Siswa
                            </div>
                        )}
                    </div>
                </div>

                {/* 2. View Switcher */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#C5CEE3] pb-3">
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setTabView('perMapel')}
                            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition ${
                                tabView === 'perMapel'
                                    ? 'bg-[#002114] text-white'
                                    : 'bg-[#E8EEFF] border border-[#C5CEE3] text-[#111C2D] hover:bg-white'
                            }`}
                        >
                            Riwayat Harian per Mapel
                        </button>
                        <button
                            type="button"
                            onClick={() => setTabView('rekapSiswa')}
                            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition ${
                                tabView === 'rekapSiswa'
                                    ? 'bg-[#002114] text-white'
                                    : 'bg-[#E8EEFF] border border-[#C5CEE3] text-[#111C2D] hover:bg-white'
                            }`}
                        >
                            Rekap Per Siswa ({rekapSiswa.length})
                        </button>
                    </div>

                    <select
                        value={mapelId}
                        onChange={(e) => {
                            setMapelId(e.target.value);
                            applyFilters({ mapel_id: e.target.value });
                        }}
                        className="rounded-lg border border-[#C5CEE3] bg-[#F5F8FF] px-3 py-2 text-xs font-bold text-[#111C2D]"
                    >
                        <option value="">Semua Mata Pelajaran</option>
                        {mapelOptions.map((m) => (
                            <option key={m.id} value={m.id}>
                                {m.nama} ({m.kode})
                            </option>
                        ))}
                    </select>
                </div>

                {/* 3. Ringkasan KPI */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                    <div className="rounded-[20px] border border-[#C5CEE3] bg-[#E8EEFF] p-4">
                        <span className="text-[11px] font-bold uppercase text-[#3F463F]">Sesi Mapel</span>
                        <div className="mt-1 text-2xl font-extrabold text-[#111C2D] tabular-nums">
                            {activeStats.sesiTerabsen}/{activeStats.totalSesi}
                        </div>
                        <p className="text-[11px] text-[#3F463F]">Sudah diabsen guru</p>
                    </div>
                    <div className="rounded-[20px] border border-[#C5CEE3] bg-[#E8EEFF] p-4">
                        <span className="text-[11px] font-bold uppercase text-[#006C4A]">Hadir</span>
                        <div className="mt-1 text-2xl font-extrabold text-[#111C2D] tabular-nums">
                            {activeStats.hadir}
                        </div>
                        <p className="text-[11px] text-[#006C4A] font-bold truncate" title={activeStats.sublabel}>
                            {tabView === 'perMapel' ? 'Pada hari dipilih' : `${ringkasan.persentase_kehadiran ?? 0}%`}
                        </p>
                    </div>
                    <div className="rounded-[20px] border border-[#C5CEE3] bg-[#E8EEFF] p-4">
                        <span className="text-[11px] font-bold uppercase text-[#263147]">Sakit</span>
                        <div className="mt-1 text-2xl font-extrabold text-[#111C2D] tabular-nums">
                            {activeStats.sakit}
                        </div>
                        <p className="text-[11px] text-[#3F463F]">Tercatat</p>
                    </div>
                    <div className="rounded-[20px] border border-[#C5CEE3] bg-[#E8EEFF] p-4">
                        <span className="text-[11px] font-bold uppercase text-[#143823]">Izin</span>
                        <div className="mt-1 text-2xl font-extrabold text-[#111C2D] tabular-nums">
                            {activeStats.izin}
                        </div>
                        <p className="text-[11px] text-[#3F463F]">Tercatat</p>
                    </div>
                    <div className="col-span-2 sm:col-span-1 rounded-[20px] border border-[#C5CEE3] bg-[#E8EEFF] p-4">
                        <span className="text-[11px] font-bold uppercase text-[#C41E1E]">Alfa</span>
                        <div className="mt-1 text-2xl font-extrabold text-[#C41E1E] tabular-nums">
                            {activeStats.alfa}
                        </div>
                        <p className="text-[11px] text-[#3F463F]">Tanpa keterangan</p>
                    </div>
                </div>

                {/* 4A. Tab Per Hari & Mapel (Navigator Previous / Next, Collapsed by Default) */}
                {tabView === 'perMapel' && (
                    <div className="space-y-4">
                        {/* Daily Navigator */}
                        <div className="rounded-[24px] border-2 border-[#143823] bg-white p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                            <button
                                type="button"
                                onClick={() => handleChangeDay(dayRecord.prev_tanggal)}
                                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#C5CEE3] bg-[#E8EEFF] hover:bg-[#CFD9F0] px-3.5 py-2.5 text-xs font-extrabold text-[#111C2D] transition"
                            >
                                <ChevronLeft className="w-4 h-4 shrink-0" />
                                <span>Hari Sebelumnya</span>
                            </button>

                            <div className="flex flex-col sm:flex-row items-center justify-center gap-2 text-center">
                                <div className="flex items-center gap-2">
                                    <CalendarDays className="w-4 h-4 text-[#006C4A] shrink-0" />
                                    <span className="font-extrabold text-sm sm:text-base text-[#111C2D]">
                                        {dayRecord.tanggal_label}
                                    </span>
                                    {dayRecord.is_hari_ini && (
                                        <span className="rounded-full bg-[#143823] px-2.5 py-0.5 text-[10px] font-bold text-[#82F5C1]">
                                            Hari Ini
                                        </span>
                                    )}
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <input
                                        type="date"
                                        value={selectedDate}
                                        max={todayDate}
                                        onChange={(e) => handleChangeDay(e.target.value)}
                                        className="rounded-lg border border-[#C5CEE3] bg-[#F5F8FF] px-2.5 py-1 text-[11px] font-bold text-[#111C2D]"
                                    />
                                    {!dayRecord.is_hari_ini && (
                                        <button
                                            type="button"
                                            onClick={() => handleChangeDay(todayDate)}
                                            className="rounded-lg bg-[#006C4A] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#143823] transition"
                                        >
                                            Ke Hari Ini
                                        </button>
                                    )}
                                </div>
                            </div>

                            <button
                                type="button"
                                disabled={!dayRecord.next_tanggal}
                                onClick={() => dayRecord.next_tanggal && handleChangeDay(dayRecord.next_tanggal)}
                                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#C5CEE3] bg-[#E8EEFF] hover:bg-[#CFD9F0] px-3.5 py-2.5 text-xs font-extrabold text-[#111C2D] transition disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                                <span>Hari Berikutnya</span>
                                <ChevronRight className="w-4 h-4 shrink-0" />
                            </button>
                        </div>

                        {/* Daftar Mapel Hari Terpilih — Tertutup by Default, Klik untuk Melihat Siswa */}
                        {dayRecord.sesi_list.length === 0 ? (
                            <div className="rounded-[24px] border border-[#C5CEE3] bg-[#E8EEFF] p-8 text-center">
                                <CalendarDays className="w-10 h-10 text-[#3F463F]/40 mx-auto mb-2" />
                                <p className="text-sm font-bold text-[#111C2D]">
                                    Tidak ada sesi mata pelajaran pada {dayRecord.tanggal_label}.
                                </p>
                                <p className="text-xs text-[#3F463F] mt-1">
                                    Tekan <strong>Hari Sebelumnya</strong> untuk memeriksa riwayat hari sebelumnya.
                                </p>
                            </div>
                        ) : (
                            <div className="rounded-[24px] border border-[#C5CEE3] bg-[#E8EEFF] p-4 sm:p-6 space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#C5CEE3]">
                                    <span className="text-xs font-bold text-[#111C2D]">
                                        Klik mata pelajaran di bawah untuk melihat daftar absen siswa
                                    </span>
                                    <span className="text-xs font-bold text-[#006C4A]">
                                        {dayRecord.sesi_terabsen} / {dayRecord.total_sesi} Mapel Sudah Diabsen
                                    </span>
                                </div>

                                {dayRecord.sesi_list.map((s) => {
                                    const isOpen = expandedSesiId === s.id;

                                    return (
                                        <div
                                            key={s.id}
                                            className="rounded-2xl border border-[#C5CEE3] bg-[#F5F8FF] overflow-hidden"
                                        >
                                            <button
                                                type="button"
                                                onClick={() => setExpandedSesiId(isOpen ? null : s.id)}
                                                className="w-full p-4 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-white transition"
                                            >
                                                <div className="min-w-0 space-y-1">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <span className="inline-flex items-center gap-1 rounded-md bg-[#143823] px-2.5 py-0.5 text-xs font-bold text-[#82F5C1]">
                                                            <BookOpen className="w-3.5 h-3.5" />
                                                            {s.mapel?.nama ?? 'Mapel'}
                                                        </span>
                                                        <span
                                                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                                                s.sudah_diabsen
                                                                    ? 'bg-[#82F5C1] text-[#002114]'
                                                                    : 'bg-[#CFD9F0] text-[#263147]'
                                                            }`}
                                                        >
                                                            {s.sudah_diabsen ? (
                                                                <>
                                                                    <CheckCircle2 className="w-3 h-3" />
                                                                    Sudah Diabsen
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <Clock className="w-3 h-3" />
                                                                    Belum Diabsen
                                                                </>
                                                            )}
                                                        </span>
                                                    </div>
                                                    <div className="text-xs text-[#3F463F] flex flex-wrap items-center gap-2">
                                                        <span className="font-bold text-[#111C2D]">{s.waktu}</span>
                                                        <span>•</span>
                                                        <span>{s.jam_label}</span>
                                                        <span>•</span>
                                                        <span>
                                                            Pengampu: <strong>{s.guru?.nama ?? '—'}</strong>
                                                            {s.guru_pengganti ? ` (Digantikan: ${s.guru_pengganti.nama})` : ''}
                                                        </span>
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-3 shrink-0">
                                                    {s.sudah_diabsen && (
                                                        <div className="flex items-center gap-1.5 text-[11px] font-bold">
                                                            <span className="px-2 py-0.5 rounded bg-[#82F5C1]/60 text-[#002114]">H:{s.counts.H}</span>
                                                            <span className="px-2 py-0.5 rounded bg-[#263147]/15 text-[#263147]">S:{s.counts.S}</span>
                                                            <span className="px-2 py-0.5 rounded bg-[#006C4A]/15 text-[#006C4A]">I:{s.counts.I}</span>
                                                            <span className="px-2 py-0.5 rounded bg-[#C41E1E]/15 text-[#C41E1E]">A:{s.counts.A}</span>
                                                        </div>
                                                    )}
                                                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#006C4A]">
                                                        <span>{isOpen ? 'Tutup' : 'Lihat Siswa'}</span>
                                                        {isOpen ? (
                                                            <ChevronUp className="w-4 h-4" />
                                                        ) : (
                                                            <ChevronDown className="w-4 h-4" />
                                                        )}
                                                    </span>
                                                </div>
                                            </button>

                                            {isOpen && (
                                                <div className="border-t border-[#C5CEE3] bg-white p-4 space-y-3">
                                                    {s.alasan && (
                                                        <div className="rounded-xl border border-[#C5CEE3] bg-[#F5F8FF] px-3 py-2 text-xs text-[#3F463F]">
                                                            <strong className="text-[#111C2D]">Jurnal KBM:</strong> {s.alasan}
                                                        </div>
                                                    )}

                                                    <div className="divide-y divide-[#C5CEE3]/50 rounded-xl border border-[#C5CEE3] overflow-hidden">
                                                        {s.siswa_records.map((rec, idx) => {
                                                            const meta = rec.status ? STATUS_BADGES[rec.status] : null;
                                                            return (
                                                                <div
                                                                    key={rec.siswa_id}
                                                                    className="flex items-center justify-between gap-2 px-3.5 py-2 text-xs"
                                                                >
                                                                    <div className="min-w-0">
                                                                        <span className="font-bold text-[#3F463F] mr-1.5 tabular-nums">
                                                                            {idx + 1}.
                                                                        </span>
                                                                        <span className="font-semibold text-[#111C2D]">
                                                                            {rec.nama}
                                                                        </span>
                                                                        {rec.catatan && (
                                                                            <span className="block text-[11px] text-[#3F463F] pl-4">
                                                                                Catatan: {rec.catatan}
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                    <span
                                                                        className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                                                                            meta ? meta.cls : 'bg-[#CFD9F0]/60 text-[#3F463F]'
                                                                        }`}
                                                                    >
                                                                        {meta ? meta.label : 'Belum Dicatat'}
                                                                    </span>
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                )}

                {/* 4B. Tab Rekap Per Siswa (Default Per Bulan Ini / Custom Rentang) */}
                {tabView === 'rekapSiswa' && (
                    <div className="rounded-[24px] border border-[#C5CEE3] bg-[#E8EEFF] overflow-hidden">
                        <div className="p-4 sm:p-5 border-b border-[#C5CEE3] space-y-3">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <Users className="w-5 h-5 text-[#006C4A]" />
                                        <h2 className="font-bold text-base text-[#111C2D]">
                                            Akumulasi Kehadiran Siswa ({filteredRekapSiswa.length})
                                        </h2>
                                    </div>
                                    <p className="text-xs text-[#3F463F] mt-0.5">
                                        Periode: <strong>{rekapPeriodLabel}</strong> (Default per bulan berjalan; dapat diubah per rentang tanggal).
                                    </p>
                                </div>
                                <div className="relative w-full sm:w-72">
                                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#3F463F]" />
                                    <input
                                        type="text"
                                        value={searchSiswa}
                                        onChange={(e) => setSearchSiswa(e.target.value)}
                                        placeholder="Search Nama atau NIS siswa..."
                                        className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#C5CEE3] bg-[#F5F8FF] text-xs text-[#111C2D]"
                                    />
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#C5CEE3]/60">
                                <div className="flex flex-wrap items-center gap-1.5">
                                    <button
                                        type="button"
                                        onClick={() => handlePresetMonth(0)}
                                        className="px-3 py-1.5 rounded-lg border border-[#C5CEE3] bg-white hover:bg-[#F5F8FF] text-xs font-bold text-[#111C2D]"
                                    >
                                        Bulan Ini
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handlePresetMonth(-1)}
                                        className="px-3 py-1.5 rounded-lg border border-[#C5CEE3] bg-[#F5F8FF] hover:bg-white text-xs font-bold text-[#111C2D]"
                                    >
                                        Bulan Lalu
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handlePresetDays(6)}
                                        className="px-3 py-1.5 rounded-lg border border-[#C5CEE3] bg-[#F5F8FF] hover:bg-white text-xs font-bold text-[#111C2D]"
                                    >
                                        7 Hari
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handlePresetDays(29)}
                                        className="px-3 py-1.5 rounded-lg border border-[#C5CEE3] bg-[#F5F8FF] hover:bg-white text-xs font-bold text-[#111C2D]"
                                    >
                                        30 Hari
                                    </button>
                                </div>

                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                    <input
                                        type="date"
                                        value={tanggalMulai}
                                        onChange={(e) => {
                                            setTanggalMulai(e.target.value);
                                            applyFilters({ tanggal_mulai: e.target.value });
                                        }}
                                        className="rounded-lg border border-[#C5CEE3] bg-[#F5F8FF] px-2.5 py-1.5 font-bold text-[#111C2D]"
                                    />
                                    <span className="text-[#3F463F] font-semibold">s.d.</span>
                                    <input
                                        type="date"
                                        value={tanggalSelesai}
                                        onChange={(e) => {
                                            setTanggalSelesai(e.target.value);
                                            applyFilters({ tanggal_selesai: e.target.value });
                                        }}
                                        className="rounded-lg border border-[#C5CEE3] bg-[#F5F8FF] px-2.5 py-1.5 font-bold text-[#111C2D]"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="overflow-x-auto bg-[#F5F8FF]">
                            <table className="w-full text-left text-xs border-collapse">
                                <thead className="bg-[#E8EEFF] text-[#111C2D] border-b border-[#C5CEE3] uppercase text-[11px] font-bold">
                                    <tr>
                                        <th className="py-3 px-4">No</th>
                                        <th className="py-3 px-3">NIS</th>
                                        <th className="py-3 px-3">Nama Siswa</th>
                                        <th className="py-3 px-3 text-center">H</th>
                                        <th className="py-3 px-3 text-center">S</th>
                                        <th className="py-3 px-3 text-center">I</th>
                                        <th className="py-3 px-3 text-center">A</th>
                                        <th className="py-3 px-4 text-right">% Hadir</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#C5CEE3]/60">
                                    {filteredRekapSiswa.map((row, idx) => (
                                        <tr key={row.siswa_id} className="hover:bg-white">
                                            <td className="py-3 px-4 font-bold text-[#3F463F]">{idx + 1}</td>
                                            <td className="py-3 px-3 font-mono text-[#3F463F]">{row.nis}</td>
                                            <td className="py-3 px-3 font-semibold text-[#111C2D]">{row.nama}</td>
                                            <td className="py-3 px-3 text-center font-bold text-[#006C4A]">{row.H}</td>
                                            <td className="py-3 px-3 text-center font-bold text-[#263147]">{row.S}</td>
                                            <td className="py-3 px-3 text-center font-bold text-[#143823]">{row.I}</td>
                                            <td className="py-3 px-3 text-center font-bold text-[#C41E1E]">{row.A}</td>
                                            <td className="py-3 px-4 text-right font-extrabold text-[#111C2D]">
                                                {row.persentase_hadir}%
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
