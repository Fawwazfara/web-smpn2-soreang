import { useState, useMemo, useCallback } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import {
    AlertTriangle,
    BookOpen,
    BookOpenText,
    CalendarDays,
    CalendarX2,
    Check,
    CheckCheck,
    CheckCircle2,
    Clock,
    DoorOpen,
    ExternalLink,
    FileCheck,
    HeartPulse,
    KeyRound,
    RefreshCw,
    Save,
    Search,
    SearchX,
    UserCheck,
    Users,
} from 'lucide-react';

/* ─────────────────── helpers ─────────────────── */
function initials(name = '') {
    return name
        .split(' ')
        .slice(0, 2)
        .map((w) => w[0] ?? '')
        .join('')
        .toUpperCase();
}

const STATUS_CONFIG = {
    H: { label: 'H', title: 'Hadir', activeClass: 'bg-[#006C4A] text-white shadow-border' },
    S: { label: 'S', title: 'Sakit', activeClass: 'bg-[#263147] text-white shadow-border' },
    I: { label: 'I', title: 'Izin', activeClass: 'bg-[#143823] text-[#82F5C1] shadow-border' },
    A: { label: 'A', title: 'Alfa', activeClass: 'bg-[#C41E1E] text-white shadow-border' },
};

const AVATAR_COLORS = [
    'bg-[#143823] text-[#82F5C1]',
    'bg-[#006C4A] text-white',
    'bg-[#263147] text-white',
    'bg-[#002114] text-[#82F5C1]',
];

/* ─────────────────── sub-components ─────────────────── */
function SessionCard({ sesi, isActive, onClick }) {
    const jam = sesi.jam_pelajaran;
    const mulai = jam?.mulai ? jam.mulai.slice(0, 5) : (jam?.waktu_mulai ?? '');
    const selesai = jam?.selesai ? jam.selesai.slice(0, 5) : (jam?.waktu_selesai ?? '');
    const waktu = jam ? `${mulai} – ${selesai}` : '—';
    const jumlahJam = sesi.jumlah_jam ?? 1;
    const jamMulaiKe = sesi.jam_ke_mulai ?? jam?.jam_ke;
    const jamSelesaiKe = sesi.jam_ke_selesai ?? jam?.jam_ke;
    const jamLabel =
        jumlahJam > 1 && jamMulaiKe != null && jamSelesaiKe != null
            ? `Jam ke-${jamMulaiKe}–${jamSelesaiKe} (${jumlahJam} JP)`
            : jam?.jam_ke != null
              ? `Jam ke-${jam.jam_ke}`
              : null;
    const kelas = sesi.kelas?.nama ?? sesi.kelas?.nama_kelas ?? '—';
    const mapel = sesi.mapel?.nama ?? sesi.mapel?.nama_mapel ?? '—';
    const ruang = sesi.slot?.ruang ?? (kelas !== '—' ? `Ruang ${kelas}` : 'Ruang Kelas');

    return (
        <button
            type="button"
            onClick={onClick}
            className={`text-left w-full cursor-pointer p-4 rounded-2xl border flex flex-col justify-between transition-[transform,border-color,background-color,box-shadow] duration-150 ease-out motion-safe:enabled:active:scale-[0.96] ${
                isActive
                    ? 'border-[#006C4A] bg-[#F5F8FF] shadow-border-hover'
                    : 'border-[#C5CEE3] bg-[#E8EEFF] hover:bg-[#F5F8FF]'
            }`}
        >
            <div className="flex items-start justify-between w-full">
                <div className="flex flex-col">
                    <div className="flex items-center gap-2 flex-wrap">
                        <span className={`font-extrabold text-lg leading-tight ${isActive ? 'text-[#002114]' : 'text-[#111C2D]'}`}>
                            Kelas {kelas}
                        </span>
                        {isActive && (
                            <span className="px-2 py-0.5 rounded-full bg-[#82F5C1] text-[#002114] text-[10px] font-bold uppercase tracking-wider">
                                Terpilih
                            </span>
                        )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${isActive ? 'bg-[#143823] text-[#82F5C1]' : 'bg-[#CFD9F0] text-[#111C2D]'}`}>
                            {mapel}
                        </span>
                        <span className="text-[#C5CEE3]">|</span>
                        <span className="text-[12px] text-[#3F463F]">{ruang}</span>
                    </div>
                </div>
                {isActive ? (
                    <CheckCircle2 className="w-5 h-5 shrink-0 text-[#006C4A]" />
                ) : (
                    <Clock className="w-5 h-5 shrink-0 text-[#3F463F]/60" />
                )}
            </div>
            <div className={`mt-3 pt-2 border-t w-full flex flex-wrap items-center justify-between gap-2 ${isActive ? 'border-[#006C4A]/20' : 'border-[#C5CEE3]'}`}>
                <div className="flex items-center gap-2 flex-wrap">
                    <span className={`text-[12px] font-bold tabular-nums ${isActive ? 'text-[#006C4A]' : 'text-[#3F463F]'}`}>{waktu} WIB</span>
                    {jamLabel && (
                        <span className="px-2 py-0.5 rounded-md bg-white/80 border border-[#C5CEE3] text-[#143823] text-[10.5px] font-bold">
                            {jamLabel}
                        </span>
                    )}
                </div>
                {isActive && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#82F5C1]/50 text-[#002114] text-[11px] font-bold">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#006C4A]"></span>
                        Jam KBM Aktif
                    </span>
                )}
            </div>
        </button>
    );
}

function MetricPill({ Icon, label, value, colorClass }) {
    return (
        <div className="p-3.5 sm:p-4 rounded-[20px] bg-[#E8EEFF] shadow-border border border-[#C5CEE3] flex items-center gap-3">
            <div className={`w-10 sm:w-11 h-10 sm:h-11 rounded-xl flex items-center justify-center shrink-0 ${colorClass}`}>
                <Icon className="w-5 h-5 shrink-0" />
            </div>
            <div className="flex flex-col min-w-0">
                <span className="text-sm font-extrabold text-[#111C2D] tabular-nums truncate">
                    {label} - {value}
                </span>
            </div>
        </div>
    );
}

/* ─────────────────── main page ─────────────────── */
export default function Index({ sesi, sesiBerjalan = [], siswas = [], absenMap = {} }) {
    const { auth } = usePage().props;

    // Attendance state: siswa_id -> { status, catatan }
    const [attendance, setAttendance] = useState(() => {
        const init = {};
        siswas.forEach((s) => {
            const existing = absenMap[s.id];
            init[s.id] = {
                status: existing?.status ?? null,
                catatan: existing?.catatan ?? '',
            };
        });
        return init;
    });

    const [jurnalKbm, setJurnalKbm] = useState(sesi?.alasan ?? '');
    const [search, setSearch] = useState('');
    const [filterStatus, setFilterStatus] = useState('all');
    const [saving, setSaving] = useState(false);

    const handleStatusChange = useCallback((siswaId, status) => {
        setAttendance((prev) => ({
            ...prev,
            [siswaId]: { ...prev[siswaId], status },
        }));
    }, []);

    const handleCatatanChange = useCallback((siswaId, catatan) => {
        setAttendance((prev) => ({
            ...prev,
            [siswaId]: { ...prev[siswaId], catatan },
        }));
    }, []);

    const handleMarkAllHadir = () => {
        const next = {};
        siswas.forEach((s) => {
            next[s.id] = { status: 'H', catatan: attendance[s.id]?.catatan ?? '' };
        });
        setAttendance(next);
    };

    const counts = useMemo(() => {
        const c = { H: 0, S: 0, I: 0, A: 0, null: 0 };
        Object.values(attendance).forEach(({ status }) => {
            c[status ?? 'null']++;
        });
        return { total: siswas.length, H: c.H, S: c.S, I: c.I, A: c.A, belum: c['null'] };
    }, [attendance, siswas]);

    const filteredSiswas = useMemo(() => {
        return siswas.filter((s) => {
            const matchSearch = !search || s.nama.toLowerCase().includes(search.toLowerCase()) || s.nis.includes(search);
            const matchFilter = filterStatus === 'all' || attendance[s.id]?.status === filterStatus.toUpperCase();
            return matchSearch && matchFilter;
        });
    }, [siswas, search, filterStatus, attendance]);

    const handleSave = () => {
        if (!sesi) return;
        setSaving(true);
        const absen = siswas.map((s) => ({
            siswa_id: s.id,
            status: attendance[s.id]?.status ?? 'H',
            catatan: attendance[s.id]?.catatan ?? '',
        }));
        router.post(
            route('guru.absen-sesi.store', sesi.id),
            { absen, jurnal_kbm: jurnalKbm },
            {
                preserveScroll: true,
                onFinish: () => setSaving(false),
            }
        );
    };

    const navigateToSesi = (s) => {
        router.get(route('guru.absen-sesi.show', s.id));
    };

    const activeSesiId = sesi?.id;

    /* ── Render ── */
    return (
        <AuthenticatedLayout>
            <Head title="Presensi Siswa / KBM - SiSADA" />

            <div className="w-full space-y-6 text-left">
                {/* Standardized Page Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111C2D] tracking-tight">
                            Presensi Siswa / KBM
                        </h1>
                        <p className="text-sm text-[#3F463F] mt-1">
                            Pilih jadwal mengajar hari ini dan catat kehadiran siswa (Hadir, Sakit, Izin, Alfa) beserta jurnal KBM.
                        </p>
                    </div>
                </div>

                    {/* No sesi state */}
                    {!sesi && (
                        <div className="bg-[#E8EEFF] rounded-[24px] p-8 shadow-border border border-[#C5CEE3] text-center ui-stagger-item">
                            <CalendarX2 className="w-12 h-12 text-[#3F463F]/40 mb-3 mx-auto" />
                            <p className="text-[#111C2D] font-bold">Tidak ada jadwal mengajar hari ini.</p>
                            <p className="text-[#3F463F] text-sm mt-1">Jadwal sesi kosong atau belum digenerate oleh admin.</p>
                        </div>
                    )}

                    {/* Session Selection Grid */}
                    {sesiBerjalan.length > 0 && (
                        <div className="bg-[#E8EEFF] rounded-[24px] p-4 sm:p-6 shadow-border border border-[#C5CEE3]">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-1.5 mb-4">
                                <div className="flex items-center gap-2">
                                    <CalendarDays className="w-5 h-5 text-[#006C4A] shrink-0" />
                                    <h2 className="font-bold text-base text-[#111C2D]">Pilih Jadwal &amp; Kelas Mengajar Hari Ini</h2>
                                </div>
                                {sesi && (
                                    <div className="flex items-center gap-2">
                                        <span className="w-2 h-2 rounded-full bg-[#006C4A] motion-safe:animate-ping"></span>
                                        <span className="text-[12px] text-[#006C4A] font-semibold">
                                            Menampilkan Kelas {sesi.kelas?.nama ?? sesi.kelas?.nama_kelas ?? '-'} yang dipilih
                                        </span>
                                    </div>
                                )}
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
                                {sesiBerjalan.map((s) => (
                                    <SessionCard
                                        key={s.id}
                                        sesi={s}
                                        isActive={s.id === activeSesiId || (Array.isArray(s.sesi_ids) && s.sesi_ids.includes(activeSesiId))}
                                        onClick={() => navigateToSesi(s)}
                                    />
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Rombel Detail Banner */}
                    {sesi && (
                        <div className="relative overflow-hidden rounded-[24px] bg-[#E8EEFF] shadow-border border border-[#C5CEE3]">
                            <div className="h-2 w-full bg-[#143823]"></div>
                            <div className="p-4 sm:p-6 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
                                <div className="flex flex-col sm:flex-row sm:items-center gap-4 w-full">
                                    <div className="flex sm:flex-col items-center justify-between sm:justify-center p-3 sm:p-4 rounded-xl bg-[#F5F8FF] border border-[#C5CEE3] min-w-[110px] text-center">
                                        <div>
                                            <span className="text-[11px] font-bold uppercase tracking-widest text-[#006C4A] block">Rombel</span>
                                            <span className="text-2xl font-extrabold text-[#111C2D] leading-tight">
                                                {sesi.kelas?.nama ?? sesi.kelas?.nama_kelas ?? '—'}
                                            </span>
                                        </div>
                                        <span className="text-[11px] text-[#3F463F] sm:mt-1 tabular-nums">{siswas.length} Siswa</span>
                                    </div>
                                    <div className="flex flex-col space-y-2 flex-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#002114] text-[#82F5C1] text-[11px] font-bold uppercase tracking-wider">
                                                <BookOpen className="w-3.5 h-3.5 shrink-0" />
                                                {sesi.mapel?.nama ?? sesi.mapel?.nama_mapel ?? 'Mapel'}
                                            </span>
                                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F5F8FF] border border-[#C5CEE3] text-[#111C2D] text-[11px] font-semibold tabular-nums">
                                                <Clock className="w-3.5 h-3.5 text-[#006C4A] shrink-0" />
                                                {sesi.jam_pelajaran?.mulai ? sesi.jam_pelajaran.mulai.slice(0, 5) : (sesi.jam_pelajaran?.waktu_mulai ?? '—')} – {sesi.jam_pelajaran?.selesai ? sesi.jam_pelajaran.selesai.slice(0, 5) : (sesi.jam_pelajaran?.waktu_selesai ?? '—')} WIB
                                            </span>
                                            {(sesi.jumlah_jam ?? 1) > 1 && (
                                                <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#E3F5EC] border border-[#006C4A]/20 text-[#143823] text-[11px] font-bold">
                                                    Jam ke-{sesi.jam_ke_mulai}–{sesi.jam_ke_selesai} ({sesi.jumlah_jam} JP)
                                                </span>
                                            )}
                                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F5F8FF] border border-[#C5CEE3] text-[#111C2D] text-[11px] font-semibold">
                                                <DoorOpen className="w-3.5 h-3.5 text-[#006C4A] shrink-0" />
                                                {sesi.slot?.ruang ?? (sesi.kelas?.nama ? `Ruang Kelas ${sesi.kelas.nama}` : 'Ruang Kelas')}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-2 text-[#3F463F] text-[13px]">
                                            <span className="text-[11px] font-bold uppercase text-[#006C4A]">Status Sesi:</span>
                                            <span>
                                                {sesi.guru_pengganti
                                                    ? `Diwakilkan oleh ${sesi.guru_pengganti.nama}`
                                                    : 'Sedang berlangsung sesuai jadwal kurikulum'}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0 w-full lg:w-auto">
                                    <button
                                        type="button"
                                        onClick={handleMarkAllHadir}
                                        className="inline-flex items-center justify-center gap-1.5 sm:gap-2 ps-3 pe-3.5 py-2.5 rounded-lg bg-[#F5F8FF] text-[#111C2D] hover:bg-white shadow-border border border-[#C5CEE3] transition-[transform,background-color] duration-150 ease-out motion-safe:enabled:active:scale-[0.96] text-xs font-semibold flex-1 sm:flex-initial whitespace-nowrap"
                                    >
                                        <CheckCheck className="w-4 h-4 shrink-0 text-[#006C4A]" />
                                        <span>Tandai Semua Hadir</span>
                                    </button>
                                    {!sesi.guru_pengganti_id && (
                                        <button
                                            type="button"
                                            onClick={() => router.post(route('sesi.generate-kode', sesi.id), {}, { preserveScroll: true })}
                                            className="inline-flex items-center justify-center gap-1.5 sm:gap-2 ps-3 pe-3.5 py-2.5 rounded-lg bg-[#263147] text-white hover:bg-[#111C2D] shadow-border transition-[transform,background-color] duration-150 ease-out motion-safe:enabled:active:scale-[0.96] text-xs font-semibold flex-1 sm:flex-initial whitespace-nowrap"
                                        >
                                            <KeyRound className="w-4 h-4 shrink-0 text-[#82F5C1]" />
                                            <span>Generate Kode Pengganti</span>
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Metric Pills */}
                    {sesi && (
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                            <MetricPill Icon={Users} label="Total Siswa" value={counts.total} colorClass="bg-[#CFD9F0] text-[#111C2D]" />
                            <MetricPill Icon={UserCheck} label="Hadir" value={counts.H} colorClass="bg-[#82F5C1]/50 text-[#002114]" />
                            <MetricPill Icon={HeartPulse} label="Sakit" value={counts.S} colorClass="bg-[#263147]/15 text-[#263147]" />
                            <MetricPill Icon={FileCheck} label="Izin" value={counts.I} colorClass="bg-[#006C4A]/15 text-[#006C4A]" />
                            <div className="col-span-2 sm:col-span-1">
                                <MetricPill Icon={AlertTriangle} label="Alfa" value={counts.A} colorClass="bg-[#C41E1E]/15 text-[#C41E1E]" />
                            </div>
                        </div>
                    )}

                    {/* Attendance Table */}
                    {sesi && (
                        <div className="rounded-[24px] bg-[#E8EEFF] shadow-border border border-[#C5CEE3] overflow-hidden flex flex-col">
                            {/* Table Controls */}
                            <div className="p-4 sm:p-6 bg-[#E8EEFF] flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 border-b border-[#C5CEE3]">
                                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
                                    {/* Search */}
                                    <div className="relative w-full sm:w-72 lg:max-w-xs">
                                        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#3F463F]" />
                                        <input
                                            type="text"
                                            value={search}
                                            onChange={(e) => setSearch(e.target.value)}
                                            placeholder="Search Nama Siswa atau NIS..."
                                            className="w-full pl-9 pr-4 py-2 bg-[#F5F8FF] rounded-lg text-sm text-[#111C2D] placeholder:text-[#3F463F]/60 focus:outline-none focus:bg-white focus:border-[#006C4A] focus:ring-1 focus:ring-[#006C4A] border border-[#C5CEE3] transition-[border-color,background-color] duration-150"
                                        />
                                    </div>

                                    {/* Filter Pills */}
                                    <div className="flex items-center gap-1 bg-[#CFD9F0]/60 p-1 rounded-xl border border-[#C5CEE3] overflow-x-auto max-w-full">
                                        {[
                                            { key: 'all', label: `Semua (${counts.total})` },
                                            { key: 'h', label: `Hadir (${counts.H})` },
                                            { key: 's', label: `Sakit (${counts.S})` },
                                            { key: 'i', label: `Izin (${counts.I})` },
                                            { key: 'a', label: `Alfa (${counts.A})` },
                                        ].map(({ key, label }) => (
                                            <button
                                                key={key}
                                                onClick={() => setFilterStatus(key)}
                                                className={`shrink-0 px-3 py-1.5 rounded-lg text-[11px] font-bold transition-[transform,background-color,color] duration-150 ease-out motion-safe:enabled:active:scale-[0.96] ${
                                                    filterStatus === key
                                                        ? 'bg-[#002114] text-white shadow-2xs'
                                                        : 'text-[#3F463F] hover:text-[#111C2D]'
                                                }`}
                                            >
                                                {label}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Save Button */}
                                <button
                                    onClick={handleSave}
                                    disabled={saving}
                                    className="inline-flex items-center justify-center gap-2 ps-3.5 pe-4 py-2.5 rounded-lg bg-[#002114] text-white font-semibold text-sm shadow-border hover:bg-[#143823] transition-[transform,background-color] duration-150 ease-out motion-safe:enabled:active:scale-[0.96] disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
                                >
                                    {saving ? (
                                        <>
                                            <RefreshCw className="w-4 h-4 motion-safe:animate-spin" />
                                            Menyimpan...
                                        </>
                                    ) : (
                                        <>
                                            <Save className="w-4 h-4 text-[#82F5C1]" />
                                            Simpan Presensi
                                        </>
                                    )}
                                </button>
                            </div>

                            {/* Table */}
                            <div className="overflow-x-auto w-full bg-[#F5F8FF]">
                                <table className="w-full text-left border-collapse min-w-[800px]">
                                    <thead>
                                        <tr className="bg-[#E8EEFF]/70 border-b border-[#C5CEE3]">
                                            <th className="py-3 px-3 sm:px-4 text-[11px] font-bold uppercase text-[#3F463F] text-center w-12">No.</th>
                                            <th className="py-3 px-3 sm:px-4 text-[11px] font-bold uppercase text-[#3F463F] w-32">NIS</th>
                                            <th className="py-3 px-3 sm:px-4 text-[11px] font-bold uppercase text-[#3F463F] min-w-[200px]">Nama Lengkap Siswa</th>
                                            <th className="py-3 px-3 sm:px-4 text-[11px] font-bold uppercase text-[#3F463F] text-center min-w-[220px]">Status Kehadiran</th>
                                            <th className="py-3 px-3 sm:px-4 text-[11px] font-bold uppercase text-[#3F463F] min-w-[160px]">Token Konfirmasi</th>
                                            <th className="py-3 px-3 sm:px-4 text-[11px] font-bold uppercase text-[#3F463F] min-w-[200px]">Catatan Khusus KBM</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#C5CEE3]/60">
                                        {filteredSiswas.length === 0 ? (
                                            <tr>
                                                <td colSpan={6} className="py-12 text-center text-[#3F463F] text-sm">
                                                    <SearchX className="w-9 h-9 text-[#C5CEE3] mx-auto mb-2" />
                                                    Tidak ada siswa ditemukan.
                                                </td>
                                            </tr>
                                        ) : (
                                            filteredSiswas.map((siswa, idx) => {
                                                const att = attendance[siswa.id] ?? { status: null, catatan: '' };
                                                const colorClass = AVATAR_COLORS[idx % AVATAR_COLORS.length];
                                                const existing = absenMap[siswa.id];
                                                const hasToken = existing?.konfirmasi_token && ['A', 'S', 'I'].includes(existing?.status);

                                                return (
                                                    <tr
                                                        key={siswa.id}
                                                        className={`hover:bg-[#E8EEFF]/60 transition-colors duration-100 ${['A', 'S', 'I'].includes(att.status) ? 'bg-[#E8EEFF]/40' : ''}`}
                                                    >
                                                        <td className="py-3.5 px-3 sm:px-4 text-sm text-[#3F463F] text-center font-bold tabular-nums">{idx + 1}</td>
                                                        <td className="py-3.5 px-3 sm:px-4 text-sm text-[#3F463F] font-mono tabular-nums">{siswa.nis}</td>
                                                        <td className="py-3.5 px-3 sm:px-4">
                                                            <div className="flex items-center gap-3">
                                                                <div className={`w-8 h-8 rounded-full font-bold text-[13px] flex items-center justify-center shrink-0 ${colorClass}`}>
                                                                    {initials(siswa.nama)}
                                                                </div>
                                                                <span className="font-semibold text-[15px] text-[#111C2D]">{siswa.nama}</span>
                                                            </div>
                                                        </td>
                                                        <td className="py-3.5 px-3 sm:px-4">
                                                            <div className="flex items-center justify-center gap-1.5 bg-[#E8EEFF] border border-[#C5CEE3] p-1 rounded-xl max-w-[220px] mx-auto">
                                                                {Object.entries(STATUS_CONFIG).map(([code, cfg]) => (
                                                                    <button
                                                                        key={code}
                                                                        onClick={() => handleStatusChange(siswa.id, code)}
                                                                        title={cfg.title}
                                                                        className={`min-h-[36px] flex-1 py-1.5 rounded-lg text-[11px] font-bold transition-[transform,background-color,color] duration-150 ease-out motion-safe:enabled:active:scale-[0.96] ${
                                                                            att.status === code
                                                                                ? cfg.activeClass
                                                                                : 'text-[#3F463F] hover:text-[#111C2D]'
                                                                        }`}
                                                                    >
                                                                        {cfg.label}
                                                                    </button>
                                                                ))}
                                                            </div>
                                                        </td>
                                                        <td className="py-3.5 px-3 sm:px-4">
                                                            {hasToken ? (
                                                                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#E8EEFF] border border-[#C5CEE3] text-[#111C2D] text-[11px] font-semibold">
                                                                    <KeyRound className="w-3.5 h-3.5 text-[#006C4A] shrink-0" />
                                                                    <span className="font-mono">{existing.konfirmasi_token.slice(0, 8)}...</span>
                                                                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                                                        existing.status_konfirmasi === 'terkonfirmasi'
                                                                            ? 'bg-[#82F5C1] text-[#002114]'
                                                                            : 'bg-amber-100 text-amber-800'
                                                                    }`}>
                                                                        {existing.status_konfirmasi}
                                                                    </span>
                                                                    <a
                                                                        href={`/konfirmasi/${existing.konfirmasi_token}`}
                                                                        target="_blank"
                                                                        rel="noreferrer"
                                                                        className="ml-1 inline-flex items-center gap-0.5 text-[#006C4A] hover:text-[#143823] font-bold underline transition-colors"
                                                                        title="Buka link publik konfirmasi orang tua"
                                                                    >
                                                                        <span>Buka Link</span>
                                                                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                                                                    </a>
                                                                    {existing.bukti_path && (
                                                                        <a
                                                                            href={route('bukti-absen.show', { path: existing.bukti_path.replace(/^bukti_absen\//, '') })}
                                                                            target="_blank"
                                                                            rel="noreferrer"
                                                                            className="ml-1 inline-flex items-center gap-0.5 text-[#263147] hover:text-[#006C4A] font-bold underline transition-colors"
                                                                            title="Lihat berkas bukti yang diunggah orang tua"
                                                                        >
                                                                            <span>Lihat Bukti</span>
                                                                        </a>
                                                                    )}
                                                                </div>
                                                            ) : att.status === 'H' ? (
                                                                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#82F5C1]/35 text-[#002114] text-[11px] font-semibold">
                                                                    <Check className="w-3.5 h-3.5 shrink-0" />
                                                                    Tervalidasi
                                                                </div>
                                                            ) : (
                                                                <span className="text-[#3F463F]/40 text-[12px]">—</span>
                                                            )}
                                                        </td>
                                                        <td className="py-3.5 px-3 sm:px-4">
                                                            <input
                                                                type="text"
                                                                value={att.catatan}
                                                                onChange={(e) => handleCatatanChange(siswa.id, e.target.value)}
                                                                placeholder="Tambah catatan..."
                                                                className="w-full px-2.5 py-1 text-sm bg-transparent border-b border-transparent focus:border-[#006C4A] focus:outline-none placeholder:text-[#3F463F]/40 transition-colors text-[#111C2D]"
                                                            />
                                                        </td>
                                                    </tr>
                                                );
                                            })
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {/* Jurnal KBM */}
                    {sesi && (
                        <div className="bg-[#E8EEFF] rounded-[24px] p-4 sm:p-6 shadow-border border border-[#C5CEE3]">
                            <div className="flex items-center gap-2 mb-3">
                                <BookOpenText className="w-5 h-5 text-[#006C4A] shrink-0" />
                                <h2 className="font-bold text-base text-[#111C2D]">Jurnal KBM &amp; Catatan Sesi</h2>
                            </div>
                            <textarea
                                value={jurnalKbm}
                                onChange={(e) => setJurnalKbm(e.target.value)}
                                rows={4}
                                placeholder="Tulis catatan materi, kegiatan, atau kendala selama KBM berlangsung..."
                                className="w-full px-4 py-3 bg-[#F5F8FF] rounded-lg text-sm text-[#111C2D] placeholder:text-[#3F463F]/50 focus:outline-none focus:bg-white focus:border-[#006C4A] focus:ring-1 focus:ring-[#006C4A] border border-[#C5CEE3] resize-none transition-[border-color,background-color] duration-150"
                            />
                        </div>
                    )}
            </div>
        </AuthenticatedLayout>
    );
}

