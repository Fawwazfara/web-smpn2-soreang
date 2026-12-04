import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import Modal from '@/Components/Modal';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { useMemo, useState } from 'react';

const KELOMPUK_OPTIONS = [
    'Kelompok A (Wajib)',
    'Kelompok B (Pilihan/Seni)',
    'Muatan Lokal Jawa Barat',
];

const JENIS_KEGIATAN_OPTIONS = [
    { value: 'kbm', label: 'KBM' },
    { value: 'upacara', label: 'Upacara' },
    { value: 'mengaji', label: 'Mengaji' },
    { value: 'dhuha', label: 'Dhuha' },
    { value: 'istirahat', label: 'Istirahat' },
];

const HARI_OPTIONS = [
    { value: 1, label: 'Senin' },
    { value: 2, label: 'Selasa' },
    { value: 3, label: 'Rabu' },
    { value: 4, label: 'Kamis' },
    { value: 5, label: 'Jumat' },
];

const SESI_OPTIONS = [
    { value: 'pagi', label: 'Sesi Pagi' },
    { value: 'siang', label: 'Sesi Siang' },
];

const emptyMapel = {
    kode: '',
    nama: '',
    kelompok_kurikulum: 'Kelompok A (Wajib)',
};

const emptyJam = {
    sesi: 'pagi',
    hari: 1,
    jam_ke: 1,
    mulai: '06:30',
    selesai: '07:00',
    jenis_kegiatan: 'kbm',
    cakupan_hari: 'single',
};

function formatTime(timeStr) {
    if (!timeStr) return '';
    const parts = timeStr.split(':');
    return `${parts[0]}.${parts[1]}`;
}

function getInitials(name) {
    if (!name) return '??';
    const words = name
        .replace(/^(Bpk\.|Ibu|Hj\.|Drs\.|Dra\.|Ust\.)\s+/i, '')
        .trim()
        .split(' ')
        .filter(Boolean);
    if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
    return (words[0][0] + words[1][0]).toUpperCase();
}

function timeToMinutes(timeStr) {
    if (!timeStr) return 0;
    const [h, m] = timeStr.split(':').map(Number);
    return h * 60 + (m || 0);
}

export default function Index({
    mapel = [],
    jamPelajaran = [],
    tahunAjaranAktif,
    gurus = [],
    flash,
    selectedSesi: initialSesi = 'pagi',
    selectedHari: initialHari = 1,
}) {
    const { auth, errors: pageErrors } = usePage().props;
    const user = auth?.user || {
        nama: 'Hj. Endang S., S.AP',
        role: 'admin',
    };

    const urlParams = new URLSearchParams(
        typeof window !== 'undefined' ? window.location.search : '',
    );
    const initialTab = urlParams.get('tab') === 'jam' ? 'jam' : 'mapel';

    const [activeTab, setActiveTab] = useState(initialTab);
    const [selectedSesi, setSelectedSesi] = useState(initialSesi || 'pagi');
    const [selectedHari, setSelectedHari] = useState(Number(initialHari) || 1);
    const [searchMapel, setSearchMapel] = useState('');
    const [kelompokFilter, setKelompokFilter] = useState('all');

    // Modals
    const [mapelModalOpen, setMapelModalOpen] = useState(false);
    const [editingMapel, setEditingMapel] = useState(null);

    const [jamModalOpen, setJamModalOpen] = useState(false);
    const [editingJam, setEditingJam] = useState(null);
    const [generatorModalOpen, setGeneratorModalOpen] = useState(false);

    const [deleteModal, setDeleteModal] = useState({
        open: false,
        type: null,
        item: null,
    });

    // Forms
    const mapelForm = useForm(emptyMapel);
    const jamForm = useForm(emptyJam);
    const generatorForm = useForm({
        kelompok_hari: 'senin-kamis',
        sesi: 'pagi',
        jam_mulai_awal: '07:00',
        jumlah_jam: 8,
        durasi_menit: 40,
        sisip_istirahat: true,
        istirahat_setelah_jam: 4,
        durasi_istirahat: 20,
    });

    const openGeneratorModal = () => {
        generatorForm.clearErrors();
        generatorForm.setData({
            kelompok_hari: selectedHari === 5 ? 'jumat' : 'senin-kamis',
            sesi: selectedSesi || 'pagi',
            jam_mulai_awal: selectedSesi === 'siang' ? '12:30' : '07:00',
            jumlah_jam: selectedHari === 5 ? 6 : 8,
            durasi_menit: 40,
            sisip_istirahat: true,
            istirahat_setelah_jam: 4,
            durasi_istirahat: 20,
        });
        setGeneratorModalOpen(true);
    };

    const submitGenerator = (e) => {
        e.preventDefault();
        generatorForm.post(route('jam-pelajaran.generate'), {
            preserveScroll: true,
            onSuccess: () => setGeneratorModalOpen(false),
        });
    };

    // Mapel Handlers
    const openCreateMapel = () => {
        setEditingMapel(null);
        mapelForm.clearErrors();
        mapelForm.reset();
        mapelForm.setData(emptyMapel);
        setMapelModalOpen(true);
    };

    const openEditMapel = (item) => {
        setEditingMapel(item);
        mapelForm.clearErrors();
        mapelForm.setData({
            kode: item.kode || item.kode_mapel || '',
            nama: item.nama || item.nama_mapel || '',
            kelompok_kurikulum:
                item.kelompok_kurikulum || 'Kelompok A (Wajib)',
        });
        setMapelModalOpen(true);
    };

    const closeMapelModal = () => {
        setMapelModalOpen(false);
        setEditingMapel(null);
        mapelForm.clearErrors();
        mapelForm.reset();
    };

    const submitMapel = (e) => {
        e.preventDefault();
        if (editingMapel) {
            mapelForm.patch(route('mapel.update', editingMapel.id), {
                preserveScroll: true,
                onSuccess: () => closeMapelModal(),
            });
        } else {
            mapelForm.post(route('mapel.store'), {
                preserveScroll: true,
                onSuccess: () => closeMapelModal(),
            });
        }
    };

    // Jam Pelajaran Handlers
    const openCreateJam = () => {
        setEditingJam(null);
        jamForm.clearErrors();
        jamForm.reset();
        const existingInGroup = jamPelajaran.filter(
            (slot) => slot.sesi === selectedSesi && Number(slot.hari) === Number(selectedHari),
        );
        const maxJamKe = existingInGroup.reduce(
            (max, slot) => Math.max(max, slot.jam_ke || 0),
            0,
        );
        jamForm.setData({
            ...emptyJam,
            sesi: selectedSesi,
            hari: Number(selectedHari) || 1,
            jam_ke: maxJamKe + 1,
            cakupan_hari: 'single',
        });
        setJamModalOpen(true);
    };

    const openEditJam = (item) => {
        setEditingJam(item);
        jamForm.clearErrors();
        const formatForInput = (val) => (val ? val.slice(0, 5) : '06:30');
        jamForm.setData({
            sesi: item.sesi || 'pagi',
            hari: Number(item.hari) || 1,
            jam_ke: item.jam_ke,
            mulai: formatForInput(item.mulai || item.waktu_mulai),
            selesai: formatForInput(item.selesai || item.waktu_selesai),
            jenis_kegiatan: item.jenis_kegiatan || 'kbm',
            cakupan_hari: 'single',
        });
        setJamModalOpen(true);
    };

    const applyJamWeek = (item) => {
        router.post(
            route('jam-pelajaran.apply-week', item.id),
            {},
            { preserveScroll: true },
        );
    };

    const closeJamModal = () => {
        setJamModalOpen(false);
        setEditingJam(null);
        jamForm.clearErrors();
        jamForm.reset();
    };

    const submitJam = (e) => {
        e.preventDefault();
        if (editingJam) {
            jamForm.patch(route('jam-pelajaran.update', editingJam.id), {
                preserveScroll: true,
                onSuccess: () => closeJamModal(),
            });
        } else {
            jamForm.post(route('jam-pelajaran.store'), {
                preserveScroll: true,
                onSuccess: () => closeJamModal(),
            });
        }
    };

    // Delete Handlers
    const confirmDelete = (type, item) => {
        setDeleteModal({
            open: true,
            type,
            item,
        });
    };

    const closeDeleteModal = () => {
        setDeleteModal({
            open: false,
            type: null,
            item: null,
        });
    };

    const handleDelete = () => {
        const { type, item } = deleteModal;
        if (!item) return;

        if (type === 'mapel') {
            router.delete(route('mapel.destroy', item.id), {
                preserveScroll: true,
                onSuccess: () => closeDeleteModal(),
            });
        } else if (type === 'jam') {
            router.delete(route('jam-pelajaran.destroy', item.id), {
                preserveScroll: true,
                onSuccess: () => closeDeleteModal(),
            });
        }
    };

    // Filtered Mapel
    const filteredMapel = useMemo(() => {
        return mapel.filter((item) => {
            const kode = (item.kode || item.kode_mapel || '').toLowerCase();
            const nama = (item.nama || item.nama_mapel || '').toLowerCase();
            const kelompok = item.kelompok_kurikulum || '';

            const matchesSearch =
                !searchMapel ||
                kode.includes(searchMapel.toLowerCase()) ||
                nama.includes(searchMapel.toLowerCase());

            const matchesKelompok =
                kelompokFilter === 'all' || kelompok.includes(kelompokFilter);

            return matchesSearch && matchesKelompok;
        });
    }, [mapel, searchMapel, kelompokFilter]);

    // Filtered & Sorted Jam Pelajaran by sesi + hari
    const filteredJam = useMemo(() => {
        return jamPelajaran
            .filter((slot) => slot.sesi === selectedSesi && Number(slot.hari) === Number(selectedHari))
            .sort((a, b) => (a.jam_ke || 0) - (b.jam_ke || 0));
    }, [jamPelajaran, selectedSesi, selectedHari]);

    // Build slot rows with automatic break detection
    const slotRowsWithBreaks = useMemo(() => {
        const rows = [];
        let breakCounter = 1;

        for (let i = 0; i < filteredJam.length; i++) {
            const currentSlot = filteredJam[i];
            rows.push({ type: 'slot', data: currentSlot });

            if (i < filteredJam.length - 1) {
                const nextSlot = filteredJam[i + 1];
                const currentEndMin = timeToMinutes(
                    currentSlot.selesai || currentSlot.waktu_selesai,
                );
                const nextStartMin = timeToMinutes(
                    nextSlot.mulai || nextSlot.waktu_mulai,
                );

                if (nextStartMin > currentEndMin) {
                    const diffMin = nextStartMin - currentEndMin;
                    rows.push({
                        type: 'break',
                        title: `Istirahat ${breakCounter++}`,
                        timeRange: `${formatTime(currentSlot.selesai)} - ${formatTime(nextSlot.mulai)}`,
                        duration: `${diffMin} Menit Jeda`,
                    });
                }
            }
        }
        return rows;
    }, [filteredJam]);

    // Helper for badge styling
    const getKelompokBadgeClass = (kelompok) => {
        if (!kelompok)
            return 'bg-emerald-50 text-emerald-800 border-emerald-200/60';
        if (kelompok.includes('Kelompok B')) {
            return 'bg-blue-50 text-blue-800 border-blue-200/60';
        }
        if (kelompok.includes('Muatan Lokal')) {
            return 'bg-purple-50 text-purple-800 border-purple-200/60';
        }
        return 'bg-emerald-50 text-emerald-800 border-emerald-200/60';
    };

    const getJenisBadgeClass = (jenis) => {
        switch (jenis) {
            case 'upacara': return 'bg-blue-50 text-blue-800 border-blue-200/60';
            case 'mengaji': return 'bg-green-50 text-green-800 border-green-200/60';
            case 'dhuha': return 'bg-purple-50 text-purple-800 border-purple-200/60';
            case 'istirahat': return 'bg-amber-50 text-amber-800 border-amber-200/60';
            default: return 'bg-emerald-50 text-emerald-800 border-emerald-200/60';
        }
    };

    const handleSesiChange = (sesi) => {
        setSelectedSesi(sesi);
    };

    const handleHariChange = (hari) => {
        setSelectedHari(Number(hari));
    };

    return (
        <AuthenticatedLayout>
            <Head title="Master Mapel & Jam Pelajaran - Admin" />

            <div className="flex flex-col w-full pb-6">
                {/* Flash message */}
                {flash?.message && (
                    <div className="mb-4 rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-sm text-emerald-800 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <span className="material-symbols-outlined text-emerald-600">
                                check_circle
                            </span>
                            <span>{flash.message}</span>
                        </div>
                    </div>
                )}
                {pageErrors?.jam_pelajaran && (
                    <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-800 flex items-center gap-2">
                        <span className="material-symbols-outlined text-rose-600">
                            error
                        </span>
                        <span>{pageErrors.jam_pelajaran}</span>
                    </div>
                )}

                {/* Top Navigation & Breadcrumbs */}
                <div className="flex flex-col gap-space-xs mb-space-lg">
                    <div className="flex items-center gap-space-xs text-xs text-secondary">
                        <span className="hover:text-primary transition-colors cursor-pointer">
                            Admin
                        </span>
                        <span className="material-symbols-outlined text-[14px]">
                            chevron_right
                        </span>
                        <span className="hover:text-primary transition-colors cursor-pointer">
                            Master Data
                        </span>
                        <span className="material-symbols-outlined text-[14px]">
                            chevron_right
                        </span>
                        <span className="text-on-surface font-semibold">
                            Mapel & Jam Pelajaran
                        </span>
                    </div>
                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-space-md mt-space-xs">
                        <div>
                            <h1 className="text-2xl font-bold text-on-surface tracking-tight">
                                Master Mapel & Jam Pelajaran
                            </h1>
                            <p className="text-sm text-secondary mt-1">
                                Pengaturan kurikulum mata pelajaran dan
                                alokasi slot jam KBM SMPN 2 Soreang.
                            </p>
                        </div>

                        {/* Quick Metrics Summary Badge Group */}
                        <div className="flex items-center gap-space-sm">
                            <div className="bg-surface-container-lowest px-space-md py-space-sm rounded-xl border border-outline-variant/40 flex items-center gap-space-md shadow-sm">
                                <div className="w-8 h-8 rounded-lg bg-primary-fixed/40 text-primary flex items-center justify-center">
                                    <span className="material-symbols-outlined text-[18px]">
                                        menu_book
                                    </span>
                                </div>
                                <div>
                                    <div className="text-[11px] text-secondary uppercase font-semibold">
                                        Total Mapel
                                    </div>
                                    <div className="text-base font-bold text-on-surface leading-none">
                                        {mapel.length} Matpel
                                    </div>
                                </div>
                            </div>
                            <div className="bg-surface-container-lowest px-space-md py-space-sm rounded-xl border border-outline-variant/40 flex items-center gap-space-md shadow-sm">
                                <div className="w-8 h-8 rounded-lg bg-secondary-fixed/50 text-secondary flex items-center justify-center">
                                    <span className="material-symbols-outlined text-[18px]">
                                        schedule
                                    </span>
                                </div>
                                <div>
                                    <div className="text-[11px] text-secondary uppercase font-semibold">
                                        Slot Aktif
                                    </div>
                                    <div className="text-base font-bold text-on-surface leading-none">
                                        {jamPelajaran.length} Slot
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Segmented Navigation Tab Switcher */}
                <div className="flex border-b border-outline-variant/40 mb-space-lg">
                    <div className="flex gap-space-sm" role="tablist">
                        <button
                            className={`flex items-center gap-space-sm px-space-lg py-space-md text-sm transition-[transform,color,border-color] duration-150 ease-out motion-safe:enabled:active:scale-[0.96] border-b-2 font-semibold ${
                                activeTab === 'mapel'
                                    ? 'border-primary text-primary'
                                    : 'border-transparent text-secondary hover:text-on-surface'
                            }`}
                            onClick={() => setActiveTab('mapel')}
                        >
                            <span className="material-symbols-outlined text-[18px]">
                                auto_stories
                            </span>
                            <span>Mata Pelajaran</span>
                        </button>
                        <button
                            className={`flex items-center gap-space-sm px-space-lg py-space-md text-sm transition-[transform,color,border-color] duration-150 ease-out motion-safe:enabled:active:scale-[0.96] border-b-2 ${
                                activeTab === 'jam'
                                    ? 'border-primary text-primary font-semibold'
                                    : 'border-transparent text-secondary hover:text-on-surface'
                            }`}
                            onClick={() => setActiveTab('jam')}
                        >
                            <span className="material-symbols-outlined text-[18px]">
                                timelapse
                            </span>
                            <span>Jam Pelajaran (Slot KBM)</span>
                            <span className="px-2 py-0.5 text-[11px] font-semibold bg-surface-container-high text-secondary rounded-full">
                                {filteredJam.length} Slot
                            </span>
                        </button>
                    </div>
                </div>

                {/* TAB 1: MATA PELAJARAN */}
                {activeTab === 'mapel' && (
                    <section className="flex flex-col gap-space-lg">
                        {/* Top Action Bar */}
                        <div className="bg-surface-container-lowest p-space-md rounded-xl border border-outline-variant/40 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-space-md shadow-sm">
                            <div className="flex flex-col sm:flex-row flex-1 items-stretch sm:items-center gap-space-md max-w-2xl">
                                <div className="relative flex-1 min-w-[200px]">
                                    <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-[18px]">
                                        search
                                    </span>
                                    <input
                                        className="w-full h-10 pl-9 pr-space-md bg-surface-container-low border border-outline-variant/60 rounded-lg text-sm text-on-surface placeholder:text-secondary focus:outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container transition-[border-color,box-shadow] duration-150"
                                        placeholder="Cari kode atau nama mata pelajaran..."
                                        type="text"
                                        value={searchMapel}
                                        onChange={(e) =>
                                            setSearchMapel(
                                                e.target.value,
                                            )
                                        }
                                    />
                                </div>
                                <div className="relative min-w-[240px]">
                                    <select
                                        className="w-full h-10 px-3 pr-9 bg-none bg-surface-container-low border border-outline-variant/60 rounded-lg text-sm text-on-surface appearance-none focus:outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container transition-[border-color,box-shadow] duration-150 cursor-pointer"
                                        value={kelompokFilter}
                                        onChange={(e) =>
                                            setKelompokFilter(
                                                e.target.value,
                                            )
                                        }
                                    >
                                        <option value="all">
                                            Semua Kelompok
                                        </option>
                                        <option value="Kelompok A (Wajib)">
                                            Kelompok A (Wajib)
                                        </option>
                                        <option value="Kelompok B (Pilihan/Seni)">
                                            Kelompok B (Pilihan/Seni)
                                        </option>
                                        <option value="Muatan Lokal Jawa Barat">
                                            Muatan Lokal Jawa Barat
                                        </option>
                                    </select>
                                    <span className="material-symbols-outlined absolute right-2.5 top-1/2 -translate-y-1/2 text-outline text-[18px] pointer-events-none">
                                        expand_more
                                    </span>
                                </div>
                            </div>
                            <div className="flex items-center gap-space-sm shrink-0">
                                <button
                                    className="h-10 px-space-lg bg-primary-container hover:bg-primary text-on-primary text-sm font-semibold rounded-lg flex items-center gap-space-xs transition-colors shadow-sm"
                                    onClick={openCreateMapel}
                                >
                                    <span className="material-symbols-outlined text-[18px]">
                                        add
                                    </span>
                                    <span>Tambah Mapel</span>
                                </button>
                            </div>
                        </div>

                        {/* Mapel Table */}
                        <div className="bg-surface-container-lowest rounded-xl border border-outline-variant/40 overflow-hidden shadow-sm">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="bg-surface-container-low border-b border-outline-variant/40">
                                            <th
                                                className="py-space-md px-space-lg text-xs text-secondary uppercase tracking-wider font-semibold w-36"
                                                scope="col"
                                            >
                                                Kode Mapel
                                            </th>
                                            <th
                                                className="py-space-md px-space-lg text-xs text-secondary uppercase tracking-wider font-semibold"
                                                scope="col"
                                            >
                                                Nama Mata Pelajaran
                                            </th>
                                            <th
                                                className="py-space-md px-space-lg text-xs text-secondary uppercase tracking-wider font-semibold"
                                                scope="col"
                                            >
                                                Guru Pengampu
                                            </th>
                                            <th
                                                className="py-space-md px-space-lg text-xs text-secondary uppercase tracking-wider font-semibold min-w-[230px] whitespace-nowrap"
                                                scope="col"
                                            >
                                                Kelompok Kurikulum
                                            </th>
                                            <th
                                                className="py-space-md px-space-lg text-xs text-secondary uppercase tracking-wider font-semibold w-28 text-center"
                                                scope="col"
                                            >
                                                Aksi
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-outline-variant/20 text-sm text-on-surface">
                                        {filteredMapel.length === 0 ? (
                                            <tr>
                                                <td
                                                    colSpan="5"
                                                    className="py-12 text-center text-secondary text-sm"
                                                >
                                                    Tidak ada mata
                                                    pelajaran yang cocok
                                                    dengan pencarian.
                                                </td>
                                            </tr>
                                        ) : (
                                            filteredMapel.map(
                                                (item) => {
                                                    const teachers =
                                                        item
                                                            .jadwal_slot
                                                            ?.map(
                                                                (s) =>
                                                                    s.guru,
                                                            )
                                                            .filter(
                                                                Boolean,
                                                            ) || [];
                                                    const uniqueTeachers = [
                                                        ...new Set(
                                                            teachers.map((s) => s.guru).filter(Boolean)
                                                        ),
                                                    ]

                                                    return (
                                                        <tr
                                                            key={
                                                                item.id
                                                            }
                                                            className="hover:bg-surface-container-low/50 transition-colors"
                                                        >
                                                            <td className="py-space-md px-space-lg whitespace-nowrap">
                                                                <span className="px-2.5 py-1 rounded bg-surface-container font-mono text-[12px] font-semibold text-primary border border-outline-variant/30">
                                                                    {item.kode ||
                                                                        item.kode_mapel}
                                                                </span>
                                                            </td>
                                                            <td className="py-space-md px-space-lg font-semibold text-on-surface">
                                                                {item.nama ||
                                                                    item.nama_mapel}
                                                            </td>
                                                            <td className="py-space-md px-space-lg">
                                                                {uniqueTeachers.length >
                                                                0 ? (
                                                                    <div className="flex flex-wrap items-center gap-1.5">
                                                                        {uniqueTeachers.map(
                                                                            (
                                                                                g,
                                                                            ) => (
                                                                                <div
                                                                                    key={
                                                                                        g.id
                                                                                    }
                                                                                    className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-surface-container-low border border-outline-variant/40"
                                                                                >
                                                                                    <div className="w-5 h-5 rounded-full bg-primary-fixed/60 text-primary flex items-center justify-center font-bold text-[10px] shrink-0">
                                                                                        {getInitials(
                                                                                            g.nama,
                                                                                        )}
                                                                                    </div>
                                                                                    <span className="text-xs font-medium text-on-surface">
                                                                                        {
                                                                                            g.nama
                                                                                        }
                                                                                    </span>
                                                                                </div>
                                                                            ),
                                                                        )}
                                                                    </div>
                                                                ) : (
                                                                    <span className="text-xs text-secondary italic">
                                                                        Belum
                                                                        ditugaskan
                                                                    </span>
                                                                )}
                                                            </td>
                                                            <td className="py-space-md px-space-lg text-secondary whitespace-nowrap">
                                                                <span
                                                                    className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border whitespace-nowrap ${getKelompokBadgeClass(item.kelompok_kurikulum)}`}
                                                                >
                                                                    {item.kelompok_kurikulum ||
                                                                        'Kelompok A (Wajib)'}
                                                                </span>
                                                            </td>
                                                            <td className="py-space-md px-space-lg text-center whitespace-nowrap">
                                                                <div className="inline-flex items-center gap-1 justify-center">
                                                                    <button
                                                                        className="w-8 h-8 rounded-lg flex items-center justify-center text-secondary hover:text-primary hover:bg-emerald-50 transition-colors"
                                                                        onClick={() =>
                                                                            openEditMapel(
                                                                                item,
                                                                            )
                                                                        }
                                                                        title="Ubah Data"
                                                                    >
                                                                        <span className="material-symbols-outlined text-[18px]">
                                                                            edit
                                                                        </span>
                                                                    </button>
                                                                    <button
                                                                        className="w-8 h-8 rounded-lg flex items-center justify-center text-secondary hover:text-error hover:bg-error-container/40 transition-colors"
                                                                        onClick={() =>
                                                                            confirmDelete(
                                                                                'mapel',
                                                                                item,
                                                                            )
                                                                        }
                                                                        title="Hapus Mapel"
                                                                    >
                                                                        <span className="material-symbols-outlined text-[18px]">
                                                                            delete
                                                                        </span>
                                                                    </button>
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    );
                                                },
                                            )
                                        )}
                                    </tbody>
                                </table>
                            </div>

                            {/* Pagination Footer */}
                            <div className="py-space-sm px-space-lg bg-surface-container-low border-t border-outline-variant/40 flex flex-col sm:flex-row items-center justify-between gap-space-sm">
                                <span className="text-xs text-secondary">
                                    Menampilkan{' '}
                                    <strong className="text-on-surface font-semibold">
                                        {filteredMapel.length}
                                    </strong>{' '}
                                    dari{' '}
                                    <strong className="text-on-surface font-semibold">
                                        {mapel.length}
                                    </strong>{' '}
                                    mata pelajaran
                                </span>
                            </div>
                        </div>
                    </section>
                )}

                {/* TAB 2: JAM PELAJARAN (SLOT KBM) */}
                {activeTab === 'jam' && (
                    <section className="flex flex-col gap-space-lg">
                        {/* Top Action Bar for Slot */}
                        <div className="bg-surface-container-lowest p-space-md rounded-xl border border-outline-variant/40 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-space-md shadow-sm">
                            <div className="flex flex-wrap items-center gap-space-xs">
                                {/* Sesi Filter */}
                                <div className="flex items-center gap-2">
                                    <span className="text-xs text-secondary">Sesi:</span>
                                    <select
                                        value={selectedSesi}
                                        onChange={(e) => handleSesiChange(e.target.value)}
                                        className="w-auto h-10 px-3 pr-8 bg-surface-container-low border border-outline-variant/60 rounded-lg text-sm text-on-surface appearance-none focus:outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container transition-[border-color,box-shadow] duration-150 cursor-pointer"
                                    >
                                        {SESI_OPTIONS.map(opt => (
                                            <option key={opt.value} value={opt.value}>
                                                {opt.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                {/* Hari Filter */}
                                <div className="flex items-center gap-2">
                                    <span className="text-xs text-secondary">Hari:</span>
                                    <select
                                        value={selectedHari}
                                        onChange={(e) => handleHariChange(Number(e.target.value))}
                                        className="w-auto h-10 px-3 pr-8 bg-surface-container-low border border-outline-variant/60 rounded-lg text-sm text-on-surface appearance-none focus:outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container transition-[border-color,box-shadow] duration-150 cursor-pointer"
                                    >
                                        {HARI_OPTIONS.map(opt => (
                                            <option key={opt.value} value={opt.value}>
                                                {opt.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-space-sm">
                                <button
                                    type="button"
                                    className="h-10 px-4 bg-[#002114] hover:bg-[#143823] text-white text-sm font-semibold rounded-lg flex items-center gap-1.5 transition-colors shadow-sm"
                                    onClick={openGeneratorModal}
                                >
                                    <span className="material-symbols-outlined text-[18px] text-[#82F5C1]">
                                        auto_fix_high
                                    </span>
                                    <span>Generator Slot Otomatis</span>
                                </button>
                                <button
                                    type="button"
                                    className="h-10 px-space-lg bg-surface-container-lowest border border-outline-variant/60 hover:bg-surface-container hover:border-primary-container text-primary text-sm font-semibold rounded-lg flex items-center gap-space-xs transition-colors shadow-sm"
                                    onClick={openCreateJam}
                                >
                                    <span className="material-symbols-outlined text-[18px]">
                                        add_alarm
                                    </span>
                                    <span>+ Tambah Jam</span>
                                </button>
                            </div>
                        </div>

                        {/* Table of Slots */}
                        <div className="bg-surface-container-lowest rounded-xl border border-outline-variant/40 overflow-hidden shadow-sm">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="bg-surface-container-low border-b border-outline-variant/40">
                                            <th
                                                className="py-space-md px-space-lg text-xs text-secondary uppercase tracking-wider font-semibold w-36"
                                                scope="col"
                                            >
                                                Jam Ke-
                                            </th>
                                            <th
                                                className="py-space-md px-space-lg text-xs text-secondary uppercase tracking-wider font-semibold"
                                                scope="col"
                                            >
                                                Rentang Waktu
                                            </th>
                                            <th
                                                className="py-space-md px-space-lg text-xs text-secondary uppercase tracking-wider font-semibold w-40"
                                                scope="col"
                                            >
                                                Jenis Kegiatan
                                            </th>
                                            <th
                                                className="py-space-md px-space-lg text-xs text-secondary uppercase tracking-wider font-semibold w-40"
                                                scope="col"
                                            >
                                                Status Validasi
                                            </th>
                                            <th
                                                className="py-space-md px-space-lg text-xs text-secondary uppercase tracking-wider font-semibold w-28 text-center"
                                                scope="col"
                                            >
                                                Aksi
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-outline-variant/20 text-sm text-on-surface">
                                        {slotRowsWithBreaks.length ===
                                        0 ? (
                                            <tr>
                                                <td
                                                    colSpan="5"
                                                    className="py-12 text-center text-secondary text-sm"
                                                >
                                                    Belum ada slot jam
                                                    pelajaran untuk{' '}
                                                    {SESI_OPTIONS.find(o => o.value === selectedSesi)?.label || 'Sesi Pagi'} - {HARI_OPTIONS.find(o => o.value === Number(selectedHari))?.label || 'Senin'}
                                                    .
                                                </td>
                                            </tr>
                                        ) : (
                                            slotRowsWithBreaks.map(
                                                (row, idx) => {
                                                    if (
                                                        row.type ===
                                                        'break'
                                                    ) {
                                                        return (
                                                            <tr
                                                                key={`break-${idx}`}
                                                                className="bg-surface-container-low/40"
                                                            >
                                                                <td className="py-space-sm px-space-lg font-semibold text-secondary flex items-center gap-2">
                                                                    <span className="material-symbols-outlined text-[16px] text-amber-600">
                                                                        coffee
                                                                    </span>
                                                                    <span>
                                                                        {
                                                                            row.title
                                                                        }
                                                                    </span>
                                                                </td>
                                                                <td className="py-space-sm px-space-lg font-mono text-[13px] text-secondary font-medium">
                                                                    {
                                                                        row.timeRange
                                                                    }
                                                                </td>
                                                                <td className="py-space-sm px-space-lg text-secondary">
                                                                    Jeda
                                                                </td>
                                                                <td className="py-space-sm px-space-lg">
                                                                    <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-amber-50 text-amber-700 border border-amber-200">
                                                                        {
                                                                            row.duration
                                                                        }
                                                                    </span>
                                                                </td>
                                                                <td className="py-space-sm px-space-lg text-center">
                                                                    <span className="text-xs text-secondary">
                                                                        Jeda
                                                                    </span>
                                                                </td>
                                                            </tr>
                                                        );
                                                    }

                                                    const slot =
                                                        row.data;
                                                    return (
                                                        <tr
                                                            key={`slot-${slot.id}`}
                                                            className="hover:bg-surface-container-low/50 transition-colors"
                                                        >
                                                            <td className="py-space-md px-space-lg font-semibold text-on-surface">
                                                                Jam Ke-
                                                                {
                                                                    slot.jam_ke
                                                                }
                                                            </td>
                                                            <td className="py-space-md px-space-lg font-mono text-[13px] text-on-surface">
                                                                {formatTime(
                                                                    slot.mulai ||
                                                                        slot.waktu_mulai,
                                                                )}{' '}
                                                                -{' '}
                                                                {formatTime(
                                                                    slot.selesai ||
                                                                        slot.waktu_selesai,
                                                                )}
                                                            </td>
                                                            <td className="py-space-md px-space-lg text-secondary capitalize">
                                                                <span
                                                                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${getJenisBadgeClass(slot.jenis_kegiatan)}`}
                                                                >
                                                                    {JENIS_KEGIATAN_OPTIONS.find(o => o.value === slot.jenis_kegiatan)?.label || slot.jenis_kegiatan}
                                                                </span>
                                                            </td>
                                                            <td className="py-space-md px-space-lg">
                                                                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
                                                                    Aman
                                                                </span>
                                                            </td>
                                                            <td className="py-space-md px-space-lg text-center">
                                                                <div className="inline-flex items-center gap-1 justify-center">
                                                                    <button
                                                                        type="button"
                                                                        className="px-2 h-8 rounded-lg flex items-center gap-1 text-xs font-semibold text-[#006C4A] hover:bg-emerald-50 border border-emerald-200/70 transition-colors whitespace-nowrap"
                                                                        onClick={() => applyJamWeek(slot)}
                                                                        title="Terapkan slot ini ke Senin–Jumat"
                                                                    >
                                                                        <span className="material-symbols-outlined text-[15px]">
                                                                            calendar_month
                                                                        </span>
                                                                        <span>1 Minggu</span>
                                                                    </button>
                                                                    <button
                                                                        className="w-8 h-8 rounded-lg flex items-center justify-center text-secondary hover:text-primary hover:bg-emerald-50 transition-colors"
                                                                        onClick={() =>
                                                                            openEditJam(
                                                                                slot,
                                                                            )
                                                                        }
                                                                        title="Ubah Slot"
                                                                    >
                                                                        <span className="material-symbols-outlined text-[18px]">
                                                                            edit
                                                                        </span>
                                                                    </button>
                                                                    <button
                                                                        className="w-8 h-8 rounded-lg flex items-center justify-center text-secondary hover:text-error hover:bg-error-container/40 transition-colors"
                                                                        onClick={() =>
                                                                            confirmDelete(
                                                                                'jam',
                                                                                slot,
                                                                            )
                                                                        }
                                                                        title="Hapus Slot"
                                                                    >
                                                                        <span className="material-symbols-outlined text-[18px]">
                                                                            delete
                                                                        </span>
                                                                    </button>
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    );
                                                },
                                            )
                                        )}
                                    </tbody>
                                </table>
                            </div>

                            {/* Footer Note for Slots */}
                            <div className="py-space-sm px-space-lg bg-surface-container-low border-t border-outline-variant/40 flex items-center justify-between text-secondary text-xs">
                                <span className="flex items-center gap-1.5">
                                    <span className="material-symbols-outlined text-[16px] text-primary">
                                        verified
                                    </span>
                                    Semua slot sinkron dengan Kalender
                                    Akademik SMPN 2 Soreang
                                </span>
                                <span className="font-mono text-xs">
                                    Durasi Jam: 30-40 Menit
                                </span>
                            </div>
                        </div>
                    </section>
                )}

                {/* MODAL DIALOG: TAMBAH / UBAH MATA PELAJARAN */}
                <Modal show={mapelModalOpen} onClose={closeMapelModal} maxWidth="lg">
                    <div className="bg-surface-container-lowest">
                        {/* Modal Header */}
                        <div className="px-6 py-4 border-b border-outline-variant/40 flex items-center justify-between bg-surface-container-lowest">
                            <div className="flex items-center gap-space-sm">
                                <div className="w-7 h-7 rounded-lg bg-emerald-50 text-primary flex items-center justify-center">
                                    <span className="material-symbols-outlined text-[18px]">
                                        post_add
                                    </span>
                                </div>
                                <h2 className="text-base font-semibold text-on-surface">
                                    {editingMapel
                                        ? `Ubah Mata Pelajaran: ${editingMapel.kode || editingMapel.kode_mapel}`
                                        : 'Tambah Mata Pelajaran'}
                                </h2>
                            </div>
                            <button
                                className="w-8 h-8 rounded-lg flex items-center justify-center text-secondary hover:text-on-surface hover:bg-surface-container transition-colors"
                                onClick={closeMapelModal}
                                type="button"
                            >
                                <span className="material-symbols-outlined text-[20px]">
                                    close
                                </span>
                            </button>
                        </div>

                        {/* Modal Form */}
                        <form
                            onSubmit={submitMapel}
                            className="p-6 flex flex-col gap-4"
                        >
                            {/* Kode Mapel */}
                            <div className="flex flex-col gap-1.5">
                                <label
                                    className="text-xs text-on-surface font-semibold"
                                    htmlFor="input-kode"
                                >
                                    Kode Mapel
                                </label>
                                <input
                                    id="input-kode"
                                    className="w-full h-10 px-3 bg-surface-container-lowest border border-outline-variant rounded-lg text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container transition-[border-color,box-shadow] duration-150"
                                    placeholder="contoh: MAT-01"
                                    required
                                    type="text"
                                    value={mapelForm.data.kode}
                                    onChange={(e) =>
                                        mapelForm.setData('kode', e.target.value)
                                    }
                                />
                                <InputError
                                    message={
                                        mapelForm.errors.kode ||
                                        mapelForm.errors.kode_mapel
                                    }
                                />
                            </div>

                            {/* Nama Mapel */}
                            <div className="flex flex-col gap-1.5">
                                <label
                                    className="text-xs text-on-surface font-semibold"
                                    htmlFor="input-nama"
                                >
                                    Nama Mata Pelajaran
                                </label>
                                <input
                                    id="input-nama"
                                    className="w-full h-10 px-3 bg-surface-container-lowest border border-outline-variant rounded-lg text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container transition-[border-color,box-shadow] duration-150"
                                    placeholder="contoh: Pendidikan Pancasila"
                                    required
                                    type="text"
                                    value={mapelForm.data.nama}
                                    onChange={(e) =>
                                        mapelForm.setData('nama', e.target.value)
                                    }
                                />
                                <InputError
                                    message={
                                        mapelForm.errors.nama ||
                                        mapelForm.errors.nama_mapel
                                    }
                                />
                            </div>

                            {/* Kelompok Kurikulum */}
                            <div className="flex flex-col gap-1.5">
                                <label
                                    className="text-xs text-on-surface font-semibold"
                                    htmlFor="select-kelompok"
                                >
                                    Kelompok Kurikulum
                                </label>
                                <div className="relative">
                                    <select
                                        id="select-kelompok"
                                        className="w-full h-10 px-3 pr-9 bg-none bg-surface-container-lowest border border-outline-variant rounded-lg text-sm text-on-surface appearance-none focus:outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container transition-[border-color,box-shadow] duration-150 cursor-pointer"
                                        required
                                        value={mapelForm.data.kelompok_kurikulum}
                                        onChange={(e) =>
                                            mapelForm.setData(
                                                'kelompok_kurikulum',
                                                e.target.value,
                                            )
                                        }
                                    >
                                        {KELOMPUK_OPTIONS.map((opt) => (
                                            <option key={opt} value={opt}>
                                                {opt}
                                            </option>
                                        ))}
                                    </select>
                                    <span className="material-symbols-outlined absolute right-2.5 top-1/2 -translate-y-1/2 text-outline text-[18px] pointer-events-none">
                                        expand_more
                                    </span>
                                </div>
                                <InputError
                                    message={mapelForm.errors.kelompok_kurikulum}
                                />
                            </div>

                            {/* Modal Footer Actions */}
                            <div className="mt-space-sm pt-space-md border-t border-outline-variant/30 flex items-center justify-end gap-space-sm">
                                <button
                                    className="h-10 px-space-md bg-surface-container-lowest border border-outline-variant/60 hover:bg-surface-container text-secondary hover:text-on-surface text-sm font-medium rounded-lg transition-colors"
                                    onClick={closeMapelModal}
                                    type="button"
                                >
                                    Batal
                                </button>
                                <button
                                    className="h-10 px-space-lg bg-primary-container hover:bg-primary text-on-primary text-sm font-semibold rounded-lg flex items-center gap-space-xs transition-colors shadow-sm disabled:opacity-50"
                                    disabled={mapelForm.processing}
                                    type="submit"
                                >
                                    <span>+ Simpan</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </Modal>

                {/* MODAL DIALOG: TAMBAH / UBAH SLOT JAM PELAJARAN (REACT MODAL) */}
                <Modal show={jamModalOpen} onClose={closeJamModal} maxWidth="lg">
                    <div className="bg-surface-container-lowest">
                        {/* Modal Header */}
                        <div className="px-6 py-4 border-b border-outline-variant/40 flex items-center justify-between bg-surface-container-lowest">
                            <div className="flex items-center gap-space-sm">
                                <div className="w-7 h-7 rounded-lg bg-emerald-50 text-primary flex items-center justify-center">
                                    <span className="material-symbols-outlined text-[18px]">
                                        alarm_add
                                    </span>
                                </div>
                                <h2 className="text-base font-semibold text-on-surface">
                                    {editingJam
                                        ? `Ubah Slot: Jam Ke-${editingJam.jam_ke} (${SESI_OPTIONS.find(o => o.value === editingJam.sesi)?.label} - ${HARI_OPTIONS.find(o => o.value === editingJam.hari)?.label})`
                                        : 'Tambah Slot Jam Pelajaran'}
                                </h2>
                            </div>
                            <button
                                className="w-8 h-8 rounded-lg flex items-center justify-center text-secondary hover:text-on-surface hover:bg-surface-container transition-colors"
                                onClick={closeJamModal}
                                type="button"
                            >
                                <span className="material-symbols-outlined text-[20px]">
                                    close
                                </span>
                            </button>
                        </div>

                        {/* Modal Form */}
                        <form
                            onSubmit={submitJam}
                            className="p-6 flex flex-col gap-4"
                        >
                            {/* Overlap / General Error Alert */}
                            {(jamForm.errors.mulai || jamForm.errors.selesai) && (
                                <div className="p-3 rounded-lg bg-error-container/40 border border-error/20 text-xs text-error flex items-start gap-2">
                                    <span className="material-symbols-outlined text-[16px] shrink-0 mt-0.5">
                                        error
                                    </span>
                                    <div>
                                        {jamForm.errors.mulai && (
                                            <p>{jamForm.errors.mulai}</p>
                                        )}
                                        {jamForm.errors.selesai && (
                                            <p>{jamForm.errors.selesai}</p>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* Sesi */}
                            <div className="flex flex-col gap-1.5">
                                <label
                                    className="text-xs text-on-surface font-semibold"
                                    htmlFor="select-jam-sesi"
                                >
                                    Sesi
                                </label>
                                <div className="relative">
                                    <select
                                        id="select-jam-sesi"
                                        className="w-full h-10 px-3 pr-9 bg-none bg-surface-container-lowest border border-outline-variant rounded-lg text-sm text-on-surface appearance-none focus:outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container transition-[border-color,box-shadow] duration-150 cursor-pointer"
                                        required
                                        value={jamForm.data.sesi}
                                        onChange={(e) =>
                                            jamForm.setData(
                                                'sesi',
                                                e.target.value,
                                            )
                                        }
                                    >
                                        {SESI_OPTIONS.map((opt) => (
                                            <option key={opt.value} value={opt.value}>
                                                {opt.label}
                                            </option>
                                        ))}
                                    </select>
                                    <span className="material-symbols-outlined absolute right-2.5 top-1/2 -translate-y-1/2 text-outline text-[18px] pointer-events-none">
                                        expand_more
                                    </span>
                                </div>
                                <InputError
                                    message={jamForm.errors.sesi}
                                />
                            </div>

                            {/* Hari */}
                            <div className="flex flex-col gap-1.5">
                                <label
                                    className="text-xs text-on-surface font-semibold"
                                    htmlFor="select-jam-hari"
                                >
                                    Hari
                                </label>
                                <div className="relative">
                                    <select
                                        id="select-jam-hari"
                                        className="w-full h-10 px-3 pr-9 bg-none bg-surface-container-lowest border border-outline-variant rounded-lg text-sm text-on-surface appearance-none focus:outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container transition-[border-color,box-shadow] duration-150 cursor-pointer"
                                        required
                                        value={jamForm.data.hari}
                                        onChange={(e) =>
                                            jamForm.setData(
                                                'hari',
                                                Number(e.target.value),
                                            )
                                        }
                                    >
                                        {HARI_OPTIONS.map((opt) => (
                                            <option key={opt.value} value={opt.value}>
                                                {opt.label}
                                            </option>
                                        ))}
                                    </select>
                                    <span className="material-symbols-outlined absolute right-2.5 top-1/2 -translate-y-1/2 text-outline text-[18px] pointer-events-none">
                                        expand_more
                                    </span>
                                </div>
                                <InputError
                                    message={jamForm.errors.hari}
                                />
                            </div>

                            {/* Jenis Kegiatan */}
                            <div className="flex flex-col gap-1.5">
                                <label
                                    className="text-xs text-on-surface font-semibold"
                                    htmlFor="select-jenis-kegiatan"
                                >
                                    Jenis Kegiatan
                                </label>
                                <div className="relative">
                                    <select
                                        id="select-jenis-kegiatan"
                                        className="w-full h-10 px-3 pr-9 bg-none bg-surface-container-lowest border border-outline-variant rounded-lg text-sm text-on-surface appearance-none focus:outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container transition-[border-color,box-shadow] duration-150 cursor-pointer"
                                        required
                                        value={jamForm.data.jenis_kegiatan}
                                        onChange={(e) =>
                                            jamForm.setData(
                                                'jenis_kegiatan',
                                                e.target.value,
                                            )
                                        }
                                    >
                                        {JENIS_KEGIATAN_OPTIONS.map((opt) => (
                                            <option key={opt.value} value={opt.value}>
                                                {opt.label}
                                            </option>
                                        ))}
                                    </select>
                                    <span className="material-symbols-outlined absolute right-2.5 top-1/2 -translate-y-1/2 text-outline text-[18px] pointer-events-none">
                                        expand_more
                                    </span>
                                </div>
                                <InputError
                                    message={jamForm.errors.jenis_kegiatan}
                                />
                            </div>

                            {/* Jam Ke- */}
                            <div className="flex flex-col gap-1.5">
                                <label
                                    className="text-xs text-on-surface font-semibold"
                                    htmlFor="input-jam-ke"
                                >
                                    Jam Ke-
                                </label>
                                <input
                                    id="input-jam-ke"
                                    className="w-full h-10 px-3 bg-surface-container-lowest border border-outline-variant rounded-lg text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container transition-[border-color,box-shadow] duration-150"
                                    min="1"
                                    max="20"
                                    required
                                    type="number"
                                    value={jamForm.data.jam_ke}
                                    onChange={(e) =>
                                        jamForm.setData(
                                            'jam_ke',
                                            Number(e.target.value),
                                        )
                                    }
                                />
                                <InputError message={jamForm.errors.jam_ke} />
                            </div>

                            {/* Rentang Waktu: Mulai & Selesai */}
                            <div className="grid grid-cols-2 gap-space-md">
                                <div className="flex flex-col gap-1.5">
                                    <label
                                        className="text-xs text-on-surface font-semibold"
                                        htmlFor="input-mulai"
                                    >
                                        Waktu Mulai
                                    </label>
                                    <input
                                        id="input-mulai"
                                        className="w-full h-10 px-3 bg-surface-container-lowest border border-outline-variant rounded-lg text-sm text-on-surface focus:outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container transition-[border-color,box-shadow] duration-150"
                                        required
                                        type="time"
                                        value={jamForm.data.mulai}
                                        onChange={(e) =>
                                            jamForm.setData('mulai', e.target.value)
                                        }
                                    />
                                </div>

                                <div className="flex flex-col gap-1.5">
                                    <label
                                        className="text-xs text-on-surface font-semibold"
                                        htmlFor="input-selesai"
                                    >
                                        Waktu Selesai
                                    </label>
                                    <input
                                        id="input-selesai"
                                        className="w-full h-10 px-3 bg-surface-container-lowest border border-outline-variant rounded-lg text-sm text-on-surface focus:outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container transition-[border-color,box-shadow] duration-150"
                                        required
                                        type="time"
                                        value={jamForm.data.selesai}
                                        onChange={(e) =>
                                            jamForm.setData(
                                                'selesai',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </div>
                            </div>

                            {/* Cakupan Penerapan Hari */}
                            <div className="flex flex-col gap-1.5">
                                <label
                                    className="text-xs text-on-surface font-semibold"
                                    htmlFor="select-cakupan-hari"
                                >
                                    Terapkan ke Hari
                                </label>
                                <div className="relative">
                                    <select
                                        id="select-cakupan-hari"
                                        className="w-full h-10 px-3 pr-9 bg-none bg-surface-container-lowest border border-outline-variant rounded-lg text-sm text-on-surface appearance-none focus:outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container transition-[border-color,box-shadow] duration-150 cursor-pointer"
                                        value={jamForm.data.cakupan_hari || 'single'}
                                        onChange={(e) =>
                                            jamForm.setData(
                                                'cakupan_hari',
                                                e.target.value,
                                            )
                                        }
                                    >
                                        <option value="single">Hanya Hari Terpilih ({HARI_OPTIONS.find(o => o.value === Number(jamForm.data.hari))?.label || '1 Hari'})</option>
                                        <option value="senin-kamis">Senin – Kamis</option>
                                        <option value="seminggu">Satu Minggu (Senin – Jumat)</option>
                                    </select>
                                    <span className="material-symbols-outlined absolute right-2.5 top-1/2 -translate-y-1/2 text-outline text-[18px] pointer-events-none">
                                        expand_more
                                    </span>
                                </div>
                                <InputError message={jamForm.errors.mulai || jamForm.errors.selesai || jamForm.errors.jam_pelajaran} />
                            </div>

                            {/* Modal Footer Actions */}
                            <div className="mt-space-sm pt-space-md border-t border-outline-variant/30 flex items-center justify-end gap-space-sm">
                                <button
                                    className="h-10 px-space-md bg-surface-container-lowest border border-outline-variant/60 hover:bg-surface-container text-secondary hover:text-on-surface text-sm font-medium rounded-lg transition-colors"
                                    onClick={closeJamModal}
                                    type="button"
                                >
                                    Batal
                                </button>
                                <button
                                    className="h-10 px-space-lg bg-primary-container hover:bg-primary text-on-primary text-sm font-semibold rounded-lg flex items-center gap-space-xs transition-colors shadow-sm disabled:opacity-50"
                                    disabled={jamForm.processing}
                                    type="submit"
                                >
                                    <span>+ Simpan Slot</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </Modal>

                {/* MODAL GENERATOR SLOT JAM OTOMATIS */}
                <Modal
                    show={generatorModalOpen}
                    onClose={() => setGeneratorModalOpen(false)}
                    maxWidth="lg"
                >
                    <div className="w-full bg-white rounded-2xl p-5 sm:p-6 shadow-xl">
                        <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-4">
                            <div>
                                <h3 className="font-bold text-lg text-[#111C2D]">
                                    Generator Slot Jam Otomatis
                                </h3>
                                <p className="text-xs text-[#3F463F] mt-0.5">
                                    Buat rangkaian slot jam pelajaran tanpa tumpang tindih secara otomatis.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setGeneratorModalOpen(false)}
                                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                            >
                                <span className="material-symbols-outlined text-[20px]">close</span>
                            </button>
                        </div>

                        <form onSubmit={submitGenerator} className="space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <InputLabel value="Kelompok Hari" />
                                    <select
                                        value={generatorForm.data.kelompok_hari}
                                        onChange={(e) => generatorForm.setData('kelompok_hari', e.target.value)}
                                        className="mt-1 w-full rounded-lg border-slate-300 text-sm focus:border-[#006C4A] focus:ring-[#006C4A]"
                                    >
                                        <option value="senin-kamis">Senin – Kamis (4 Hari)</option>
                                        <option value="jumat">Jumat (1 Hari)</option>
                                    </select>
                                    <InputError message={generatorForm.errors.kelompok_hari} className="mt-1" />
                                </div>

                                <div>
                                    <InputLabel value="Sesi" />
                                    <select
                                        value={generatorForm.data.sesi}
                                        onChange={(e) => generatorForm.setData('sesi', e.target.value)}
                                        className="mt-1 w-full rounded-lg border-slate-300 text-sm focus:border-[#006C4A] focus:ring-[#006C4A]"
                                    >
                                        <option value="pagi">Sesi Pagi</option>
                                        <option value="siang">Sesi Siang</option>
                                    </select>
                                    <InputError message={generatorForm.errors.sesi} className="mt-1" />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <div>
                                    <InputLabel value="Jam Mulai Awal" />
                                    <input
                                        type="time"
                                        value={generatorForm.data.jam_mulai_awal}
                                        onChange={(e) => generatorForm.setData('jam_mulai_awal', e.target.value)}
                                        className="mt-1 w-full rounded-lg border-slate-300 text-sm focus:border-[#006C4A] focus:ring-[#006C4A]"
                                    />
                                    <InputError message={generatorForm.errors.jam_mulai_awal} className="mt-1" />
                                </div>

                                <div>
                                    <InputLabel value="Jumlah Jam" />
                                    <input
                                        type="number"
                                        min="1"
                                        max="15"
                                        value={generatorForm.data.jumlah_jam}
                                        onChange={(e) => generatorForm.setData('jumlah_jam', Number(e.target.value))}
                                        className="mt-1 w-full rounded-lg border-slate-300 text-sm focus:border-[#006C4A] focus:ring-[#006C4A]"
                                    />
                                    <InputError message={generatorForm.errors.jumlah_jam} className="mt-1" />
                                </div>

                                <div>
                                    <InputLabel value="Durasi / Jam (Menit)" />
                                    <input
                                        type="number"
                                        min="15"
                                        max="90"
                                        value={generatorForm.data.durasi_menit}
                                        onChange={(e) => generatorForm.setData('durasi_menit', Number(e.target.value))}
                                        className="mt-1 w-full rounded-lg border-slate-300 text-sm focus:border-[#006C4A] focus:ring-[#006C4A]"
                                    />
                                    <InputError message={generatorForm.errors.durasi_menit} className="mt-1" />
                                </div>
                            </div>

                            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-3">
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={generatorForm.data.sisip_istirahat}
                                        onChange={(e) => generatorForm.setData('sisip_istirahat', e.target.checked)}
                                        className="rounded border-slate-300 text-[#006C4A] focus:ring-[#006C4A]"
                                    />
                                    <span className="text-xs font-bold text-[#111C2D]">
                                        Sisipkan Jeda Jam Istirahat
                                    </span>
                                </label>

                                {generatorForm.data.sisip_istirahat && (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <div>
                                            <InputLabel value="Istirahat Setelah Jam Ke-" />
                                            <input
                                                type="number"
                                                min="1"
                                                max="14"
                                                value={generatorForm.data.istirahat_setelah_jam}
                                                onChange={(e) => generatorForm.setData('istirahat_setelah_jam', Number(e.target.value))}
                                                className="mt-1 w-full rounded-lg border-slate-300 text-sm focus:border-[#006C4A] focus:ring-[#006C4A]"
                                            />
                                        </div>
                                        <div>
                                            <InputLabel value="Durasi Istirahat (Menit)" />
                                            <input
                                                type="number"
                                                min="5"
                                                max="60"
                                                value={generatorForm.data.durasi_istirahat}
                                                onChange={(e) => generatorForm.setData('durasi_istirahat', Number(e.target.value))}
                                                className="mt-1 w-full rounded-lg border-slate-300 text-sm focus:border-[#006C4A] focus:ring-[#006C4A]"
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                                <button
                                    type="button"
                                    onClick={() => setGeneratorModalOpen(false)}
                                    className="h-10 px-4 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={generatorForm.processing}
                                    className="h-10 px-5 rounded-lg bg-[#002114] hover:bg-[#143823] text-white text-sm font-semibold disabled:opacity-50"
                                >
                                    {generatorForm.processing ? 'Memproses...' : 'Generate Slot Jam'}
                                </button>
                            </div>
                        </form>
                    </div>
                </Modal>

                {/* MODAL CONFIRM DELETE */}
                <Modal
                    show={deleteModal.open}
                    onClose={closeDeleteModal}
                    maxWidth="sm"
                >
                    <div className="p-6 bg-surface-container-lowest rounded-xl">
                        <div className="flex items-center gap-3 text-error mb-4">
                            <div className="w-10 h-10 rounded-full bg-error-container/40 flex items-center justify-center shrink-0">
                                <span className="material-symbols-outlined text-[24px]">
                                    warning
                                </span>
                            </div>
                            <div>
                                <h3 className="font-semibold text-base text-on-surface">
                                    Konfirmasi Hapus Data
                                </h3>
                                <p className="text-xs text-secondary mt-0.5">
                                    Tindakan ini tidak dapat dibatalkan.
                                </p>
                            </div>
                        </div>

                        <p className="text-sm text-secondary mb-6">
                            {deleteModal.type === 'mapel' &&
                                `Apakah Anda yakin ingin menghapus mata pelajaran "${deleteModal.item?.nama || deleteModal.item?.nama_mapel}" (${deleteModal.item?.kode || deleteModal.item?.kode_mapel})?`}
                            {deleteModal.type === 'jam' &&
                                `Apakah Anda yakin ingin menghapus slot Jam Ke-${deleteModal.item?.jam_ke} (${SESI_OPTIONS.find(o => o.value === deleteModal.item?.sesi)?.label} - ${HARI_OPTIONS.find(o => o.value === deleteModal.item?.hari)?.label})?`}
                        </p>

                        <div className="flex items-center justify-end gap-3">
                            <button
                                type="button"
                                onClick={closeDeleteModal}
                                className="px-4 py-2 border border-outline-variant/60 text-secondary hover:text-on-surface rounded-lg text-sm font-medium transition-colors"
                            >
                                Batal
                            </button>
                            <button
                                type="button"
                                onClick={handleDelete}
                                className="px-4 py-2 bg-error hover:bg-red-700 text-white rounded-lg text-sm font-semibold transition-colors shadow-sm"
                            >
                                Hapus
                            </button>
                        </div>
                    </div>
                </Modal>
            </div>
        </AuthenticatedLayout>
    );
}