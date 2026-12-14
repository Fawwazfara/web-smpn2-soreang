import { useState, useMemo, useCallback, useEffect } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import {
    AlertTriangle,
    ArrowLeft,
    BookOpen,
    BookOpenText,
    CalendarDays,
    CalendarX2,
    Check,
    CheckCheck,
    CheckCircle2,
    ChevronRight,
    Clock,
    DoorOpen,
    ExternalLink,
    FileCheck,
    HeartPulse,
    KeyRound,
    Lock,
    Pencil,
    RefreshCw,
    Save,
    Search,
    SearchX,
    ShieldCheck,
    UserCheck,
    Users,
    X,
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
    H: { label: 'H', fullLabel: 'Hadir', title: 'Hadir', activeClass: 'bg-[#006C4A] text-white shadow-border', badgeClass: 'bg-[#82F5C1]/50 text-[#002114]' },
    S: { label: 'S', fullLabel: 'Sakit', title: 'Sakit', activeClass: 'bg-[#263147] text-white shadow-border', badgeClass: 'bg-[#263147]/15 text-[#263147]' },
    I: { label: 'I', fullLabel: 'Izin', title: 'Izin', activeClass: 'bg-[#143823] text-[#82F5C1] shadow-border', badgeClass: 'bg-[#006C4A]/15 text-[#006C4A]' },
    A: { label: 'A', fullLabel: 'Alfa', title: 'Alfa', activeClass: 'bg-[#C41E1E] text-white shadow-border', badgeClass: 'bg-[#C41E1E]/15 text-[#C41E1E]' },
};

const AVATAR_COLORS = [
    'bg-[#143823] text-[#82F5C1]',
    'bg-[#006C4A] text-white',
    'bg-[#263147] text-white',
    'bg-[#002114] text-[#82F5C1]',
];

function formatSessionMeta(sesi) {
    const jam = sesi.jam_pelajaran;
    const mulai = jam?.mulai ? jam.mulai.slice(0, 5) : (jam?.waktu_mulai ?? '');
    const selesai = jam?.selesai ? jam.selesai.slice(0, 5) : (jam?.waktu_selesai ?? '');
    const waktu = mulai && selesai ? `${mulai} – ${selesai}` : '—';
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

    return { mulai, selesai, waktu, jamLabel, kelas, mapel, ruang };
}

function getStatusBadge(sesi, mulai, selesai) {
    if (sesi.status_absen === 'sudah_diabsen' || sesi.sudah_diabsen) {
        return {
            key: 'sudah_diabsen',
            label: 'Sudah Diabsen',
            subtext: sesi.bisa_absen === false
                ? 'Terkunci — Jam selesai • Ketuk lihat rekap'
                : 'Masih dalam jam jadwal • Ketuk lihat/edit',
            cardClass: 'border-[#006C4A]/40 bg-[#F5F8FF] hover:bg-white',
            badgeClass: 'bg-[#82F5C1] text-[#002114]',
            Icon: sesi.bisa_absen === false ? Lock : CheckCircle2,
            iconClass: 'text-[#006C4A]',
            pulse: false,
        };
    }

    if (sesi.status_absen === 'terlewat' || sesi.status_waktu === 'selesai') {
        return {
            key: 'terlewat',
            label: 'Terkunci • Jam Selesai',
            subtext: mulai && selesai
                ? `Jadwal ${mulai}–${selesai} WIB berakhir • Ketuk lihat siswa`
                : 'Jam jadwal telah berakhir • Ketuk lihat siswa',
            cardClass: 'border-[#C5CEE3] bg-[#E8EEFF] hover:bg-[#F5F8FF] opacity-85',
            badgeClass: 'bg-[#CFD9F0] text-[#3F463F]',
            Icon: Lock,
            iconClass: 'text-[#3F463F]/60',
            pulse: false,
        };
    }

    if (sesi.status_absen === 'belum_jamnya' || sesi.bisa_absen === false) {
        return {
            key: 'belum_jamnya',
            label: 'Terkunci • Belum Jamnya',
            subtext: mulai ? `Mulai ${mulai} WIB • Ketuk untuk lihat siswa` : 'Jadwal belum mulai • Ketuk untuk lihat siswa',
            cardClass: 'border-[#C5CEE3] bg-[#E8EEFF] hover:bg-[#F5F8FF] opacity-85',
            badgeClass: 'bg-[#CFD9F0] text-[#263147]',
            Icon: Lock,
            iconClass: 'text-[#263147]/70',
            pulse: false,
        };
    }

    return {
        key: 'bisa_mulai',
        label: 'Terbuka • Bisa Absen',
        subtext: 'Sedang jam mengajar • Ketuk untuk absen',
        cardClass: 'border-2 border-[#006C4A] bg-white hover:bg-[#F5F8FF] shadow-border-hover',
        badgeClass: 'bg-[#006C4A] text-white',
        Icon: Clock,
        iconClass: 'text-[#006C4A]',
        pulse: true,
    };
}

function getCatatanPlaceholder(status) {
    if (status === 'S') return 'Keterangan sakit (mis. Demam)...';
    if (status === 'I') return 'Keterangan izin (mis. Lomba antar sekolah)...';
    if (status === 'A') return 'Keterangan alfa (opsional)...';
    return 'Tambah catatan (opsional)...';
}

function buildInitialAttendance(siswas, absenMap) {
    const init = {};
    siswas.forEach((s) => {
        const existing = absenMap[s.id];
        init[s.id] = {
            status: existing?.status ?? null,
            catatan: existing?.catatan ?? '',
        };
    });
    return init;
}

/* ─────────────────── sub-components ─────────────────── */
function SessionCard({ sesi, onClick }) {
    const { mulai, selesai, waktu, jamLabel, kelas, mapel, ruang } = formatSessionMeta(sesi);
    const meta = getStatusBadge(sesi, mulai, selesai);
    const StatusIcon = meta.Icon;

    return (
        <button
            type="button"
            onClick={onClick}
            className={`text-left w-full cursor-pointer p-4 sm:p-5 rounded-[24px] border flex flex-col justify-between transition-[transform,border-color,background-color,box-shadow] duration-150 ease-out motion-safe:enabled:active:scale-[0.98] ${meta.cardClass}`}
        >
            <div className="flex items-start justify-between gap-3 w-full">
                <div className="flex flex-col min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-extrabold text-lg leading-tight text-[#111C2D]">
                            Kelas {kelas}
                        </span>
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${meta.badgeClass}`}>
                            {meta.pulse && <span className="w-1.5 h-1.5 rounded-full bg-[#82F5C1] motion-safe:animate-pulse" />}
                            {meta.label}
                        </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 mt-2">
                        <span className="px-2 py-0.5 rounded bg-[#143823] text-[#82F5C1] text-[11px] font-bold">
                            {mapel}
                        </span>
                        <span className="text-[#C5CEE3]">|</span>
                        <span className="text-xs text-[#3F463F]">{ruang}</span>
                    </div>
                    {sesi.guru_pengganti && (
                        <p className="text-[11px] font-semibold text-[#006C4A] mt-1.5">
                            Pengganti: {sesi.guru_pengganti.nama}
                        </p>
                    )}
                </div>
                <StatusIcon className={`w-5 h-5 shrink-0 mt-0.5 ${meta.iconClass}`} />
            </div>

            <div className="mt-4 pt-3 border-t border-[#C5CEE3] w-full flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold tabular-nums text-[#111C2D]">
                            {waktu} WIB
                        </span>
                        {jamLabel && (
                            <span className="px-2 py-0.5 rounded-md bg-white border border-[#C5CEE3] text-[#143823] text-[10.5px] font-bold">
                                {jamLabel}
                            </span>
                        )}
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#006C4A] shrink-0" />
                </div>
                <span className="text-[11px] font-medium text-[#3F463F]">
                    {meta.subtext}
                </span>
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

function TokenStatusBadges({ existing, attStatus }) {
    const hasToken = existing?.konfirmasi_token && ['A', 'S', 'I'].includes(existing?.status);

    if (hasToken) {
        return (
            <div className="inline-flex flex-wrap items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#E8EEFF] border border-[#C5CEE3] text-[#111C2D] text-[11px] font-semibold">
                <KeyRound className="w-3.5 h-3.5 text-[#006C4A] shrink-0" />
                <span className="font-mono">{existing.konfirmasi_token.slice(0, 8)}...</span>
                <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                        existing.status_konfirmasi === 'terkonfirmasi'
                            ? 'bg-[#82F5C1] text-[#002114]'
                            : 'bg-amber-100 text-amber-800'
                    }`}
                >
                    {existing.status_konfirmasi}
                </span>
                <a
                    href={`/konfirmasi/${existing.konfirmasi_token}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-0.5 text-[#006C4A] hover:text-[#143823] font-bold underline transition-colors"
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
                        className="inline-flex items-center gap-0.5 text-[#263147] hover:text-[#006C4A] font-bold underline transition-colors"
                        title="Lihat berkas bukti yang diunggah orang tua"
                    >
                        <span>Lihat Bukti</span>
                    </a>
                )}
            </div>
        );
    }

    if (attStatus === 'H') {
        return (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#82F5C1]/35 text-[#002114] text-[11px] font-semibold">
                <Check className="w-3.5 h-3.5 shrink-0" />
                Tervalidasi
            </div>
        );
    }

    return <span className="text-[#3F463F]/50 text-xs">—</span>;
}

function PinLockedTitipanCard({ sesi, pinValue, onPinChange, onUnlock, unlocking, errorText }) {
    const { waktu, jamLabel, kelas, mapel, ruang } = formatSessionMeta(sesi);

    return (
        <form
            onSubmit={onUnlock}
            className="rounded-[24px] border-2 border-[#143823] bg-white p-4 sm:p-5 shadow-border-hover flex flex-col justify-between gap-4"
        >
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-extrabold text-lg leading-tight text-[#111C2D]">
                            Kelas {kelas}
                        </span>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#143823] text-[#82F5C1] text-[11px] font-bold">
                            <Lock className="w-3 h-3 shrink-0" />
                            Titipan • Terkunci PIN
                        </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 mt-2">
                        <span className="px-2 py-0.5 rounded bg-[#006C4A] text-white text-[11px] font-bold">
                            {mapel}
                        </span>
                        <span className="text-[#C5CEE3]">|</span>
                        <span className="text-xs text-[#3F463F]">{ruang}</span>
                    </div>
                    {sesi.guru?.nama && (
                        <p className="text-[11px] font-semibold text-[#3F463F] mt-1.5">
                            Guru pengampu: <strong className="text-[#111C2D]">{sesi.guru.nama}</strong>
                        </p>
                    )}
                    <div className="mt-2 flex items-center gap-2 flex-wrap text-xs font-bold tabular-nums text-[#111C2D]">
                        <span>{waktu} WIB</span>
                        {jamLabel && (
                            <span className="px-2 py-0.5 rounded-md bg-[#E8EEFF] border border-[#C5CEE3] text-[#143823] text-[10.5px] font-bold">
                                {jamLabel}
                            </span>
                        )}
                    </div>
                </div>
                <KeyRound className="w-5 h-5 text-[#143823] shrink-0 mt-0.5" />
            </div>

            <div className="pt-3 border-t border-[#C5CEE3] space-y-2">
                <div className="flex items-center gap-2">
                    <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={pinValue}
                        onChange={(e) => onPinChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="Masukkan 6 digit PIN..."
                        className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-[#C5CEE3] bg-[#F5F8FF] font-mono text-sm font-bold tracking-widest text-[#111C2D] placeholder:font-sans placeholder:tracking-normal placeholder:font-normal focus:outline-none focus:bg-white focus:border-[#006C4A] focus:ring-1 focus:ring-[#006C4A]"
                    />
                    <button
                        type="submit"
                        disabled={unlocking || pinValue.length !== 6}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#002114] hover:bg-[#143823] text-white text-xs font-bold transition disabled:opacity-50 shrink-0"
                    >
                        <KeyRound className="w-3.5 h-3.5 text-[#82F5C1]" />
                        <span>{unlocking ? 'Membuka...' : 'Buka Kelas'}</span>
                    </button>
                </div>
                {errorText && (
                    <p className="text-[11px] font-semibold text-[#C41E1E]">{errorText}</p>
                )}
            </div>
        </form>
    );
}

function LockedOverviewCard({ sesi }) {
    const { waktu, jamLabel, kelas, mapel, ruang } = formatSessionMeta(sesi);

    return (
        <div className="text-left w-full p-4 sm:p-5 rounded-[24px] border border-[#C5CEE3] bg-[#E8EEFF]/80 opacity-85 flex flex-col justify-between cursor-not-allowed">
            <div className="flex items-start justify-between gap-3 w-full">
                <div className="flex flex-col min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-extrabold text-lg leading-tight text-[#111C2D]">
                            Kelas {kelas}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#CFD9F0] text-[#263147] text-[11px] font-bold">
                            <Lock className="w-3 h-3 shrink-0" />
                            Terkunci
                        </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 mt-2">
                        <span className="px-2 py-0.5 rounded bg-[#263147] text-white text-[11px] font-bold">
                            {mapel}
                        </span>
                        <span className="text-[#C5CEE3]">|</span>
                        <span className="text-xs text-[#3F463F]">{ruang}</span>
                    </div>
                    {sesi.guru?.nama && (
                        <p className="text-[11px] text-[#3F463F] mt-1.5">
                            Pengampu: {sesi.guru.nama}
                        </p>
                    )}
                </div>
                <Lock className="w-5 h-5 shrink-0 mt-0.5 text-[#263147]/65" />
            </div>

            <div className="mt-4 pt-3 border-t border-[#C5CEE3] flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-bold tabular-nums text-[#111C2D]">
                    {waktu} WIB
                </span>
                {jamLabel && (
                    <span className="px-2 py-0.5 rounded-md bg-white border border-[#C5CEE3] text-[#143823] text-[10.5px] font-bold">
                        {jamLabel}
                    </span>
                )}
            </div>
        </div>
    );
}

/* ─────────────────── main page ─────────────────── */
export default function Index({
    sesi,
    sesiBerjalan = [],
    piketMode = { active: false, shift: 'pagi', shift_label: 'Pagi', has_piket_today: false, titipan_terkunci: [], kelas_terkunci: [] },
    siswas = [],
    absenMap = {},
}) {
    const { errors } = usePage().props;

    const canAttend = sesi ? sesi.bisa_absen !== false : false;
    const isAlreadyRecorded = Boolean(sesi?.sudah_diabsen);

    // Attendance state: siswa_id -> { status, catatan }
    const [attendance, setAttendance] = useState(() => buildInitialAttendance(siswas, absenMap));
    const [jurnalKbm, setJurnalKbm] = useState(sesi?.alasan ?? '');
    const [isEditing, setIsEditing] = useState(() => Boolean(sesi && canAttend && !isAlreadyRecorded));
    const [search, setSearch] = useState('');
    const [filterStatus, setFilterStatus] = useState('all');
    const [saving, setSaving] = useState(false);
    const [pinInputs, setPinInputs] = useState({});
    const [unlockingTarget, setUnlockingTarget] = useState(null);
    const [pinErrorTarget, setPinErrorTarget] = useState(null);

    useEffect(() => {
        setAttendance(buildInitialAttendance(siswas, absenMap));
        setJurnalKbm(sesi?.alasan ?? '');
        setIsEditing(Boolean(sesi && sesi.bisa_absen !== false && !sesi.sudah_diabsen));
        setSearch('');
        setFilterStatus('all');
    }, [sesi?.id, sesi?.sudah_diabsen, sesi?.bisa_absen, sesi?.alasan, siswas, absenMap]);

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

    const handleCancelEdit = () => {
        setAttendance(buildInitialAttendance(siswas, absenMap));
        setJurnalKbm(sesi?.alasan ?? '');
        setIsEditing(false);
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
        if (!sesi || !canAttend || !isEditing) return;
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
                onSuccess: () => setIsEditing(false),
                onFinish: () => setSaving(false),
            }
        );
    };

    const navigateToSesi = (s) => {
        router.get(route('guru.absen-sesi.show', s.id));
    };

    const handleUnlockTitipan = (e, titipan) => {
        e.preventDefault();
        const targetSesiId = titipan.kode_sesi_id ?? titipan.id;
        const kode = pinInputs[titipan.id] ?? '';
        if (kode.length !== 6) return;

        setUnlockingTarget(titipan.id);
        setPinErrorTarget(null);
        router.post(
            route('piket.klaim-kode'),
            { kode, sesi_id: targetSesiId },
            {
                preserveScroll: true,
                onError: () => {
                    setPinErrorTarget(titipan.id);
                },
                onFinish: () => {
                    setUnlockingTarget(null);
                },
            }
        );
    };

    const orderedTeachingSessions = useMemo(() => {
        if (piketMode?.active) {
            return sesiBerjalan;
        }

        const priority = (item) => {
            if (item.bisa_absen !== false && !item.sudah_diabsen) return 0;
            if (item.bisa_absen !== false && item.sudah_diabsen) return 1;
            if (item.sudah_diabsen) return 2;
            if (item.status_absen === 'belum_jamnya') return 3;
            return 4;
        };

        return [...sesiBerjalan].sort((a, b) => priority(a) - priority(b));
    }, [sesiBerjalan, piketMode?.active]);

    const unlockedPiketSessions = useMemo(() => {
        if (!piketMode?.active) return [];
        return sesiBerjalan.filter((s) => Boolean(s.guru_pengganti_id));
    }, [sesiBerjalan, piketMode?.active]);

    const listSummary = useMemo(() => {
        return sesiBerjalan.reduce(
            (acc, item) => {
                if (item.status_absen === 'sudah_diabsen' || item.sudah_diabsen) acc.sudah++;
                else if (item.status_absen === 'terlewat' || item.status_waktu === 'selesai') acc.selesai++;
                else if (item.status_absen === 'belum_jamnya' || item.bisa_absen === false) acc.belumJam++;
                else acc.siap++;
                return acc;
            },
            { siap: 0, sudah: 0, belumJam: 0, selesai: 0 }
        );
    }, [sesiBerjalan]);

    const sesiMeta = sesi ? formatSessionMeta(sesi) : null;
    const sesiBadge = sesi ? getStatusBadge(sesi, sesiMeta?.mulai, sesiMeta?.selesai) : null;
    const canModifyForm = Boolean(sesi && canAttend && isEditing);

    /* ── Render ── */
    return (
        <AuthenticatedLayout>
            <Head title="Presensi Siswa / KBM - SiSADA" />

            <div className="w-full space-y-5 text-left">
                {/* Page Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111C2D] tracking-tight">
                            Presensi Siswa / KBM
                        </h1>
                        <p className="text-sm text-[#3F463F] mt-1">
                            {sesi
                                ? `Rekap dan presensi kelas ${sesiMeta.kelas} — ${sesiMeta.mapel}.`
                                : 'Pilih kelas yang Anda ajar hari ini untuk mulai absen atau melihat rekap siswa.'}
                        </p>
                    </div>

                    {sesi && (
                        <Link
                            href={route('guru.absen-sesi.index')}
                            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#E8EEFF] hover:bg-white border border-[#C5CEE3] text-[#111C2D] text-xs font-bold transition-colors self-start sm:self-auto shrink-0"
                        >
                            <ArrowLeft className="w-4 h-4 text-[#006C4A]" />
                            Kembali ke Daftar Kelas
                        </Link>
                    )}
                </div>

                {/* Error Alert if blocked by backend */}
                {errors?.sesi && (
                    <div className="rounded-2xl border border-[#C41E1E]/30 bg-[#C41E1E]/10 px-4 py-3 text-sm font-semibold text-[#C41E1E] flex items-center gap-2.5">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>{errors.sesi}</span>
                    </div>
                )}

                {/* ══════════════ VIEW 1: DAFTAR KELAS SAAT BELUM KLIK KELAS ══════════════ */}
                {!sesi && (
                    <>
                        {piketMode?.active ? (
                            <div className="space-y-5">
                                <div className="rounded-[24px] border-2 border-[#143823] bg-[#143823] p-5 text-white shadow-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                    <div className="flex items-start gap-3.5">
                                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#006C4A] text-[#82F5C1]">
                                            <ShieldCheck className="w-5 h-5" />
                                        </div>
                                        <div>
                                            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#82F5C1] px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-[#002114]">
                                                Mode Tugas Piket ({piketMode.shift_label})
                                            </span>
                                            <h2 className="mt-1.5 text-base sm:text-lg font-extrabold text-white">
                                                Seluruh Kelas Terkunci Saat Jadwal Piket
                                            </h2>
                                            <p className="text-xs text-[#E8EEFF]/80 mt-0.5 leading-relaxed">
                                                Jadwal mengajar pribadi tidak dimunculkan ke atas. Masukkan PIN 6 digit dari guru yang menitipkan kelas untuk membuka absensi.
                                            </p>
                                        </div>
                                    </div>
                                    <div className="shrink-0 rounded-xl border border-white/15 bg-[#002114]/70 px-3.5 py-2 text-center">
                                        <div className="font-mono text-lg font-extrabold text-[#82F5C1] tabular-nums">
                                            {(piketMode.titipan_terkunci?.length ?? 0) + unlockedPiketSessions.length}
                                        </div>
                                        <div className="text-[10px] font-bold uppercase text-[#E8EEFF]/80">
                                            Kelas Titipan
                                        </div>
                                    </div>
                                </div>

                                {(piketMode.titipan_terkunci?.length > 0 || unlockedPiketSessions.length > 0) && (
                                    <div className="bg-[#E8EEFF] rounded-[24px] p-4 sm:p-6 shadow-border border border-[#C5CEE3] space-y-4">
                                        <div className="flex items-center justify-between gap-2 flex-wrap">
                                            <div className="flex items-center gap-2">
                                                <KeyRound className="w-5 h-5 text-[#143823] shrink-0" />
                                                <h2 className="font-bold text-base text-[#111C2D]">
                                                    Kelas Titipan (Di Atas • Butuh PIN 6 Digit)
                                                </h2>
                                            </div>
                                            <span className="rounded-full bg-[#143823] px-3 py-1 text-[11px] font-bold text-[#82F5C1]">
                                                {piketMode.titipan_terkunci?.length ?? 0} Terkunci PIN • {unlockedPiketSessions.length} Terbuka
                                            </span>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                                            {unlockedPiketSessions.map((s) => (
                                                <SessionCard
                                                    key={`open-${s.id}`}
                                                    sesi={s}
                                                    onClick={() => navigateToSesi(s)}
                                                />
                                            ))}

                                            {(piketMode.titipan_terkunci ?? []).map((titipan) => (
                                                <PinLockedTitipanCard
                                                    key={`pin-${titipan.id}`}
                                                    sesi={titipan}
                                                    pinValue={pinInputs[titipan.id] ?? ''}
                                                    onPinChange={(val) =>
                                                        setPinInputs((prev) => ({ ...prev, [titipan.id]: val }))
                                                    }
                                                    onUnlock={(e) => handleUnlockTitipan(e, titipan)}
                                                    unlocking={unlockingTarget === titipan.id}
                                                    errorText={pinErrorTarget === titipan.id ? errors?.kode : null}
                                                />
                                            ))}
                                        </div>
                                    </div>
                                )}

                                <div className="bg-[#E8EEFF] rounded-[24px] p-4 sm:p-6 shadow-border border border-[#C5CEE3] space-y-4">
                                    <div className="flex items-center justify-between gap-2 flex-wrap">
                                        <div className="flex items-center gap-2">
                                            <Lock className="w-5 h-5 text-[#263147] shrink-0" />
                                            <h2 className="font-bold text-base text-[#111C2D]">
                                                Semua Kelas Lainnya (Terkunci)
                                            </h2>
                                        </div>
                                        <span className="rounded-full bg-[#CFD9F0] px-3 py-1 text-[11px] font-bold text-[#263147]">
                                            {piketMode.kelas_terkunci?.length ?? 0} Kelas Terkunci
                                        </span>
                                    </div>

                                    {(piketMode.kelas_terkunci?.length ?? 0) === 0 ? (
                                        <p className="text-xs text-[#3F463F]">
                                            Tidak ada kelas terkunci lainnya untuk hari ini.
                                        </p>
                                    ) : (
                                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
                                            {(piketMode.kelas_terkunci ?? []).map((k) => (
                                                <LockedOverviewCard key={`locked-${k.id}`} sesi={k} />
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        ) : orderedTeachingSessions.length === 0 ? (
                            <div className="bg-[#E8EEFF] rounded-[24px] p-8 shadow-border border border-[#C5CEE3] text-center">
                                <CalendarX2 className="w-12 h-12 text-[#3F463F]/40 mb-3 mx-auto" />
                                <p className="text-[#111C2D] font-bold">Tidak ada jadwal mengajar hari ini.</p>
                                <p className="text-[#3F463F] text-sm mt-1">Jadwal sesi kosong atau belum digenerate oleh admin.</p>
                            </div>
                        ) : (
                            <div className="bg-[#E8EEFF] rounded-[24px] p-4 sm:p-6 shadow-border border border-[#C5CEE3] space-y-4">
                                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                                    <div className="flex items-center gap-2">
                                        <CalendarDays className="w-5 h-5 text-[#006C4A] shrink-0" />
                                        <h2 className="font-bold text-base text-[#111C2D]">
                                            Daftar Kelas Mengajar Hari Ini ({orderedTeachingSessions.length})
                                        </h2>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#006C4A] text-white">
                                            Siap Diabsen: {listSummary.siap}
                                        </span>
                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#82F5C1] text-[#002114]">
                                            Sudah Diabsen: {listSummary.sudah}
                                        </span>
                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#CFD9F0] text-[#263147]">
                                            Terkunci: {listSummary.belumJam + listSummary.selesai}
                                        </span>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
                                    {orderedTeachingSessions.map((s) => (
                                        <SessionCard
                                            key={s.id}
                                            sesi={s}
                                            onClick={() => navigateToSesi(s)}
                                        />
                                    ))}
                                </div>
                            </div>
                        )}
                    </>
                )}

                {/* ══════════════ VIEW 2: DETAIL KELAS, REKAP & FORM ABSEN (SETELAH KLIK KELAS) ══════════════ */}
                {sesi && (
                    <>
                        {/* Rombel Detail Banner */}
                        <div className="relative overflow-hidden rounded-[24px] bg-[#E8EEFF] shadow-border border border-[#C5CEE3]">
                            <div className="h-2 w-full bg-[#143823]" />
                            <div className="p-4 sm:p-6 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
                                <div className="flex flex-col sm:flex-row sm:items-center gap-4 w-full">
                                    <div className="flex sm:flex-col items-center justify-between sm:justify-center p-3 sm:p-4 rounded-xl bg-[#F5F8FF] border border-[#C5CEE3] min-w-[110px] text-center">
                                        <div>
                                            <span className="text-[11px] font-bold uppercase tracking-widest text-[#006C4A] block">Rombel</span>
                                            <span className="text-2xl font-extrabold text-[#111C2D] leading-tight">
                                                {sesiMeta.kelas}
                                            </span>
                                        </div>
                                        <span className="text-[11px] text-[#3F463F] sm:mt-1 tabular-nums">{siswas.length} Siswa</span>
                                    </div>

                                    <div className="flex flex-col space-y-2 flex-1 min-w-0">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#002114] text-[#82F5C1] text-[11px] font-bold uppercase tracking-wider">
                                                <BookOpen className="w-3.5 h-3.5 shrink-0" />
                                                {sesiMeta.mapel}
                                            </span>
                                            {sesiBadge && (
                                                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold ${sesiBadge.badgeClass}`}>
                                                    {sesiBadge.label}
                                                </span>
                                            )}
                                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F5F8FF] border border-[#C5CEE3] text-[#111C2D] text-[11px] font-semibold tabular-nums">
                                                <Clock className="w-3.5 h-3.5 text-[#006C4A] shrink-0" />
                                                {sesiMeta.waktu} WIB
                                            </span>
                                            {sesiMeta.jamLabel && (
                                                <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#E3F5EC] border border-[#006C4A]/20 text-[#143823] text-[11px] font-bold">
                                                    {sesiMeta.jamLabel}
                                                </span>
                                            )}
                                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F5F8FF] border border-[#C5CEE3] text-[#111C2D] text-[11px] font-semibold">
                                                <DoorOpen className="w-3.5 h-3.5 text-[#006C4A] shrink-0" />
                                                {sesiMeta.ruang}
                                            </span>
                                        </div>

                                        <div className="flex items-center gap-2 text-[#3F463F] text-[13px]">
                                            <span className="text-[11px] font-bold uppercase text-[#006C4A]">Status:</span>
                                            <span>
                                                {sesi.guru_pengganti
                                                    ? `Diwakilkan oleh ${sesi.guru_pengganti.nama}`
                                                    : !canAttend
                                                      ? sesi.status_waktu === 'selesai'
                                                          ? `Jam jadwal telah berakhir (${sesiMeta.waktu} WIB)`
                                                          : `Jadwal belum dimulai (mulai pukul ${sesiMeta.mulai || '—'} WIB)`
                                                      : isAlreadyRecorded && !isEditing
                                                        ? 'Presensi telah disimpan — mode lihat rekap'
                                                        : isAlreadyRecorded && isEditing
                                                          ? 'Mode edit presensi aktif'
                                                          : 'Siap mengisi presensi kelas'}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0 w-full lg:w-auto">
                                    {canAttend && isAlreadyRecorded && !isEditing && (
                                        <button
                                            type="button"
                                            onClick={() => setIsEditing(true)}
                                            className="inline-flex items-center justify-center gap-1.5 sm:gap-2 px-4 py-2.5 rounded-lg bg-[#002114] text-white hover:bg-[#143823] shadow-border transition-[transform,background-color] duration-150 ease-out motion-safe:enabled:active:scale-[0.96] text-xs font-semibold flex-1 sm:flex-initial whitespace-nowrap"
                                        >
                                            <Pencil className="w-4 h-4 shrink-0 text-[#82F5C1]" />
                                            <span>Edit Absen</span>
                                        </button>
                                    )}

                                    {canModifyForm && (
                                        <button
                                            type="button"
                                            onClick={handleMarkAllHadir}
                                            className="inline-flex items-center justify-center gap-1.5 sm:gap-2 ps-3 pe-3.5 py-2.5 rounded-lg bg-[#F5F8FF] text-[#111C2D] hover:bg-white shadow-border border border-[#C5CEE3] transition-[transform,background-color] duration-150 ease-out motion-safe:enabled:active:scale-[0.96] text-xs font-semibold flex-1 sm:flex-initial whitespace-nowrap"
                                        >
                                            <CheckCheck className="w-4 h-4 shrink-0 text-[#006C4A]" />
                                            <span>Tandai Semua Hadir</span>
                                        </button>
                                    )}

                                    {canAttend && isAlreadyRecorded && isEditing && (
                                        <button
                                            type="button"
                                            onClick={handleCancelEdit}
                                            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-[#C5CEE3] bg-white text-[#111C2D] hover:bg-[#F5F8FF] text-xs font-semibold flex-1 sm:flex-initial whitespace-nowrap"
                                        >
                                            <X className="w-4 h-4 shrink-0" />
                                            <span>Batal Edit</span>
                                        </button>
                                    )}

                                    {!sesi.guru_pengganti_id && sesi.status_waktu !== 'selesai' && !['selesai', 'dibatalkan', 'libur', 'digantikan'].includes(sesi.status) && (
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

                        {/* Banner Informasi Mode */}
                        {!canAttend && (
                            <div className="rounded-2xl border border-[#C5CEE3] bg-[#E8EEFF] px-4 py-3.5 flex items-start gap-3">
                                {sesi.status_waktu === 'selesai' ? (
                                    <Clock className="w-5 h-5 text-[#3F463F] shrink-0 mt-0.5" />
                                ) : (
                                    <Lock className="w-5 h-5 text-[#263147] shrink-0 mt-0.5" />
                                )}
                                <div className="text-xs sm:text-sm text-[#111C2D]">
                                    <p className="font-bold">
                                        {sesi.status_waktu === 'selesai'
                                            ? `Jam pelajaran kelas ini telah berakhir (${sesiMeta.waktu} WIB).`
                                            : `Jadwal kelas belum dimulai (mulai pukul ${sesiMeta.mulai || '—'} WIB).`}
                                    </p>
                                    <p className="text-[#3F463F] mt-0.5">
                                        {sesi.status_waktu === 'selesai'
                                            ? isAlreadyRecorded
                                                ? 'Anda sedang melihat rekap presensi kelas ini.'
                                                : 'Pengisian presensi hanya dapat dilakukan saat jam pelajaran berlangsung.'
                                            : 'Anda dapat melihat rekap daftar siswa kelas ini, namun pengisian absensi baru dibuka saat jam pelajaran dimulai.'}
                                    </p>
                                </div>
                            </div>
                        )}

                        {canAttend && isAlreadyRecorded && !isEditing && (
                            <div className="rounded-2xl border border-[#006C4A]/30 bg-[#82F5C1]/25 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div className="flex items-start gap-2.5 text-xs sm:text-sm text-[#002114]">
                                    <CheckCircle2 className="w-5 h-5 text-[#006C4A] shrink-0 mt-0.5" />
                                    <div>
                                        <p className="font-bold">Presensi kelas ini sudah dicatat.</p>
                                        <p className="text-[#143823] text-xs mt-0.5">
                                            Jika ada kesalahan input status siswa atau catatan, tekan tombol <strong>Edit Absen</strong> untuk memperbarui data.
                                        </p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setIsEditing(true)}
                                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#002114] text-white text-xs font-semibold hover:bg-[#143823] shrink-0 self-start sm:self-auto"
                                >
                                    <Pencil className="w-3.5 h-3.5 text-[#82F5C1]" />
                                    Edit Absen
                                </button>
                            </div>
                        )}

                        {/* Metric Pills — hanya muncul setelah kelas diklik */}
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                            <MetricPill Icon={Users} label="Total Siswa" value={counts.total} colorClass="bg-[#CFD9F0] text-[#111C2D]" />
                            <MetricPill Icon={UserCheck} label="Hadir" value={counts.H} colorClass="bg-[#82F5C1]/50 text-[#002114]" />
                            <MetricPill Icon={HeartPulse} label="Sakit" value={counts.S} colorClass="bg-[#263147]/15 text-[#263147]" />
                            <MetricPill Icon={FileCheck} label="Izin" value={counts.I} colorClass="bg-[#006C4A]/15 text-[#006C4A]" />
                            <div className="col-span-2 sm:col-span-1">
                                <MetricPill Icon={AlertTriangle} label="Alfa" value={counts.A} colorClass="bg-[#C41E1E]/15 text-[#C41E1E]" />
                            </div>
                        </div>

                        {/* Daftar Siswa Card */}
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
                                                type="button"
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

                                {canModifyForm && (
                                    <div className="flex items-center gap-2 shrink-0">
                                        {isAlreadyRecorded && (
                                            <button
                                                type="button"
                                                onClick={handleCancelEdit}
                                                disabled={saving}
                                                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-[#C5CEE3] bg-white text-[#111C2D] hover:bg-[#F5F8FF] text-xs font-semibold transition-colors disabled:opacity-50"
                                            >
                                                <X className="w-4 h-4 shrink-0" />
                                                <span>Batal</span>
                                            </button>
                                        )}
                                        <button
                                            type="button"
                                            onClick={handleSave}
                                            disabled={saving}
                                            className="inline-flex items-center justify-center gap-2 ps-3.5 pe-4 py-2.5 rounded-lg bg-[#002114] text-white font-semibold text-sm shadow-border hover:bg-[#143823] transition-[transform,background-color] duration-150 ease-out motion-safe:enabled:active:scale-[0.96] disabled:opacity-50 disabled:cursor-not-allowed flex-1 sm:flex-initial"
                                        >
                                            {saving ? (
                                                <>
                                                    <RefreshCw className="w-4 h-4 motion-safe:animate-spin" />
                                                    <span>Menyimpan...</span>
                                                </>
                                            ) : (
                                                <>
                                                    <Save className="w-4 h-4 text-[#82F5C1]" />
                                                    <span>{isAlreadyRecorded ? 'Simpan Perubahan' : 'Simpan Presensi'}</span>
                                                </>
                                            )}
                                        </button>
                                    </div>
                                )}
                            </div>

                            {/* Mobile Compact List (< md): 1 baris Nama + H S I A */}
                            <div className="md:hidden bg-[#F5F8FF] divide-y divide-[#C5CEE3]/70">
                                {filteredSiswas.length === 0 ? (
                                    <div className="py-10 px-4 text-center text-[#3F463F] text-sm">
                                        <SearchX className="w-9 h-9 text-[#C5CEE3] mx-auto mb-2" />
                                        Tidak ada siswa ditemukan.
                                    </div>
                                ) : (
                                    filteredSiswas.map((siswa, idx) => {
                                        const att = attendance[siswa.id] ?? { status: null, catatan: '' };
                                        const existing = absenMap[siswa.id];
                                        const statusMeta = att.status ? STATUS_CONFIG[att.status] : null;
                                        const hasToken = existing?.konfirmasi_token && ['A', 'S', 'I'].includes(existing?.status);

                                        return (
                                            <div
                                                key={siswa.id}
                                                className={`px-3.5 py-2.5 space-y-1.5 ${['A', 'S', 'I'].includes(att.status) ? 'bg-[#E8EEFF]/50' : ''}`}
                                            >
                                                <div className="flex items-center justify-between gap-2.5">
                                                    <div className="min-w-0 flex-1 flex items-baseline gap-1.5">
                                                        <span className="text-[11px] font-bold text-[#3F463F] tabular-nums shrink-0">
                                                            {idx + 1}.
                                                        </span>
                                                        <span className="font-semibold text-[13.5px] text-[#111C2D] truncate">
                                                            {siswa.nama}
                                                        </span>
                                                    </div>

                                                    {canModifyForm ? (
                                                        <div className="flex items-center gap-0.5 bg-[#E8EEFF] border border-[#C5CEE3] p-0.5 rounded-lg shrink-0">
                                                            {Object.entries(STATUS_CONFIG).map(([code, cfg]) => (
                                                                <button
                                                                    key={code}
                                                                    type="button"
                                                                    onClick={() => handleStatusChange(siswa.id, code)}
                                                                    title={cfg.title}
                                                                    className={`w-8 h-8 rounded-md text-xs font-bold transition-[transform,background-color,color] duration-150 ease-out motion-safe:enabled:active:scale-[0.95] ${
                                                                        att.status === code
                                                                            ? cfg.activeClass
                                                                            : 'text-[#3F463F] hover:text-[#111C2D]'
                                                                    }`}
                                                                >
                                                                    {cfg.label}
                                                                </button>
                                                            ))}
                                                        </div>
                                                    ) : (
                                                        <span className={`px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 ${
                                                            statusMeta ? statusMeta.badgeClass : 'bg-[#CFD9F0] text-[#3F463F]'
                                                        }`}>
                                                            {statusMeta ? statusMeta.fullLabel : 'Belum'}
                                                        </span>
                                                    )}
                                                </div>

                                                {canModifyForm && ['S', 'I', 'A'].includes(att.status) ? (
                                                    <div className="pl-4">
                                                        <input
                                                            type="text"
                                                            value={att.catatan}
                                                            onChange={(e) => handleCatatanChange(siswa.id, e.target.value)}
                                                            placeholder={getCatatanPlaceholder(att.status)}
                                                            className="w-full rounded-lg border border-[#C5CEE3] bg-white px-2.5 py-1.5 text-xs text-[#111C2D] placeholder:text-[#3F463F]/55 focus:border-[#006C4A] focus:outline-none focus:ring-1 focus:ring-[#006C4A]"
                                                        />
                                                    </div>
                                                ) : (
                                                    att.catatan && (
                                                        <p className="text-[11px] text-[#3F463F] pl-4">
                                                            Keterangan: {att.catatan}
                                                        </p>
                                                    )
                                                )}

                                                {hasToken && (
                                                    <div className="pl-4">
                                                        <TokenStatusBadges existing={existing} attStatus={att.status} />
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })
                                )}
                            </div>

                            {/* Desktop Table (>= md) */}
                            <div className="hidden md:block overflow-x-auto w-full bg-[#F5F8FF]">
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
                                                const statusMeta = att.status ? STATUS_CONFIG[att.status] : null;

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
                                                            {canModifyForm ? (
                                                                <div className="flex items-center justify-center gap-1.5 bg-[#E8EEFF] border border-[#C5CEE3] p-1 rounded-xl max-w-[220px] mx-auto">
                                                                    {Object.entries(STATUS_CONFIG).map(([code, cfg]) => (
                                                                        <button
                                                                            key={code}
                                                                            type="button"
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
                                                            ) : (
                                                                <div className="flex justify-center">
                                                                    <span className={`px-3 py-1 rounded-lg text-xs font-bold ${
                                                                        statusMeta ? statusMeta.badgeClass : 'bg-[#CFD9F0] text-[#3F463F]'
                                                                    }`}>
                                                                        {statusMeta ? statusMeta.fullLabel : 'Belum Dicatat'}
                                                                    </span>
                                                                </div>
                                                            )}
                                                        </td>
                                                        <td className="py-3.5 px-3 sm:px-4">
                                                            <TokenStatusBadges existing={existing} attStatus={att.status} />
                                                        </td>
                                                        <td className="py-3.5 px-3 sm:px-4">
                                                            {canModifyForm ? (
                                                                <input
                                                                    type="text"
                                                                    value={att.catatan}
                                                                    onChange={(e) => handleCatatanChange(siswa.id, e.target.value)}
                                                                    placeholder={getCatatanPlaceholder(att.status)}
                                                                    className="w-full px-2.5 py-1 text-sm bg-transparent border-b border-transparent focus:border-[#006C4A] focus:outline-none placeholder:text-[#3F463F]/40 transition-colors text-[#111C2D]"
                                                                />
                                                            ) : (
                                                                <span className="text-sm text-[#3F463F]">
                                                                    {att.catatan || '—'}
                                                                </span>
                                                            )}
                                                        </td>
                                                    </tr>
                                                );
                                            })
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* Jurnal KBM */}
                        <div className="bg-[#E8EEFF] rounded-[24px] p-4 sm:p-6 shadow-border border border-[#C5CEE3]">
                            <div className="flex items-center gap-2 mb-3">
                                <BookOpenText className="w-5 h-5 text-[#006C4A] shrink-0" />
                                <h2 className="font-bold text-base text-[#111C2D]">Jurnal KBM &amp; Catatan Sesi</h2>
                            </div>
                            <textarea
                                value={jurnalKbm}
                                onChange={(e) => setJurnalKbm(e.target.value)}
                                readOnly={!canModifyForm}
                                rows={4}
                                placeholder={
                                    canModifyForm
                                        ? 'Tulis catatan materi, kegiatan, atau kendala selama KBM berlangsung...'
                                        : 'Belum ada catatan jurnal KBM.'
                                }
                                className={`w-full px-4 py-3 rounded-lg text-sm text-[#111C2D] placeholder:text-[#3F463F]/50 border border-[#C5CEE3] resize-none transition-[border-color,background-color] duration-150 ${
                                    canModifyForm
                                        ? 'bg-[#F5F8FF] focus:outline-none focus:bg-white focus:border-[#006C4A] focus:ring-1 focus:ring-[#006C4A]'
                                        : 'bg-white/60 text-[#3F463F] cursor-default focus:outline-none'
                                }`}
                            />
                        </div>

                        {/* Action Bar di Bawah */}
                        {canModifyForm && (
                            <div className="bg-[#E8EEFF] rounded-[24px] p-4 sm:p-5 shadow-border border border-[#C5CEE3] flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5">
                                {isAlreadyRecorded && (
                                    <button
                                        type="button"
                                        onClick={handleCancelEdit}
                                        disabled={saving}
                                        className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg border border-[#C5CEE3] bg-white text-[#111C2D] hover:bg-[#F5F8FF] font-semibold text-sm transition-colors disabled:opacity-50 w-full sm:w-auto"
                                    >
                                        <X className="w-4 h-4 shrink-0" />
                                        <span>Batal</span>
                                    </button>
                                )}

                                <button
                                    type="button"
                                    onClick={handleSave}
                                    disabled={saving}
                                    className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#002114] text-white font-semibold text-sm shadow-border hover:bg-[#143823] transition-[transform,background-color] duration-150 ease-out motion-safe:enabled:active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed w-full sm:w-auto"
                                >
                                    {saving ? (
                                        <>
                                            <RefreshCw className="w-4 h-4 motion-safe:animate-spin" />
                                            <span>Menyimpan...</span>
                                        </>
                                    ) : (
                                        <>
                                            <Save className="w-4 h-4 text-[#82F5C1]" />
                                            <span>{isAlreadyRecorded ? 'Simpan Perubahan' : 'Simpan Presensi'}</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        )}
                    </>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
