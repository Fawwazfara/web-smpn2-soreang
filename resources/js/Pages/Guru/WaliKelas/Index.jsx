import { useMemo, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import {
    BookOpen,
    CalendarDays,
    CheckCircle2,
    ChevronDown,
    ChevronUp,
    Clock,
    Eye,
    Filter,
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

export default function Index({
    kelasList = [],
    selectedKelas = null,
    mapelOptions = [],
    dailyRecords = [],
    rekapSiswa = [],
    ringkasan = {},
    filters = {},
    tahunAjaranAktif = null,
    todayDate = '',
}) {
    const [tabView, setTabView] = useState('perMapel');
    const [kelasId, setKelasId] = useState(String(filters.kelas_id ?? selectedKelas?.id ?? ''));
    const [tanggalMulai, setTanggalMulai] = useState(filters.tanggal_mulai ?? '');
    const [tanggalSelesai, setTanggalSelesai] = useState(filters.tanggal_selesai ?? '');
    const [mapelId, setMapelId] = useState(String(filters.mapel_id ?? ''));
    const [searchSiswa, setSearchSiswa] = useState('');
    const [expandedSesiId, setExpandedSesiId] = useState(() => {
        const firstDay = dailyRecords[0];
        const firstSesi = firstDay?.sesi_list?.[0];
        return firstSesi ? firstSesi.id : null;
    });

    const applyFilters = (next = {}) => {
        const params = {
            kelas_id: next.kelas_id ?? kelasId,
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

    const handlePresetRange = (daysBack) => {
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

    return (
        <AuthenticatedLayout>
            <Head title={`Monitoring Wali Kelas ${selectedKelas?.nama ?? ''} - SiSADA`} />

            <div className="space-y-6 pb-12">
                {/* 1. Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <div className="inline-flex items-center gap-1.5 rounded-full bg-[#143823] px-3 py-1 text-[11px] font-bold text-[#82F5C1] mb-2">
                            <Eye className="w-3.5 h-3.5 shrink-0" />
                            <span>Mode Read-Only Wali Kelas • Hanya Lihat</span>
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111C2D] tracking-tight">
                            Monitoring Absen Kelas {selectedKelas?.nama ?? '—'}
                        </h1>
                        <p className="text-sm text-[#3F463F] mt-1">
                            Pantau kehadiran siswa kelas perwalian Anda per hari dan per mata pelajaran secara baca-saja.
                        </p>
                    </div>

                    {tahunAjaranAktif && (
                        <div className="self-start md:self-auto rounded-2xl border border-[#C5CEE3] bg-[#E8EEFF] px-4 py-2.5 text-xs font-bold text-[#111C2D]">
                            T.A. {tahunAjaranAktif.nama} ({tahunAjaranAktif.semester}) • {selectedKelas?.siswa_count ?? 0} Siswa
                        </div>
                    )}
                </div>

                {/* 2. Filter Bar */}
                <div className="rounded-[24px] border border-[#C5CEE3] bg-[#E8EEFF] p-4 sm:p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#143823]">
                            <Filter className="w-4 h-4" />
                            <span>Filter Riwayat &amp; Mata Pelajaran</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                            {[
                                { label: 'Hari Ini', days: 0 },
                                { label: '3 Hari', days: 2 },
                                { label: '7 Hari', days: 6 },
                                { label: '30 Hari', days: 29 },
                            ].map((preset) => (
                                <button
                                    key={preset.label}
                                    type="button"
                                    onClick={() => handlePresetRange(preset.days)}
                                    className="px-3 py-1.5 rounded-lg border border-[#C5CEE3] bg-[#F5F8FF] hover:bg-white text-xs font-bold text-[#111C2D] transition"
                                >
                                    {preset.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        {kelasList.length > 1 && (
                            <div>
                                <label className="block text-[11px] font-bold uppercase text-[#3F463F] mb-1">
                                    Kelas Perwalian
                                </label>
                                <select
                                    value={kelasId}
                                    onChange={(e) => {
                                        setKelasId(e.target.value);
                                        applyFilters({ kelas_id: e.target.value });
                                    }}
                                    className="w-full rounded-lg border border-[#C5CEE3] bg-[#F5F8FF] px-3 py-2 text-xs font-bold text-[#111C2D]"
                                >
                                    {kelasList.map((k) => (
                                        <option key={k.id} value={k.id}>
                                            Kelas {k.nama}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        )}

                        <div>
                            <label className="block text-[11px] font-bold uppercase text-[#3F463F] mb-1">
                                Dari Tanggal
                            </label>
                            <input
                                type="date"
                                value={tanggalMulai}
                                onChange={(e) => {
                                    setTanggalMulai(e.target.value);
                                    applyFilters({ tanggal_mulai: e.target.value });
                                }}
                                className="w-full rounded-lg border border-[#C5CEE3] bg-[#F5F8FF] px-3 py-2 text-xs font-bold text-[#111C2D]"
                            />
                        </div>

                        <div>
                            <label className="block text-[11px] font-bold uppercase text-[#3F463F] mb-1">
                                Sampai Tanggal
                            </label>
                            <input
                                type="date"
                                value={tanggalSelesai}
                                onChange={(e) => {
                                    setTanggalSelesai(e.target.value);
                                    applyFilters({ tanggal_selesai: e.target.value });
                                }}
                                className="w-full rounded-lg border border-[#C5CEE3] bg-[#F5F8FF] px-3 py-2 text-xs font-bold text-[#111C2D]"
                            />
                        </div>

                        <div>
                            <label className="block text-[11px] font-bold uppercase text-[#3F463F] mb-1">
                                Mata Pelajaran
                            </label>
                            <select
                                value={mapelId}
                                onChange={(e) => {
                                    setMapelId(e.target.value);
                                    applyFilters({ mapel_id: e.target.value });
                                }}
                                className="w-full rounded-lg border border-[#C5CEE3] bg-[#F5F8FF] px-3 py-2 text-xs font-bold text-[#111C2D]"
                            >
                                <option value="">Semua Mata Pelajaran</option>
                                {mapelOptions.map((m) => (
                                    <option key={m.id} value={m.id}>
                                        {m.nama} ({m.kode})
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>
                </div>

                {/* 3. Ringkasan KPI */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                    <div className="rounded-[20px] border border-[#C5CEE3] bg-[#E8EEFF] p-4">
                        <span className="text-[11px] font-bold uppercase text-[#3F463F]">Sesi Mapel</span>
                        <div className="mt-1 text-2xl font-extrabold text-[#111C2D] tabular-nums">
                            {ringkasan.sesi_terabsen ?? 0}/{ringkasan.total_sesi ?? 0}
                        </div>
                        <p className="text-[11px] text-[#3F463F]">Sudah diabsen guru</p>
                    </div>
                    <div className="rounded-[20px] border border-[#C5CEE3] bg-[#E8EEFF] p-4">
                        <span className="text-[11px] font-bold uppercase text-[#006C4A]">Hadir</span>
                        <div className="mt-1 text-2xl font-extrabold text-[#111C2D] tabular-nums">
                            {ringkasan.total_hadir ?? 0}
                        </div>
                        <p className="text-[11px] text-[#006C4A] font-bold">{ringkasan.persentase_kehadiran ?? 0}%</p>
                    </div>
                    <div className="rounded-[20px] border border-[#C5CEE3] bg-[#E8EEFF] p-4">
                        <span className="text-[11px] font-bold uppercase text-[#263147]">Sakit</span>
                        <div className="mt-1 text-2xl font-extrabold text-[#111C2D] tabular-nums">
                            {ringkasan.total_sakit ?? 0}
                        </div>
                        <p className="text-[11px] text-[#3F463F]">Tercatat</p>
                    </div>
                    <div className="rounded-[20px] border border-[#C5CEE3] bg-[#E8EEFF] p-4">
                        <span className="text-[11px] font-bold uppercase text-[#143823]">Izin</span>
                        <div className="mt-1 text-2xl font-extrabold text-[#111C2D] tabular-nums">
                            {ringkasan.total_izin ?? 0}
                        </div>
                        <p className="text-[11px] text-[#3F463F]">Tercatat</p>
                    </div>
                    <div className="col-span-2 sm:col-span-1 rounded-[20px] border border-[#C5CEE3] bg-[#E8EEFF] p-4">
                        <span className="text-[11px] font-bold uppercase text-[#C41E1E]">Alfa</span>
                        <div className="mt-1 text-2xl font-extrabold text-[#C41E1E] tabular-nums">
                            {ringkasan.total_alfa ?? 0}
                        </div>
                        <p className="text-[11px] text-[#3F463F]">Tanpa keterangan</p>
                    </div>
                </div>

                {/* 4. View Switcher */}
                <div className="flex items-center gap-2 border-b border-[#C5CEE3] pb-3">
                    <button
                        type="button"
                        onClick={() => setTabView('perMapel')}
                        className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition ${
                            tabView === 'perMapel'
                                ? 'bg-[#002114] text-white'
                                : 'bg-[#E8EEFF] border border-[#C5CEE3] text-[#111C2D] hover:bg-white'
                        }`}
                    >
                        Riwayat Harian per Mapel ({dailyRecords.length} Hari)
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

                {/* 5A. Tab Per Hari & Mapel */}
                {tabView === 'perMapel' && (
                    <div className="space-y-5">
                        {dailyRecords.length === 0 ? (
                            <div className="rounded-[24px] border border-[#C5CEE3] bg-[#E8EEFF] p-8 text-center">
                                <CalendarDays className="w-10 h-10 text-[#3F463F]/40 mx-auto mb-2" />
                                <p className="text-sm font-bold text-[#111C2D]">
                                    Belum ada sesi pembelajaran pada rentang tanggal ini.
                                </p>
                            </div>
                        ) : (
                            dailyRecords.map((day) => (
                                <div
                                    key={day.tanggal}
                                    className={`rounded-[24px] border p-4 sm:p-6 space-y-4 ${
                                        day.is_hari_ini
                                            ? 'border-2 border-[#143823] bg-white'
                                            : 'border-[#C5CEE3] bg-[#E8EEFF]'
                                    }`}
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#C5CEE3]">
                                        <div className="flex items-center gap-2">
                                            <CalendarDays className="w-4 h-4 text-[#006C4A]" />
                                            <h2 className="font-extrabold text-base text-[#111C2D]">
                                                {day.tanggal_label}
                                            </h2>
                                            {day.is_hari_ini && (
                                                <span className="rounded-full bg-[#143823] px-2.5 py-0.5 text-[10px] font-bold text-[#82F5C1]">
                                                    Hari Ini
                                                </span>
                                            )}
                                        </div>
                                        <span className="text-xs font-bold text-[#006C4A]">
                                            {day.sesi_terabsen} / {day.total_sesi} Mapel Sudah Diabsen
                                        </span>
                                    </div>

                                    <div className="space-y-3">
                                        {day.sesi_list.map((s) => {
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
                                                            {isOpen ? (
                                                                <ChevronUp className="w-4 h-4 text-[#006C4A]" />
                                                            ) : (
                                                                <ChevronDown className="w-4 h-4 text-[#3F463F]" />
                                                            )}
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
                                </div>
                            ))
                        )}
                    </div>
                )}

                {/* 5B. Tab Rekap Per Siswa */}
                {tabView === 'rekapSiswa' && (
                    <div className="rounded-[24px] border border-[#C5CEE3] bg-[#E8EEFF] overflow-hidden">
                        <div className="p-4 sm:p-5 border-b border-[#C5CEE3] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="flex items-center gap-2">
                                <Users className="w-5 h-5 text-[#006C4A]" />
                                <h2 className="font-bold text-base text-[#111C2D]">
                                    Akumulasi Kehadiran Siswa ({filteredRekapSiswa.length})
                                </h2>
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

