import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, usePage } from '@inertiajs/react';
import { useMemo, useState } from 'react';

export default function Dashboard({
    stats = {},
    kelasList = [],
    absenGuruTerbaru = [],
    piketHariIni = [],
}) {
    const user = usePage().props.auth.user;
    const [tingkatFilter, setTingkatFilter] = useState('all');
    const [kelasSearch, setKelasSearch] = useState('');

    const now = new Date();
    const hour = now.getHours();
    const greeting =
        hour < 11
            ? 'Selamat Pagi'
            : hour < 15
              ? 'Selamat Siang'
              : hour < 18
                ? 'Selamat Sore'
                : 'Selamat Malam';

    const formattedToday = now.toLocaleDateString('id-ID', {
        weekday: 'long',
        day: '2-digit',
        month: 'long',
        year: 'numeric',
    });

    const tahunAjaran = stats.tahun_ajaran_aktif;
    const totalWajibAbsen = stats.total_wajib_absen ?? 0;
    const hadirHariIni = stats.hadir_hari_ini ?? 0;
    const tepatWaktu = stats.tepat_waktu_hari_ini ?? 0;
    const terlambat = stats.terlambat_hari_ini ?? 0;
    const belumAbsen = stats.belum_absen_hari_ini ?? 0;
    const hadirPct = Number(stats.persentase_hadir_hari_ini ?? 0);
    const clampedPct = Math.max(0, Math.min(100, hadirPct));

    const filteredKelas = useMemo(() => {
        return (kelasList || []).filter((item) => {
            const matchTingkat =
                tingkatFilter === 'all' || String(item.tingkat) === String(tingkatFilter);
            const q = kelasSearch.trim().toLowerCase();
            const matchSearch =
                !q ||
                item.nama?.toLowerCase().includes(q) ||
                item.wali_kelas?.nama?.toLowerCase().includes(q);
            return matchTingkat && matchSearch;
        });
    }, [kelasList, tingkatFilter, kelasSearch]);

    const radius = 44;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (clampedPct / 100) * circumference;

    return (
        <AuthenticatedLayout>
            <Head title="Dashboard Admin - SiSADA SMPN 2 Soreang" />

            <div className="space-y-5">
                {/* 1. Top Bento Command Row */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                    {/* Left: Deep Forest Admin Command Card */}
                    <section className="lg:col-span-8 relative overflow-hidden rounded-[26px] bg-[#143823] border border-[#002114] p-6 sm:p-7 text-white flex flex-col justify-between shadow-border">
                        <div
                            className="absolute inset-0 pointer-events-none opacity-35"
                            style={{
                                backgroundImage:
                                    'linear-gradient(to right, rgba(130, 245, 193, 0.07) 1px, transparent 1px), linear-gradient(to bottom, rgba(130, 245, 193, 0.07) 1px, transparent 1px)',
                                backgroundSize: '36px 36px',
                            }}
                        />

                        <div className="relative z-10 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                            <div>
                                <div className="inline-flex items-center gap-2 rounded-full bg-[#002114] border border-[#82F5C1]/25 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#82F5C1]">
                                    <span>Tata Usaha &amp; Operasional</span>
                                    {tahunAjaran && (
                                        <>
                                            <span className="text-white/30">•</span>
                                            <span>
                                                TA {tahunAjaran.nama} {tahunAjaran.semester}
                                            </span>
                                        </>
                                    )}
                                </div>
                                <h1 className="mt-3.5 text-2xl sm:text-[28px] font-extrabold tracking-tight text-white">
                                    {greeting}, {user.nama}
                                </h1>
                                <p className="mt-1.5 text-xs sm:text-sm text-[#E8EEFF]/80 max-w-xl leading-relaxed">
                                    Kelola data master sekolah, penjadwalan KBM, guru piket, akun pegawai, dan informasi publik SMPN 2 Soreang.
                                </p>
                            </div>

                            <div className="shrink-0 rounded-2xl bg-[#002114]/90 border border-white/10 px-4 py-2.5 text-left sm:text-right">
                                <div className="text-[11px] font-bold uppercase tracking-wider text-[#82F5C1]">
                                    Hari Ini
                                </div>
                                <div className="mt-0.5 text-xs font-bold text-white">
                                    {formattedToday}
                                </div>
                            </div>
                        </div>

                        <div className="relative z-10 mt-6 pt-5 border-t border-white/10 flex flex-wrap items-center gap-2.5">
                            <Link
                                href={route('admin.siswa.index')}
                                className="inline-flex items-center gap-2 rounded-lg bg-[#82F5C1] hover:bg-white text-[#002114] px-4 py-2.5 text-xs font-extrabold transition-[transform,background-color] duration-150 ease-out motion-safe:active:scale-[0.96]"
                            >
                                <span>Kelola Data Siswa</span>
                                <span aria-hidden="true">&rarr;</span>
                            </Link>
                            <Link
                                href={route('users.index')}
                                className="inline-flex items-center gap-2 rounded-lg bg-[#002114] hover:bg-[#263147] text-white border border-white/15 px-4 py-2.5 text-xs font-bold transition-[transform,background-color] duration-150 ease-out motion-safe:active:scale-[0.96]"
                            >
                                <span>Akun Guru &amp; Staf</span>
                            </Link>
                            <Link
                                href={route('admin.berita.index')}
                                className="inline-flex items-center gap-2 rounded-lg bg-white/10 hover:bg-white/20 text-white px-4 py-2.5 text-xs font-semibold transition-[transform,background-color] duration-150 ease-out motion-safe:active:scale-[0.96]"
                            >
                                <span>+ Buat Pengumuman</span>
                            </Link>
                        </div>
                    </section>

                    {/* Right: Presensi Hari Ini Bento Gauge */}
                    <section className="lg:col-span-4 rounded-[26px] border border-[#C5CEE3] bg-[#E8EEFF] p-5 sm:p-6 shadow-border flex flex-col justify-between">
                        <div className="flex items-center justify-between gap-2">
                            <div>
                                <h2 className="text-sm font-extrabold text-[#111C2D]">
                                    Presensi Pegawai Hari Ini
                                </h2>
                                <p className="text-[11px] text-[#3F463F] mt-0.5">
                                    Guru, Tendik &amp; Guru Piket aktif
                                </p>
                            </div>
                            <Link
                                href={route('absen-harian.rekap')}
                                className="rounded-lg bg-[#002114] px-3 py-1.5 text-[11px] font-bold text-[#82F5C1] hover:bg-[#143823] transition-colors"
                            >
                                Rekap
                            </Link>
                        </div>

                        <div className="my-4 flex items-center gap-5">
                            <div className="relative h-24 w-24 shrink-0 flex items-center justify-center">
                                <svg className="h-24 w-24 -rotate-90" viewBox="0 0 104 104" aria-hidden="true">
                                    <circle
                                        cx="52"
                                        cy="52"
                                        r={radius}
                                        fill="transparent"
                                        stroke="#CFD9F0"
                                        strokeWidth="10"
                                    />
                                    <circle
                                        cx="52"
                                        cy="52"
                                        r={radius}
                                        fill="transparent"
                                        stroke="#006C4A"
                                        strokeWidth="10"
                                        strokeLinecap="round"
                                        strokeDasharray={circumference}
                                        strokeDashoffset={strokeDashoffset}
                                    />
                                </svg>
                                <div className="absolute inset-0 flex flex-col items-center justify-center tabular-nums">
                                    <span className="text-lg font-extrabold text-[#111C2D]">
                                        {stats.persentase_hadir_hari_ini ?? '0.0'}%
                                    </span>
                                </div>
                            </div>

                            <div className="min-w-0 flex-1 space-y-2 text-xs">
                                <div className="flex items-center justify-between">
                                    <span className="text-[#3F463F]">Sudah Hadir</span>
                                    <strong className="text-[#111C2D] tabular-nums">
                                        {hadirHariIni} / {totalWajibAbsen}
                                    </strong>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-[#3F463F]">Tepat Waktu</span>
                                    <strong className="text-[#006C4A] tabular-nums">{tepatWaktu}</strong>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-[#3F463F]">Terlambat</span>
                                    <strong className="text-[#B45309] tabular-nums">{terlambat}</strong>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-[#3F463F]">Belum Absen</span>
                                    <strong className="text-[#C41E1E] tabular-nums">{belumAbsen}</strong>
                                </div>
                            </div>
                        </div>

                        <div className="h-2 w-full rounded-full bg-[#CFD9F0] overflow-hidden">
                            <div
                                className="h-full rounded-full bg-[#002114] transition-[width] duration-300 ease-out"
                                style={{ width: `${clampedPct}%` }}
                            />
                        </div>
                    </section>
                </div>

                {/* 2. Modular 4-Card Bento KPI Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                    <Link
                        href={route('admin.siswa.index')}
                        className="group rounded-[24px] border border-[#C5CEE3] bg-[#E8EEFF] hover:bg-[#F5F8FF] p-5 shadow-border transition-colors flex flex-col justify-between"
                    >
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold uppercase tracking-wider text-[#3F463F]">
                                Total Siswa
                            </span>
                            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#143823] text-[#82F5C1]">
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" aria-hidden="true">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0z" />
                                </svg>
                            </span>
                        </div>
                        <div className="mt-4">
                            <div className="text-3xl font-extrabold tracking-tight text-[#111C2D] tabular-nums">
                                {stats.total_siswa ?? 0}
                            </div>
                            <p className="mt-1 text-xs text-[#006C4A] font-semibold group-hover:underline">
                                Tersebar di {stats.total_kelas ?? 0} rombel aktif &rarr;
                            </p>
                        </div>
                    </Link>

                    <Link
                        href={route('users.index')}
                        className="group rounded-[24px] border border-[#C5CEE3] bg-[#E8EEFF] hover:bg-[#F5F8FF] p-5 shadow-border transition-colors flex flex-col justify-between"
                    >
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold uppercase tracking-wider text-[#3F463F]">
                                Pegawai Aktif
                            </span>
                            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#006C4A] text-white">
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" aria-hidden="true">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 9h3.75M15 12h3.75M15 15h3.75M4.5 19.5h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5zm6-10.125a1.875 1.875 0 11-3.75 0 1.875 1.875 0 013.75 0zm1.294 6.336a6.721 6.721 0 01-3.17.789 6.721 6.721 0 01-3.168-.789 3.376 3.376 0 016.338 0z" />
                                </svg>
                            </span>
                        </div>
                        <div className="mt-4">
                            <div className="text-3xl font-extrabold tracking-tight text-[#111C2D] tabular-nums">
                                {totalWajibAbsen}
                            </div>
                            <p className="mt-1 text-xs text-[#3F463F]">
                                {stats.total_guru_pengajar ?? 0} Guru • {stats.total_tendik ?? 0} Tendik • {stats.total_guru_piket ?? 0} Piket
                            </p>
                        </div>
                    </Link>

                    <Link
                        href={route('kelas.index')}
                        className="group rounded-[24px] border border-[#C5CEE3] bg-[#E8EEFF] hover:bg-[#F5F8FF] p-5 shadow-border transition-colors flex flex-col justify-between"
                    >
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold uppercase tracking-wider text-[#3F463F]">
                                Rombel &amp; Kelas
                            </span>
                            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#263147] text-white">
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" aria-hidden="true">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 21h16.5M4.5 3h15M5.25 3v18m13.5-18v18M9 6.75h1.5m-1.5 3h1.5m-1.5 3h1.5m3-6H15m-1.5 3H15m-1.5 3H15M9 21v-3.375c0-.621.504-1.125 1.125-1.125h3.75c.621 0 1.125.504 1.125 1.125V21" />
                                </svg>
                            </span>
                        </div>
                        <div className="mt-4">
                            <div className="text-3xl font-extrabold tracking-tight text-[#111C2D] tabular-nums">
                                {stats.total_kelas ?? kelasList.length}
                            </div>
                            <p className="mt-1 text-xs text-[#006C4A] font-semibold group-hover:underline">
                                Kelola kelas &amp; wali kelas &rarr;
                            </p>
                        </div>
                    </Link>

                    <Link
                        href={route('users.index')}
                        className="group rounded-[24px] border border-[#C5CEE3] bg-[#E8EEFF] hover:bg-[#F5F8FF] p-5 shadow-border transition-colors flex flex-col justify-between"
                    >
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold uppercase tracking-wider text-[#3F463F]">
                                Akun Sistem
                            </span>
                            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#002114] text-[#82F5C1]">
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" aria-hidden="true">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
                                </svg>
                            </span>
                        </div>
                        <div className="mt-4">
                            <div className="text-3xl font-extrabold tracking-tight text-[#111C2D] tabular-nums">
                                {stats.total_akun ?? 0}
                            </div>
                            <p className="mt-1 text-xs text-[#3F463F]">
                                {stats.total_kepsek ?? 0} Kepsek •{' '}
                                <span className={stats.total_nonaktif > 0 ? 'text-[#C41E1E] font-bold' : ''}>
                                    {stats.total_nonaktif ?? 0} Nonaktif
                                </span>
                            </p>
                        </div>
                    </Link>
                </div>

                {/* 3. Asymmetric Operational Bento Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                    {/* Left Column (7 cols): Daftar Rombel Aktif + Aksi Cepat Master */}
                    <div className="lg:col-span-7 space-y-5">
                        <section className="rounded-[26px] border border-[#C5CEE3] bg-[#E8EEFF] p-5 sm:p-6 shadow-border">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div>
                                    <h2 className="text-base sm:text-lg font-extrabold text-[#111C2D]">
                                        Rombel &amp; Wali Kelas Aktif
                                    </h2>
                                    <p className="text-xs text-[#3F463F] mt-0.5">
                                        Ringkasan jumlah siswa per rombongan belajar tahun ajaran berjalan.
                                    </p>
                                </div>

                                <div className="inline-flex items-center rounded-xl bg-[#CFD9F0]/70 border border-[#C5CEE3] p-1 text-xs self-start">
                                    {[
                                        { key: 'all', label: 'Semua' },
                                        { key: '7', label: 'Kls 7' },
                                        { key: '8', label: 'Kls 8' },
                                        { key: '9', label: 'Kls 9' },
                                    ].map((tab) => (
                                        <button
                                            key={tab.key}
                                            type="button"
                                            onClick={() => setTingkatFilter(tab.key)}
                                            className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-[transform,background-color,color] duration-150 ease-out motion-safe:enabled:active:scale-[0.96] ${
                                                tingkatFilter === tab.key
                                                    ? 'bg-[#002114] text-white'
                                                    : 'text-[#3F463F] hover:text-[#111C2D]'
                                            }`}
                                        >
                                            {tab.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="mt-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                                <div className="relative flex-1">
                                    <svg
                                        className="w-4 h-4 text-[#3F463F] absolute left-3 top-2.5 pointer-events-none"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        stroke="currentColor"
                                        aria-hidden="true"
                                    >
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
                                    </svg>
                                    <input
                                        type="text"
                                        value={kelasSearch}
                                        onChange={(e) => setKelasSearch(e.target.value)}
                                        placeholder="Search rombel atau wali kelas..."
                                        className="w-full rounded-lg border border-[#C5CEE3] bg-[#F5F8FF] py-2 pl-9 pr-3 text-xs text-[#111C2D] placeholder:text-[#3F463F]/65 focus:border-[#006C4A] focus:bg-white focus:ring-[#006C4A]"
                                    />
                                </div>

                                <Link
                                    href={route('kelas.index')}
                                    className="inline-flex items-center justify-center rounded-lg border border-[#C5CEE3] bg-[#F5F8FF] hover:bg-white px-3.5 py-2 text-xs font-bold text-[#111C2D] transition-colors shrink-0"
                                >
                                    Kelola Rombel &rarr;
                                </Link>
                            </div>

                            {filteredKelas.length === 0 ? (
                                <div className="mt-5 rounded-2xl border border-dashed border-[#C5CEE3] bg-[#F5F8FF] p-8 text-center">
                                    <p className="text-sm font-bold text-[#111C2D]">
                                        Belum ada kelas yang cocok
                                    </p>
                                    <p className="mt-1 text-xs text-[#3F463F]">
                                        Tambahkan kelas di menu Kelas &amp; Rombel atau ubah filter tingkat.
                                    </p>
                                </div>
                            ) : (
                                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    {filteredKelas.slice(0, 8).map((kelas) => (
                                        <Link
                                            key={kelas.id}
                                            href={route('admin.siswa.index', { kelas_id: kelas.id })}
                                            className="rounded-2xl border border-[#C5CEE3] bg-[#F5F8FF] hover:bg-white p-4 transition-colors flex items-center justify-between gap-3"
                                        >
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-2">
                                                    <span className="inline-flex items-center rounded-md bg-[#143823] px-2 py-0.5 text-[11px] font-bold text-[#82F5C1]">
                                                        Tingkat {kelas.tingkat}
                                                    </span>
                                                    <span className="text-sm font-extrabold text-[#111C2D] truncate">
                                                        {kelas.nama}
                                                    </span>
                                                </div>
                                                <p className="mt-1.5 truncate text-xs text-[#3F463F]">
                                                    Wali: {kelas.wali_kelas?.nama ?? 'Belum ditentukan'}
                                                </p>
                                            </div>
                                            <div className="shrink-0 text-right tabular-nums">
                                                <div className="text-lg font-extrabold text-[#006C4A]">
                                                    {kelas.siswa_count ?? 0}
                                                </div>
                                                <div className="text-[11px] font-semibold text-[#3F463F]">
                                                    Siswa
                                                </div>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </section>

                        {/* Quick Master Shortcuts */}
                        <section className="rounded-[26px] border border-[#C5CEE3] bg-[#E8EEFF] p-5 sm:p-6 shadow-border">
                            <h2 className="text-base font-extrabold text-[#111C2D]">
                                Pintasan Modul Tata Usaha
                            </h2>
                            <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
                                {[
                                    { label: 'Data Siswa', desc: 'Master murid & wali', route: 'admin.siswa.index', badge: 'Siswa' },
                                    { label: 'Jadwal KBM', desc: 'Matriks jadwal KBM', route: 'jadwal.index', badge: 'Jadwal' },
                                    { label: 'Jadwal Piket', desc: 'Penugasan piket harian', route: 'admin.guru-piket.index', badge: 'Piket' },
                                    { label: 'Mata Pelajaran', desc: 'Kurikulum & kode mapel', route: 'mapel.index', badge: 'Mapel' },
                                    { label: 'Tahun Ajaran', desc: 'Aktivasi semester', route: 'tahun-ajaran.index', badge: 'TA' },
                                    { label: 'Berita Sekolah', desc: 'Kelola pengumuman', route: 'admin.berita.index', badge: 'CMS' },
                                ].map((shortcut) => (
                                    <Link
                                        key={shortcut.route}
                                        href={route(shortcut.route)}
                                        className="rounded-2xl border border-[#C5CEE3] bg-[#F5F8FF] hover:bg-white p-3.5 transition-[transform,background-color] duration-150 ease-out motion-safe:active:scale-[0.98]"
                                    >
                                        <span className="inline-flex items-center rounded-full bg-[#82F5C1]/60 px-2.5 py-0.5 text-[11px] font-bold text-[#002114]">
                                            {shortcut.badge}
                                        </span>
                                        <div className="mt-2 text-xs sm:text-sm font-extrabold text-[#111C2D]">
                                            {shortcut.label}
                                        </div>
                                        <p className="mt-0.5 text-[11px] text-[#3F463F]">
                                            {shortcut.desc}
                                        </p>
                                    </Link>
                                ))}
                            </div>
                        </section>
                    </div>

                    {/* Right Column (5 cols): Real DB Piket + Real DB Presensi Guru */}
                    <div className="lg:col-span-5 space-y-5">
                        {/* Guru Piket Hari Ini */}
                        <section className="rounded-[26px] border border-[#C5CEE3] bg-[#E8EEFF] p-5 sm:p-6 shadow-border">
                            <div className="flex items-center justify-between gap-2 mb-4">
                                <div>
                                    <h2 className="text-base font-extrabold text-[#111C2D]">
                                        Guru Piket Terdaftar
                                    </h2>
                                    <p className="text-[11px] text-[#3F463F]">
                                        Kontak cepat WhatsApp &amp; status kehadiran hari ini
                                    </p>
                                </div>
                                <Link
                                    href={route('admin.guru-piket.index')}
                                    className="rounded-full bg-[#82F5C1] px-3 py-1 text-[11px] font-extrabold text-[#002114] tabular-nums hover:bg-[#143823] hover:text-white transition-colors"
                                >
                                    {piketHariIni.length} Akun
                                </Link>
                            </div>

                            {piketHariIni.length === 0 ? (
                                <div className="rounded-2xl bg-[#F5F8FF] border border-[#C5CEE3] p-5 text-center text-xs text-[#3F463F]">
                                    Belum ada akun Guru Piket aktif terdaftar.
                                </div>
                            ) : (
                                <div className="space-y-2.5">
                                    {piketHariIni.slice(0, 5).map((piket) => {
                                        const inisial = (piket.nama || 'GP')
                                            .trim()
                                            .split(/\s+/)
                                            .slice(0, 2)
                                            .map((w) => w[0]?.toUpperCase() ?? '')
                                            .join('');

                                        return (
                                            <div
                                                key={piket.id}
                                                className="flex items-center justify-between gap-3 rounded-2xl border border-[#C5CEE3] bg-[#F5F8FF] p-3"
                                            >
                                                <div className="flex items-center gap-3 min-w-0">
                                                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#143823] text-[#82F5C1] text-xs font-extrabold">
                                                        {inisial}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="truncate text-xs font-bold text-[#111C2D]">
                                                            {piket.nama}
                                                        </p>
                                                        <p className="truncate text-[11px] font-medium text-[#3F463F]">
                                                            {piket.sudah_absen
                                                                ? `Hadir ${piket.jam_masuk}`
                                                                : 'Belum presensi hari ini'}
                                                        </p>
                                                    </div>
                                                </div>

                                                {piket.no_wa && (
                                                    <a
                                                        href={`https://wa.me/${piket.no_wa}`}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#006C4A] text-white hover:bg-[#002114] transition-colors"
                                                        title="Hubungi WhatsApp"
                                                        aria-label={`Hubungi WhatsApp ${piket.nama}`}
                                                    >
                                                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" aria-hidden="true">
                                                            <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 01.865-.501 48.172 48.172 0 003.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" />
                                                        </svg>
                                                    </a>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </section>

                        {/* Presensi Guru Terbaru */}
                        <section className="rounded-[26px] border border-[#C5CEE3] bg-[#E8EEFF] p-5 sm:p-6 shadow-border">
                            <div className="flex items-center justify-between gap-2 mb-4">
                                <div>
                                    <h2 className="text-base font-extrabold text-[#111C2D]">
                                        Log Presensi Pegawai Terbaru
                                    </h2>
                                    <p className="text-[11px] text-[#3F463F]">
                                        Capture kamera live terbaru hari ini
                                    </p>
                                </div>
                                <Link
                                    href={route('absen-harian.rekap')}
                                    className="text-xs font-bold text-[#006C4A] hover:underline shrink-0"
                                >
                                    Semua &rarr;
                                </Link>
                            </div>

                            {absenGuruTerbaru.length === 0 ? (
                                <div className="rounded-2xl bg-[#F5F8FF] border border-[#C5CEE3] p-5 text-center text-xs text-[#3F463F]">
                                    Belum ada guru atau staff yang melakukan presensi kamera live hari ini.
                                </div>
                            ) : (
                                <div className="space-y-2.5">
                                    {absenGuruTerbaru.slice(0, 6).map((item) => (
                                        <div
                                            key={item.id}
                                            className="flex items-center justify-between gap-3 rounded-2xl border border-[#C5CEE3] bg-[#F5F8FF] p-3"
                                        >
                                            <div className="min-w-0">
                                                <p className="truncate text-xs font-bold text-[#111C2D]">
                                                    {item.nama}
                                                </p>
                                                <p className="truncate text-[11px] text-[#3F463F] tabular-nums">
                                                    {item.jabatan_label} • {item.jam_masuk}
                                                </p>
                                            </div>
                                            <span
                                                className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                                    item.status === 'tepat waktu'
                                                        ? 'bg-[#82F5C1] text-[#002114]'
                                                        : 'bg-amber-100 text-amber-900'
                                                }`}
                                            >
                                                {item.status === 'tepat waktu' ? 'Tepat Waktu' : 'Terlambat'}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
