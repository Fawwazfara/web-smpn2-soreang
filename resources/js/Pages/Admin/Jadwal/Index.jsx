import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Modal from '@/Components/Modal';
import PrimaryButton from '@/Components/PrimaryButton';
import SecondaryButton from '@/Components/SecondaryButton';
import DangerButton from '@/Components/DangerButton';
import TextInput from '@/Components/TextInput';
import InputLabel from '@/Components/InputLabel';
import InputError from '@/Components/InputError';
import { Head, router, useForm } from '@inertiajs/react';
import { useState, useMemo, useCallback } from 'react';

const HARI_NAMES = {
    1: 'Senin',
    2: 'Selasa',
    3: 'Rabu',
    4: 'Kamis',
    5: 'Jumat',
};

const MAPEL_CATEGORIES = {
    mipa: { bg: 'bg-emerald-50', text: 'text-emerald-900', border: 'border-emerald-200', icon: '🔬' },
    sosial: { bg: 'bg-amber-50', text: 'text-amber-900', border: 'border-amber-200', icon: '📚' },
    bahasa: { bg: 'bg-indigo-50', text: 'text-indigo-900', border: 'border-indigo-200', icon: '🌍' },
    default: { bg: 'bg-slate-50', text: 'text-slate-900', border: 'border-slate-200', icon: '📖' },
};

const SPECIAL_SLOT_TYPES = {
    upacara: { label: 'Upacara', icon: '🎌', bg: 'bg-slate-100', text: 'text-slate-600', border: 'border-slate-200' },
    dhuha: { label: 'Dhuha', icon: '🤲', bg: 'bg-amber-100', text: 'text-amber-700', border: 'border-amber-200' },
    mengaji: { label: 'Mengaji', icon: '📖', bg: 'bg-emerald-100', text: 'text-emerald-700', border: 'border-emerald-200' },
    istirahat: { label: 'Istirahat', icon: '☕', bg: 'bg-rose-100', text: 'text-rose-700', border: 'border-rose-200' },
};

const getMapelCategory = (mapel) => {
    if (!mapel?.kode) return 'default';
    const kode = mapel.kode.toUpperCase();
    if (['MTK', 'IPA', 'FIS', 'KIM', 'BIO', 'INF', 'TIK'].includes(kode)) return 'mipa';
    if (['IPS', 'SEJ', 'GEO', 'SOS', 'EKO', 'PKN'].includes(kode)) return 'sosial';
    if (['BIN', 'BIG', 'ARA', 'JEP', 'MAN', 'SUN'].includes(kode)) return 'bahasa';
    return 'default';
};

const isSpecialSlot = (slot) => {
    if (!slot?.mapel?.kode) return null;
    const kode = slot.mapel.kode.toUpperCase();
    if (['UPACARA', 'UPC'].includes(kode)) return 'upacara';
    if (['DHUHA', 'DHU'].includes(kode)) return 'dhuha';
    if (['MENGAJI', 'MGJ', 'QUR', 'QURAN'].includes(kode)) return 'mengaji';
    if (['ISTIRAHAT', 'IST', 'BREAK', 'REHAT'].includes(kode)) return 'istirahat';
    return null;
};

export default function Index({ versions, selectedVersion, slots, kelasList, mapelList, guruList, jamList, allJamList = [], flash, selectedSesi, selectedHari }) {
    const [showVersionModal, setShowVersionModal] = useState(false);
    const [showSlotModal, setShowSlotModal] = useState(false);
    const [showGenerateModal, setShowGenerateModal] = useState(false);
    const [showCopyModal, setShowCopyModal] = useState(false);
    const [showBulkCopyModal, setShowBulkCopyModal] = useState(false);
    const [showImportModal, setShowImportModal] = useState(false);

    const [editingVersion, setEditingVersion] = useState(null);
    const [matrixMode, setMatrixMode] = useState('by_day'); // 'by_day' | 'by_class'
    const [sesiFilter, setSesiFilter] = useState(selectedSesi || 'pagi');
    const [hariFilter, setHariFilter] = useState(selectedHari && selectedHari !== 'all' ? String(selectedHari) : 'all');
    const [selectedKelasFilter, setSelectedKelasFilter] = useState('all');
    const [editingCell, setEditingCell] = useState(null);

    // Kelola Slot Jam Pelajaran Modal States
    const [showJamManagerModal, setShowJamManagerModal] = useState(false);
    const [jamManagerTab, setJamManagerTab] = useState('list'); // 'list' | 'form' | 'generator'
    const [jamFilterSesi, setJamFilterSesi] = useState('pagi');
    const [jamFilterHari, setJamFilterHari] = useState(1);
    const [editingJamItem, setEditingJamItem] = useState(null);
    const [importKelasId, setImportKelasId] = useState('');
    const [importSesi, setImportSesi] = useState(selectedSesi || 'pagi');
    const [importFile, setImportFile] = useState(null);
    const [importReplace, setImportReplace] = useState(true);
    const [importAllowCombined, setImportAllowCombined] = useState(false);
    const [importProcessing, setImportProcessing] = useState(false);

    const versionForm = useForm({
        nama: '',
        berlaku_mulai: '',
        berlaku_sampai: '',
        source_versi_id: '',
    });

    const generateForm = useForm({
        tanggal_mulai: new Date().toISOString().slice(0, 10),
        tanggal_selesai: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
        sesi: selectedSesi || 'pagi',
    });

    const copyForm = useForm({
        source_versi_id: versions.filter(v => v.id !== selectedVersion?.id)[0]?.id || '',
    });

    const bulkCopyForm = useForm({
        source_kelas_id: '',
        target_kelas_ids: [],
        izinkan_kelas_gabungan: false,
    });

    const slotForm = useForm({
        hari: 1,
        jam_pelajaran_id: '',
        kelas_id: '',
        mapel_id: '',
        guru_id: '',
        durasi: 1,
        izinkan_kelas_gabungan: false,
    });

    const jamCrudForm = useForm({
        sesi: 'pagi',
        hari: 1,
        jam_ke: 1,
        mulai: '07:00',
        selesai: '07:40',
        jenis_kegiatan: 'kbm',
        cakupan_hari: 'single',
        redirect_to: 'jadwal',
    });

    const jamGenForm = useForm({
        kelompok_hari: 'senin-kamis',
        sesi: 'pagi',
        jam_mulai_awal: '07:00',
        jumlah_jam: 8,
        durasi_menit: 40,
        sisip_istirahat: true,
        istirahat_setelah_jam: 4,
        durasi_istirahat: 20,
        redirect_to: 'jadwal',
    });

    const openJamForm = (item = null) => {
        jamCrudForm.clearErrors();
        if (item) {
            setEditingJamItem(item);
            jamCrudForm.setData({
                sesi: item.sesi || 'pagi',
                hari: Number(item.hari) || 1,
                jam_ke: Number(item.jam_ke) || 1,
                mulai: item.mulai?.slice(0, 5) || '07:00',
                selesai: item.selesai?.slice(0, 5) || '07:40',
                jenis_kegiatan: item.jenis_kegiatan || 'kbm',
                cakupan_hari: 'single',
                redirect_to: 'jadwal',
            });
        } else {
            setEditingJamItem(null);
            const existing = (allJamList || []).filter((j) => j.sesi === jamFilterSesi && Number(j.hari) === Number(jamFilterHari));
            const maxKe = existing.reduce((m, j) => Math.max(m, Number(j.jam_ke) || 0), 0);
            jamCrudForm.setData({
                sesi: jamFilterSesi,
                hari: jamFilterHari,
                jam_ke: maxKe + 1,
                mulai: '07:00',
                selesai: '07:40',
                jenis_kegiatan: 'kbm',
                cakupan_hari: 'single',
                redirect_to: 'jadwal',
            });
        }
        setJamManagerTab('form');
    };

    const submitJamCrud = (e) => {
        e.preventDefault();
        if (editingJamItem) {
            jamCrudForm.patch(route('jam-pelajaran.update', editingJamItem.id), {
                preserveScroll: true,
                onSuccess: () => {
                    setEditingJamItem(null);
                    setJamManagerTab('list');
                },
            });
        } else {
            jamCrudForm.post(route('jam-pelajaran.store'), {
                preserveScroll: true,
                onSuccess: () => setJamManagerTab('list'),
            });
        }
    };

    const deleteJamItem = (item) => {
        if (!confirm(`Hapus Jam Ke-${item.jam_ke} (${item.mulai?.slice(0, 5)}–${item.selesai?.slice(0, 5)})?`)) return;
        router.delete(route('jam-pelajaran.destroy', item.id), {
            data: { redirect_to: 'jadwal' },
            preserveScroll: true,
        });
    };

    const applyJamWeek = (item) => {
        router.post(
            route('jam-pelajaran.apply-week', item.id),
            { redirect_to: 'jadwal' },
            { preserveScroll: true },
        );
    };

    const submitJamGen = (e) => {
        e.preventDefault();
        jamGenForm.post(route('jam-pelajaran.generate'), {
            preserveScroll: true,
            onSuccess: () => setJamManagerTab('list'),
        });
    };

    const openCreateVersion = () => {
        setEditingVersion(null);
        versionForm.reset();
        versionForm.clearErrors();
        setShowVersionModal(true);
    };

    const openEditVersion = (ver) => {
        setEditingVersion(ver);
        versionForm.setData({
            nama: ver.nama,
            berlaku_mulai: ver.berlaku_mulai?.slice(0, 10) || '',
            berlaku_sampai: ver.berlaku_sampai?.slice(0, 10) || '',
        });
        versionForm.clearErrors();
        setShowVersionModal(true);
    };

    const submitVersion = (e) => {
        e.preventDefault();
        if (editingVersion) {
            versionForm.patch(route('jadwal.versi.update', editingVersion.id), {
                onSuccess: () => setShowVersionModal(false),
            });
        } else {
            versionForm.post(route('jadwal.versi.store'), {
                onSuccess: () => setShowVersionModal(false),
            });
        }
    };

    const handlePublish = (verId) => {
        if (confirm('Terbitkan versi jadwal ini? Versi aktif sebelumnya akan diarsipkan.')) {
            router.patch(route('jadwal.versi.publish', verId));
        }
    };

    const handleCopy = (e) => {
        e.preventDefault();
        copyForm.post(route('jadwal.versi.copy', selectedVersion.id), {
            onSuccess: () => setShowCopyModal(false),
        });
    };

    const handleGenerate = (e) => {
        e.preventDefault();
        generateForm.post(route('jadwal.generate-sesi'), {
            onSuccess: () => setShowGenerateModal(false),
        });
    };

    const handleBulkCopy = (e) => {
        e.preventDefault();
        if (!bulkCopyForm.data.source_kelas_id) {
            alert('Pilih kelas sumber terlebih dahulu.');
            return;
        }
        if (!bulkCopyForm.data.target_kelas_ids || bulkCopyForm.data.target_kelas_ids.length === 0) {
            alert('Pilih minimal satu kelas tujuan.');
            return;
        }
        bulkCopyForm.post(route('jadwal.slot.bulk-copy', selectedVersion.id), {
            onSuccess: () => {
                setShowBulkCopyModal(false);
                bulkCopyForm.reset();
            },
        });
    };

    const openBulkCopyModal = () => {
        bulkCopyForm.setData({
            source_kelas_id: selectedKelasFilter || kelasList[0]?.id || '',
            target_kelas_ids: [],
            izinkan_kelas_gabungan: false,
        });
        bulkCopyForm.clearErrors();
        setShowBulkCopyModal(true);
    };

    const openImportModal = () => {
        setImportKelasId(selectedKelasFilter || '');
        setImportSesi(selectedSesi || 'pagi');
        setImportFile(null);
        setImportReplace(true);
        setImportAllowCombined(false);
        setShowImportModal(true);
    };

    const handleImportJadwal = (e) => {
        e.preventDefault();
        if (!selectedVersion || !importFile) {
            return;
        }
        const formData = new FormData();
        formData.append('file', importFile);
        if (importKelasId) formData.append('kelas_id', importKelasId);
        if (importSesi) formData.append('sesi', importSesi);
        formData.append('replace_existing', importReplace ? '1' : '0');
        formData.append('izinkan_kelas_gabungan', importAllowCombined ? '1' : '0');

        setImportProcessing(true);
        router.post(route('jadwal.import', selectedVersion.id), formData, {
            forceFormData: true,
            onSuccess: (page) => {
                setImportProcessing(false);
                if (!page.props.flash?.error) {
                    setShowImportModal(false);
                    setImportFile(null);
                }
            },
            onError: () => {
                setImportProcessing(false);
            },
        });
    };

    const deleteSlot = (slotId) => {
        if (selectedVersion?.status === 'arsip') {
            alert('Versi jadwal arsip tidak dapat diubah.');
            return;
        }
        if (confirm('Hapus slot pelajaran ini?')) {
            router.delete(route('jadwal.slot.destroy', slotId));
        }
    };

    // Compute available durasi options for the modal
    const getAvailableDurasiOptions = useCallback((hari, jamId, kelasId, currentDurasi = 1, currentMapelId = null, currentGuruId = null, allowCombined = false) => {
        const fullJamList = (allJamList && allJamList.length > 0) ? allJamList : jamList;
        const jam = fullJamList.find(j => j.id === jamId);
        if (!jam) return [{ value: 1, label: '1 jam pelajaran', disabled: false }];
        
        const options = [];
        const dayJams = fullJamList.filter(j => 
            j.sesi === jam.sesi && 
            j.hari === hari && 
            j.jam_ke >= jam.jam_ke
        ).sort((a, b) => a.jam_ke - b.jam_ke);
        
        const maxPossibleDurasi = dayJams.length;
        
        for (let d = 1; d <= Math.min(4, maxPossibleDurasi); d++) {
            const wouldExceed = d > maxPossibleDurasi;
            
            let hasConflict = false;
            let teacherConflictNote = null;
            let conflictReason = '';
            
            if (!wouldExceed) {
                for (let i = 0; i < d; i++) {
                    const checkJam = dayJams[i];
                    if (checkJam) {
                        const existingSlot = slots.find(s => 
                            s.hari === hari &&
                            s.kelas_id === kelasId &&
                            !(editingCell?.isEdit && s.id === editingCell.slot?.id) &&
                            ((s.jamPelajaran?.jam_ke === checkJam.jam_ke) || (s.jam_pelajaran_id === checkJam.id))
                        );
                        if (existingSlot && !(editingCell?.isEdit && existingSlot.mapel_id === currentMapelId)) {
                            hasConflict = true;
                            conflictReason = `Jam ke-${checkJam.jam_ke} sudah terisi (${existingSlot.mapel?.nama || 'Mapel lain'})`;
                            break;
                        }
                        
                        if (currentGuruId) {
                            const teacherConflict = slots.find(s =>
                                s.hari === hari &&
                                s.guru_id === currentGuruId &&
                                s.kelas_id !== kelasId &&
                                !(editingCell?.isEdit && s.id === editingCell.slot?.id) &&
                                ((s.jamPelajaran?.jam_ke === checkJam.jam_ke) || (s.jam_pelajaran_id === checkJam.id))
                            );
                            if (teacherConflict) {
                                teacherConflictNote = `Kelas gabungan (${teacherConflict.kelas?.nama || 'kelas lain'} di Jam ke-${checkJam.jam_ke})`;
                                if (!allowCombined) {
                                    hasConflict = true;
                                    conflictReason = `Guru bentrok di Jam ke-${checkJam.jam_ke}`;
                                    break;
                                }
                            }
                        }
                    }
                }
            }
            
            options.push({
                value: d,
                label: `${d} jam pelajaran${d === 1 ? '' : ` (sampai Jam ke-${jam.jam_ke + d - 1})`}`,
                disabled: wouldExceed || hasConflict,
                conflictReason: hasConflict ? conflictReason : teacherConflictNote,
            });
        }
        
        return options;
    }, [jamList, allJamList, slots, editingCell]);

    const openSlotModal = (hari, jamId, kelasId, existingSlot = null) => {
        if (selectedVersion?.status === 'arsip') {
            alert('Versi jadwal arsip tidak dapat diubah.');
            return;
        }
        
        if (existingSlot) {
            setEditingCell({ hari, jam_pelajaran_id: existingSlot.jam_pelajaran_id, kelas_id: kelasId, slot: existingSlot, isEdit: true });
            slotForm.setData({
                hari,
                jam_pelajaran_id: existingSlot.jam_pelajaran_id,
                kelas_id: kelasId,
                mapel_id: existingSlot.mapel_id,
                guru_id: existingSlot.guru_id || '',
                durasi: existingSlot.durasi || 1,
                izinkan_kelas_gabungan: false,
            });
        } else {
            setEditingCell({ hari, jam_pelajaran_id: jamId, kelas_id: kelasId, isEdit: false });
            slotForm.setData({
                hari,
                jam_pelajaran_id: jamId,
                kelas_id: kelasId,
                mapel_id: mapelList[0]?.id || '',
                guru_id: '',
                durasi: 1,
                izinkan_kelas_gabungan: false,
            });
        }
        setShowSlotModal(true);
    };

    const saveSlot = (e) => {
        e.preventDefault();
        if (!editingCell) return;

        const data = {
            hari: editingCell.hari,
            jam_pelajaran_id: editingCell.jam_pelajaran_id,
            kelas_id: editingCell.kelas_id,
            mapel_id: slotForm.data.mapel_id,
            guru_id: slotForm.data.guru_id || null,
            durasi: Number(slotForm.data.durasi) || 1,
            izinkan_kelas_gabungan: Boolean(slotForm.data.izinkan_kelas_gabungan),
        };

        router.post(route('jadwal.slot.store', selectedVersion.id), data, {
            preserveScroll: true,
            onSuccess: () => {
                setShowSlotModal(false);
            },
        });
    };

    const handleSesiChange = (sesi) => {
        router.get(route('jadwal.index', { versi_id: selectedVersion?.id, sesi, hari: 1 }));
    };

    const handleHariChange = (hari) => {
        router.get(route('jadwal.index', { versi_id: selectedVersion?.id, sesi: selectedSesi, hari }));
    };

    const handleKelasChange = (kelasId) => {
        setSelectedKelasFilter(kelasId);
        router.get(route('jadwal.index', { versi_id: selectedVersion?.id, sesi: selectedSesi, hari: selectedHari, kelas_id: kelasId }));
    };

    // Determine if a slot is a primary slot (starting slot of a multi-period block or regular single-period slot)
    const isPrimarySlot = useCallback((slot) => {
        if (!slot) return false;
        if (slot.durasi > 1) return true;
        
        const fullJams = (allJamList && allJamList.length > 0) ? allJamList : jamList;
        const thisJam = slot.jam_pelajaran || slot.jamPelajaran || fullJams.find(j => j.id === slot.jam_pelajaran_id);
        if (!thisJam) return true;
        
        // Cek apakah slot durasi=1 ini sebenarnya merupakan placeholder lanjutan dari slot multi-jam sebelumnya
        const parentSlot = slots.find(s => {
            if (s.id === slot.id) return false;
            if (s.hari !== slot.hari || s.kelas_id !== slot.kelas_id) return false;
            if (!s.durasi || s.durasi <= 1) return false;
            const parentJam = s.jam_pelajaran || s.jamPelajaran || fullJams.find(j => j.id === s.jam_pelajaran_id);
            if (!parentJam || parentJam.sesi !== thisJam.sesi) return false;
            return thisJam.jam_ke > parentJam.jam_ke && thisJam.jam_ke < (parentJam.jam_ke + s.durasi);
        });
        
        return !parentSlot;
    }, [slots, jamList, allJamList]);

    // Index slots by [hari][jam_ke][kelas_id] for quick matrix lookup
    const slotMatrix = useMemo(() => {
        const map = {};
        const fullJams = (allJamList && allJamList.length > 0) ? allJamList : jamList;
        
        slots.forEach(s => {
            if (!isPrimarySlot(s)) return;
            const jam = s.jam_pelajaran || s.jamPelajaran || fullJams.find(j => j.id === s.jam_pelajaran_id);
            if (!jam) return;
            
            if (!map[s.hari]) map[s.hari] = {};
            if (!map[s.hari][jam.jam_ke]) map[s.hari][jam.jam_ke] = {};
            map[s.hari][jam.jam_ke][s.kelas_id] = s;
        });
        return map;
    }, [slots, jamList, allJamList, isPrimarySlot]);

    // Build a set of continuation cells (cells covered by multi-period slots)
    // Format key: `${hari}-${sesi}-${jam_ke}-${kelas_id}`
    const continuationCells = useMemo(() => {
        const set = new Set();
        const fullJams = (allJamList && allJamList.length > 0) ? allJamList : jamList;
        
        slots.forEach(s => {
            const durasi = s.durasi || 1;
            if (durasi > 1) {
                const startJam = s.jam_pelajaran || s.jamPelajaran || fullJams.find(j => j.id === s.jam_pelajaran_id);
                if (startJam) {
                    for (let i = 1; i < durasi; i++) {
                        const targetJamKe = startJam.jam_ke + i;
                        set.add(`${s.hari}-${startJam.sesi}-${targetJamKe}-${s.kelas_id}`);
                    }
                }
            }
        });
        return set;
    }, [slots, jamList, allJamList]);

    const otherVersions = useMemo(
        () => versions.filter((v) => v.id !== selectedVersion?.id),
        [versions, selectedVersion?.id],
    );

    const matrixJamRows = useMemo(() => {
        const fullJams = allJamList && allJamList.length > 0 ? allJamList : jamList;
        const byJamKe = new Map();
        fullJams.forEach((j) => {
            if (!byJamKe.has(j.jam_ke) || j.hari === Number(selectedHari)) {
                byJamKe.set(j.jam_ke, j);
            }
        });
        return Array.from(byJamKe.values()).sort((a, b) => a.jam_ke - b.jam_ke);
    }, [allJamList, jamList, selectedHari]);

    const buildJamsWithBreaks = useCallback((rawJams) => {
        return [...rawJams]
            .sort((a, b) => (a.jam_ke ?? 0) - (b.jam_ke ?? 0))
            .map((jam) => ({
                ...jam,
                isBreak: jam.jenis_kegiatan === 'istirahat',
            }));
    }, []);

    const currentKelas = kelasList.find(k => k.id == selectedKelasFilter);

    const activeDaysToRender = useMemo(() => {
        if (hariFilter === 'all') return [1, 2, 3, 4, 5];
        return [Number(hariFilter)];
    }, [hariFilter]);

    const sesiFilteredKelasList = useMemo(() => {
        if (sesiFilter === 'all') return kelasList;
        return kelasList.filter((k) => (k.sesi || 'pagi') === sesiFilter);
    }, [kelasList, sesiFilter]);

    const activeKelasToRender = useMemo(() => {
        if (selectedKelasFilter === 'all' || !selectedKelasFilter) return sesiFilteredKelasList;
        return sesiFilteredKelasList.filter((k) => String(k.id) === String(selectedKelasFilter));
    }, [sesiFilteredKelasList, selectedKelasFilter]);

    return (
        <AuthenticatedLayout
            header={
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                    <div>
                        <h2 className="text-xl font-bold text-[#111C2D] leading-tight">
                            Matriks Jadwal KBM & Versi
                        </h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                            Pilih tampilan, sesi, dan target jadwal; klik + pada sel kosong untuk isi mapel &amp; guru.
                        </p>
                        <div className="mt-2">
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E3F5EC] border border-[#006C4A]/25 px-3 py-1 text-[11px] font-bold text-[#006C4A]">
                                <span className="h-2 w-2 rounded-full bg-[#10B981]" />
                                Sesi Harian: Otomatis dari Jadwal Aktif
                            </span>
                        </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                        <SecondaryButton
                            type="button"
                            onClick={() => {
                                setJamManagerTab('list');
                                setShowJamManagerModal(true);
                            }}
                            className="h-10 min-w-[165px] justify-center text-xs whitespace-nowrap"
                        >
                            Kelola Slot Jam
                        </SecondaryButton>
                        {selectedVersion && selectedVersion.status !== 'arsip' && (
                            <SecondaryButton
                                onClick={openImportModal}
                                className="h-10 min-w-[165px] justify-center text-xs whitespace-nowrap"
                            >
                                Import Excel
                            </SecondaryButton>
                        )}
                        <PrimaryButton
                            onClick={openCreateVersion}
                            className="h-10 min-w-[165px] justify-center text-xs whitespace-nowrap"
                        >
                            + Buat Versi Baru
                        </PrimaryButton>
                    </div>
                </div>
            }
        >
            <Head title="Matriks Jadwal KBM" />

            <div className="space-y-6">
                {/* Flash Messages */}
                {(flash?.message || flash?.success) && (
                    <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium shadow-xs">
                        {flash.message || flash.success}
                    </div>
                )}
                {flash?.error && (
                    <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-medium shadow-xs">
                        {flash.error}
                    </div>
                )}
                {flash?.import_errors && flash.import_errors.length > 0 && (
                    <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs shadow-xs">
                        <p className="font-bold mb-1">Ringkasan Baris Dilewati Saat Import:</p>
                        <ul className="list-disc pl-5 space-y-0.5 max-h-36 overflow-y-auto">
                            {flash.import_errors.map((errItem, idx) => (
                                <li key={idx}>{errItem}</li>
                            ))}
                        </ul>
                    </div>
                )}

                {/* Versions Bar */}
                <div className="bg-white rounded-2xl border border-[#C5CEE3] p-4 sm:p-6 shadow-xs">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div>
                            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Daftar Versi Jadwal</span>
                            <div className="flex flex-wrap items-center gap-2 mt-2">
                                {versions.map((ver) => {
                                    const isSelected = selectedVersion?.id === ver.id;
                                    return (
                                        <button
                                            key={ver.id}
                                            onClick={() => router.get(route('jadwal.index', { versi_id: ver.id, sesi: selectedSesi, hari: selectedHari }))}
                                            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-2 border ${
                                                isSelected
                                                    ? 'bg-[#143823] text-white border-[#143823] shadow-sm'
                                                    : 'bg-[#E8EEFF] text-[#111C2D] border-[#C5CEE3] hover:bg-slate-200'
                                            }`}
                                        >
                                            <span>{ver.nama}</span>
                                            <span
                                                className={`px-1.5 py-0.5 rounded text-[10px] uppercase font-bold ${
                                                    ver.status === 'aktif'
                                                        ? 'bg-emerald-500 text-white'
                                                        : ver.status === 'draf'
                                                        ? 'bg-amber-400 text-amber-950'
                                                        : 'bg-slate-400 text-white'
                                                }`}
                                            >
                                                {ver.status}
                                            </span>
                                        </button>
                                    );
                                })}
                                {versions.length === 0 && (
                                    <p className="text-xs text-slate-500">Belum ada versi jadwal. Klik "Buat Versi Baru".</p>
                                )}
                            </div>
                        </div>

                        {selectedVersion && (
                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                                {selectedVersion.status === 'draf' && (
                                    <>
                                        <PrimaryButton
                                            onClick={() => handlePublish(selectedVersion.id)}
                                            className="h-9 px-3.5 bg-emerald-600 hover:bg-emerald-700 text-xs whitespace-nowrap inline-flex items-center justify-center"
                                        >
                                            Terbitkan Versi Ini
                                        </PrimaryButton>
                                        <SecondaryButton
                                            onClick={() => {
                                                copyForm.setData('source_versi_id', otherVersions[0]?.id || '');
                                                copyForm.clearErrors();
                                                setShowCopyModal(true);
                                            }}
                                            className="h-9 px-3.5 text-xs whitespace-nowrap inline-flex items-center justify-center"
                                        >
                                            Salin dari Versi Lain
                                        </SecondaryButton>
                                    </>
                                )}
                                <SecondaryButton
                                    onClick={() => openEditVersion(selectedVersion)}
                                    className="h-9 px-3.5 text-xs whitespace-nowrap inline-flex items-center justify-center"
                                >
                                    Edit Info
                                </SecondaryButton>
                                {selectedVersion.status !== 'aktif' && (
                                    <DangerButton
                                        onClick={() => {
                                            if (confirm('Hapus versi jadwal draf ini?')) {
                                                router.delete(route('jadwal.versi.destroy', selectedVersion.id));
                                            }
                                        }}
                                        className="h-9 px-3.5 text-xs whitespace-nowrap inline-flex items-center justify-center"
                                    >
                                        Hapus
                                    </DangerButton>
                                )}
                            </div>
                        )}
                    </div>

                    {selectedVersion && (
                        <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-4 text-xs text-slate-600">
                            <div>
                                <span className="text-slate-400">Periode Berlaku:</span>{' '}
                                <strong className="text-slate-800">
                                    {selectedVersion.berlaku_mulai ? new Date(selectedVersion.berlaku_mulai).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : '-'} s.d. {selectedVersion.berlaku_sampai ? new Date(selectedVersion.berlaku_sampai).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : '-'}
                                </strong>
                            </div>
                            <div>
                                <span className="text-slate-400">Total Jam Terisi:</span>{' '}
                                <strong className="text-slate-800">{slots.reduce((sum, s) => sum + (s.durasi || 1), 0)} JP</strong>
                            </div>
                            {selectedVersion.status === 'aktif' && (
                                <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-medium">
                                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                                    <span>Jadwal Aktif — Perubahan slot langsung tersimpan</span>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Main Content: Grid */}
                {selectedVersion ? (
                    <div className="bg-white rounded-2xl border border-[#C5CEE3] shadow-xs overflow-hidden">
                        {/* 3-Group Contextual Filter Bar */}
                        <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-4">
                            {/* Group 1: Tampilan */}
                            <div className="flex items-center gap-2">
                                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Tampilan</span>
                                <div className="inline-flex items-center p-1 bg-[#E8EEFF] rounded-xl border border-[#C5CEE3]/60">
                                    <button
                                        type="button"
                                        onClick={() => setMatrixMode('by_day')}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                                            matrixMode === 'by_day'
                                                ? 'bg-[#002114] text-white shadow-xs'
                                                : 'text-[#3F463F] hover:text-[#111C2D]'
                                        }`}
                                    >
                                        Per Hari
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setMatrixMode('by_class')}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                                            matrixMode === 'by_class'
                                                ? 'bg-[#002114] text-white shadow-xs'
                                                : 'text-[#3F463F] hover:text-[#111C2D]'
                                        }`}
                                    >
                                        Per Kelas
                                    </button>
                                </div>
                            </div>

                            {/* Group 2: Sesi */}
                            <div className="flex items-center gap-2">
                                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Sesi</span>
                                <div className="inline-flex items-center p-1 bg-[#E8EEFF] rounded-xl border border-[#C5CEE3]/60" role="radiogroup" aria-label="Pilih Sesi">
                                    {[
                                        { value: 'pagi', label: 'Sesi Pagi' },
                                        { value: 'siang', label: 'Sesi Siang' },
                                        { value: 'all', label: 'Semua Sesi' },
                                    ].map((opt) => (
                                        <button
                                            key={opt.value}
                                            type="button"
                                            onClick={() => {
                                                setSesiFilter(opt.value);
                                                setSelectedKelasFilter('all');
                                            }}
                                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                                                sesiFilter === opt.value
                                                    ? 'bg-[#002114] text-white shadow-xs'
                                                    : 'text-[#3F463F] hover:text-[#111C2D]'
                                            }`}
                                            role="radio"
                                            aria-checked={sesiFilter === opt.value}
                                        >
                                            {opt.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Group 3: Target (Contextual) */}
                            <div className="flex items-center gap-2">
                                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                    {matrixMode === 'by_day' ? 'Hari' : 'Kelas'}
                                </span>
                                {matrixMode === 'by_day' ? (
                                    <select
                                        value={hariFilter}
                                        onChange={(e) => setHariFilter(e.target.value)}
                                        className="w-40 rounded-xl border-[#C5CEE3] bg-[#E8EEFF] text-xs font-semibold text-[#111C2D] px-3 py-1.5 focus:border-[#006C4A] focus:ring-[#006C4A]"
                                    >
                                        <option value="all">Semua Hari</option>
                                        {[1, 2, 3, 4, 5].map((h) => (
                                            <option key={h} value={String(h)}>{HARI_NAMES[h]}</option>
                                        ))}
                                    </select>
                                ) : (
                                    <select
                                        value={selectedKelasFilter}
                                        onChange={(e) => setSelectedKelasFilter(e.target.value)}
                                        className="w-44 rounded-xl border-[#C5CEE3] bg-[#E8EEFF] text-xs font-semibold text-[#111C2D] px-3 py-1.5 focus:border-[#006C4A] focus:ring-[#006C4A]"
                                    >
                                        <option value="all">Semua Kelas</option>
                                        {sesiFilteredKelasList.map((k) => (
                                            <option key={k.id} value={String(k.id)}>
                                                Kelas {k.nama}{sesiFilter === 'all' ? ` (${(k.sesi || 'pagi') === 'siang' ? 'Siang' : 'Pagi'})` : ''}
                                            </option>
                                        ))}
                                    </select>
                                )}
                            </div>
                        </div>

                        <div className="p-4 sm:p-5 space-y-6">
                            {(() => {
                                const fullJams = (allJamList && allJamList.length > 0) ? allJamList : jamList;
                                const activeSesis = sesiFilter === 'all' ? ['pagi', 'siang'] : [sesiFilter];

                                const findSlotForJam = (hari, jam, kelasId) => {
                                    return slots.find((s) => {
                                        if (!isPrimarySlot(s)) return false;
                                        if (Number(s.hari) !== Number(hari) || Number(s.kelas_id) !== Number(kelasId)) return false;
                                        const sJam = s.jam_pelajaran || s.jamPelajaran || fullJams.find((j) => j.id === s.jam_pelajaran_id);
                                        if (!sJam) return false;
                                        return sJam.id === jam.id || (sJam.sesi === jam.sesi && sJam.jam_ke === jam.jam_ke);
                                    });
                                };

                                if (matrixMode === 'by_day') {
                                    return activeDaysToRender.map((hari) => {
                                        const dayJamsWithBreaks = activeSesis.flatMap((sKey) => {
                                            const rawForDaySesi = fullJams.filter((j) => Number(j.hari) === Number(hari) && j.sesi === sKey);
                                            return buildJamsWithBreaks(rawForDaySesi, sKey);
                                        });

                                        return (
                                            <div key={hari} className="rounded-2xl border border-[#C5CEE3]/80 overflow-hidden">
                                                <div className="px-4 py-2.5 bg-[#F5F8FF] border-b border-[#C5CEE3]/70 flex items-center justify-between">
                                                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#143823]">
                                                        Hari {HARI_NAMES[hari]}
                                                    </h3>
                                                    <span className="text-[11px] text-slate-500">
                                                        {dayJamsWithBreaks.filter((j) => !j.isBreak).length} slot jam
                                                    </span>
                                                </div>
                                                {dayJamsWithBreaks.length === 0 ? (
                                                    <div className="p-6 text-center text-xs text-slate-400">
                                                        Belum ada slot jam pelajaran untuk hari {HARI_NAMES[hari]} pada filter sesi ini. Klik &ldquo;Kelola Slot Jam&rdquo; untuk menambah atau generate.
                                                    </div>
                                                ) : (
                                                    <div className="overflow-x-auto">
                                                        <table className="w-full text-left border-collapse">
                                                            <thead>
                                                                <tr className="bg-[#E8EEFF] text-[#111C2D] text-xs font-bold border-b border-[#C5CEE3]">
                                                                    <th className="p-3 w-36 min-w-[140px] sticky left-0 z-20 bg-[#E8EEFF] border-r-2 border-emerald-500/25">
                                                                        Kelas / Rombel
                                                                    </th>
                                                                    {dayJamsWithBreaks.map((jam) => (
                                                                        <th
                                                                            key={jam.id || `${jam.sesi}-${jam.jam_ke}`}
                                                                            className={`p-2.5 text-center border-l border-[#C5CEE3]/60 ${
                                                                                jam.isBreak
                                                                                    ? 'min-w-[110px] bg-amber-50 text-amber-900'
                                                                                    : 'min-w-[155px]'
                                                                            }`}
                                                                        >
                                                                            {jam.isBreak ? (
                                                                                <>
                                                                                    <div className="font-bold text-amber-900">☕ Istirahat</div>
                                                                                    <div className="text-[10px] font-mono font-normal text-amber-800">
                                                                                        {jam.mulai?.slice(0, 5)} – {jam.selesai?.slice(0, 5)}
                                                                                    </div>
                                                                                </>
                                                                            ) : (
                                                                                <>
                                                                                    <div className="font-bold text-[#143823] flex items-center justify-center gap-1">
                                                                                        <span>Jam ke-{jam.jam_ke}</span>
                                                                                        {sesiFilter === 'all' && (
                                                                                            <span className="px-1.5 py-0.5 rounded bg-white/80 text-[9px] font-bold uppercase text-[#006C4A]">
                                                                                                {jam.sesi}
                                                                                            </span>
                                                                                        )}
                                                                                    </div>
                                                                                    <div className="text-[10px] font-mono font-normal text-[#3F463F]">
                                                                                        {jam.mulai?.slice(0, 5)} – {jam.selesai?.slice(0, 5)}
                                                                                    </div>
                                                                                </>
                                                                            )}
                                                                        </th>
                                                                    ))}
                                                                </tr>
                                                            </thead>
                                                            <tbody className="text-xs">
                                                                {sesiFilteredKelasList.length === 0 ? (
                                                                    <tr>
                                                                        <td colSpan={dayJamsWithBreaks.length + 1} className="p-8 text-center text-slate-400">
                                                                            {kelasList.length === 0
                                                                                ? 'Belum ada data kelas.'
                                                                                : `Belum ada kelas yang terdaftar pada ${sesiFilter === 'siang' ? 'Sesi Siang' : 'Sesi Pagi'}. Atur sesi kelas di menu Kelas & Rombel.`}
                                                                        </td>
                                                                    </tr>
                                                                ) : (
                                                                     sesiFilteredKelasList.map((kelas) => {
                                                                        let skipRemaining = 0;

                                                                        return (
                                                                        <tr key={kelas.id} className="border-b border-[#C5CEE3]/60 hover:bg-slate-50/60">
                                                                            <td className="p-3 font-bold text-[#111C2D] bg-[#F5F8FF] sticky left-0 z-20 border-r-2 border-emerald-500/25 whitespace-nowrap">
                                                                                Kelas {kelas.nama}
                                                                            </td>
                                                                            {dayJamsWithBreaks.map((jam, jamIdx) => {
                                                                                if (skipRemaining > 0) {
                                                                                    skipRemaining -= 1;
                                                                                    return null;
                                                                                }

                                                                                if (jam.isBreak) {
                                                                                    return (
                                                                                        <td
                                                                                            key={jam.id}
                                                                                            className="p-1.5 border border-amber-200/70 bg-amber-50/75 text-center align-middle select-none"
                                                                                        >
                                                                                            <div className="min-h-[64px] rounded-xl border border-amber-200/80 bg-amber-50/90 flex flex-col items-center justify-center text-[10.5px] font-semibold text-amber-800 px-1.5">
                                                                                                <span>☕ Istirahat</span>
                                                                                            </div>
                                                                                        </td>
                                                                                    );
                                                                                }

                                                                                const slot = findSlotForJam(hari, jam, kelas.id);
                                                                                const specialType = slot ? isSpecialSlot(slot) : null;
                                                                                const jamId = jam.id;
                                                                                const durasi = slot ? (slot.durasi || 1) : 1;

                                                                                let colSpan = 1;
                                                                                let endTime = jam.selesai?.slice(0, 5);
                                                                                if (slot && durasi > 1) {
                                                                                    for (let k = 1; k < durasi; k++) {
                                                                                        const nextJam = dayJamsWithBreaks[jamIdx + k];
                                                                                        if (!nextJam || nextJam.isBreak || nextJam.sesi !== jam.sesi || nextJam.jam_ke !== jam.jam_ke + k) {
                                                                                            break;
                                                                                        }
                                                                                        colSpan += 1;
                                                                                        endTime = nextJam.selesai?.slice(0, 5) || endTime;
                                                                                    }
                                                                                    skipRemaining = colSpan - 1;
                                                                                }

                                                                                return (
                                                                                    <td
                                                                                        key={jam.id || `${jam.sesi}-${jam.jam_ke}`}
                                                                                        colSpan={colSpan}
                                                                                        className="p-1.5 border border-[#C5CEE3]/60 align-top"
                                                                                    >
                                                                                        {slot ? (
                                                                                            <div
                                                                                                onClick={() => openSlotModal(hari, jamId, kelas.id, slot)}
                                                                                                className={`min-h-[64px] rounded-xl p-2 border cursor-pointer transition hover:shadow-xs flex flex-col justify-between ${
                                                                                                    specialType
                                                                                                        ? 'bg-amber-50 border-amber-200'
                                                                                                        : 'bg-[#E8EEFF] border-[#C5CEE3] hover:border-[#006C4A]'
                                                                                                }`}
                                                                                            >
                                                                                                <div className="flex items-start justify-between gap-1">
                                                                                                    <div className="flex items-center gap-1.5 min-w-0">
                                                                                                        <span className="font-bold text-[#143823] leading-tight line-clamp-1">
                                                                                                            {slot.mapel?.nama || 'Mapel'}
                                                                                                        </span>
                                                                                                        {durasi > 1 && (
                                                                                                            <span className="px-1.5 py-0.5 rounded-full bg-[#143823] text-[9.5px] font-bold text-[#82F5C1] shrink-0">
                                                                                                                {durasi} JP
                                                                                                            </span>
                                                                                                        )}
                                                                                                    </div>
                                                                                                    {selectedVersion.status !== 'arsip' && (
                                                                                                        <button
                                                                                                            type="button"
                                                                                                            onClick={(e) => {
                                                                                                                e.stopPropagation();
                                                                                                                deleteSlot(slot.id);
                                                                                                            }}
                                                                                                            className="text-rose-500 hover:text-rose-700 text-[10px] font-bold shrink-0"
                                                                                                            title="Hapus slot"
                                                                                                        >
                                                                                                            ✕
                                                                                                        </button>
                                                                                                    )}
                                                                                                </div>
                                                                                                <div className="mt-1 flex items-center justify-between gap-2 text-[10.5px] text-[#3F463F]">
                                                                                                    <span className="truncate">
                                                                                                        {slot.guru?.nama || 'Belum ada guru'}
                                                                                                    </span>
                                                                                                    {durasi > 1 && (
                                                                                                        <span className="text-[9.5px] font-mono text-slate-500 shrink-0">
                                                                                                            {jam.mulai?.slice(0, 5)}–{endTime}
                                                                                                        </span>
                                                                                                    )}
                                                                                                </div>
                                                                                            </div>
                                                                                        ) : (
                                                                                            <button
                                                                                                type="button"
                                                                                                onClick={() => openSlotModal(hari, jamId, kelas.id, null)}
                                                                                                disabled={selectedVersion.status === 'arsip'}
                                                                                                className="w-full min-h-[64px] rounded-xl border border-dashed border-[#C5CEE3]/70 hover:border-[#006C4A] hover:bg-[#E8EEFF]/40 text-slate-400 hover:text-[#006C4A] flex items-center justify-center text-xs transition disabled:opacity-40"
                                                                                            >
                                                                                                + Isi
                                                                                            </button>
                                                                                        )}
                                                                                    </td>
                                                                                );
                                                                            })}
                                                                        </tr>
                                                                        );
                                                                    })
                                                                )}
                                                            </tbody>
                                                        </table>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    });
                                }

                                // matrixMode === 'by_class'
                                if (activeKelasToRender.length === 0) {
                                    return (
                                        <div className="p-8 text-center text-xs text-slate-400 rounded-2xl border border-[#C5CEE3]/80">
                                            {kelasList.length === 0
                                                ? 'Belum ada data kelas.'
                                                : `Belum ada kelas yang terdaftar pada ${sesiFilter === 'siang' ? 'Sesi Siang' : 'Sesi Pagi'}. Atur sesi kelas di menu Kelas & Rombel.`}
                                        </div>
                                    );
                                }

                                return activeKelasToRender.map((kelas) => {
                                    const kelasSesi = kelas.sesi || 'pagi';
                                    const targetSesis = sesiFilter === 'all' ? [kelasSesi] : [sesiFilter];
                                    const classRowsWithBreaks = targetSesis.flatMap((sKey) => {
                                        const byJamKe = new Map();
                                        fullJams
                                            .filter((j) => j.sesi === sKey)
                                            .forEach((j) => {
                                                if (!byJamKe.has(j.jam_ke)) {
                                                    byJamKe.set(j.jam_ke, j);
                                                }
                                            });
                                        const uniqueJams = Array.from(byJamKe.values()).sort((a, b) => a.jam_ke - b.jam_ke);
                                        return buildJamsWithBreaks(uniqueJams, sKey);
                                    });

                                    return (
                                    <div key={kelas.id} className="rounded-2xl border border-[#C5CEE3]/80 overflow-hidden">
                                        <div className="px-4 py-2.5 bg-[#F5F8FF] border-b border-[#C5CEE3]/70 flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#143823]">
                                                    Kelas {kelas.nama}
                                                </h3>
                                                <span
                                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                                        kelasSesi === 'siang'
                                                            ? 'bg-amber-100 text-amber-800'
                                                            : 'bg-[#E3F5EC] text-[#006C4A]'
                                                    }`}
                                                >
                                                    {kelasSesi === 'siang' ? 'Sesi Siang' : 'Sesi Pagi'}
                                                </span>
                                            </div>
                                            <span className="text-[11px] text-slate-500">
                                                Senin – Jumat
                                            </span>
                                        </div>
                                        {classRowsWithBreaks.length === 0 ? (
                                            <div className="p-6 text-center text-xs text-slate-400">
                                                Belum ada slot jam pelajaran pada filter sesi ini. Klik &ldquo;Kelola Slot Jam&rdquo; untuk menambah atau generate.
                                            </div>
                                        ) : (
                                            <div className="overflow-x-auto">
                                                <table className="w-full h-px text-left border-collapse">
                                                    <thead>
                                                        <tr className="bg-[#E8EEFF] text-[#111C2D] text-xs font-bold border-b border-[#C5CEE3]">
                                                            <th className="py-3 px-2 text-center w-[72px] min-w-[72px] sticky left-0 z-20 bg-[#E8EEFF] border-r border-[#C5CEE3]/70 whitespace-nowrap">Jam Ke</th>
                                                            <th className="py-3 px-2.5 w-[108px] min-w-[108px] sticky left-[72px] z-20 bg-[#E8EEFF] border-r-2 border-emerald-500/25 whitespace-nowrap">Waktu</th>
                                                            {[1, 2, 3, 4, 5].map((hari) => (
                                                                <th key={hari} className="p-3.5 text-center min-w-[160px] border-l border-[#C5CEE3]/60">
                                                                    {HARI_NAMES[hari]}
                                                                </th>
                                                            ))}
                                                        </tr>
                                                    </thead>
                                                    <tbody className="text-xs">
                                                        {classRowsWithBreaks.map((jam) => {
                                                            return (
                                                                <tr key={`${jam.sesi}-${jam.jam_ke}`} className="border-b border-[#C5CEE3]/60 hover:bg-slate-50/80">
                                                                    <td className="py-2.5 px-2 text-center font-bold text-slate-700 bg-[#F5F8FF] sticky left-0 z-20 w-[72px] min-w-[72px] border-r border-[#C5CEE3]/70 whitespace-nowrap">
                                                                        <div>Jam ke-{jam.jam_ke}</div>
                                                                        {sesiFilter === 'all' && (
                                                                            <span className="text-[9px] font-bold uppercase text-[#006C4A]">
                                                                                {jam.sesi}
                                                                            </span>
                                                                        )}
                                                                    </td>
                                                                    <td className="py-2.5 px-2.5 text-slate-600 font-mono text-[11px] bg-[#F5F8FF] sticky left-[72px] z-20 w-[108px] min-w-[108px] border-r-2 border-emerald-500/25 whitespace-nowrap">
                                                                        {jam.mulai?.slice(0, 5)} - {jam.selesai?.slice(0, 5)}
                                                                    </td>
                                                                    {[1, 2, 3, 4, 5].map((hari) => {
                                                                        const currentJam = fullJams.find(
                                                                            (j) => Number(j.hari) === Number(hari) && j.sesi === jam.sesi && j.jam_ke === jam.jam_ke,
                                                                        );

                                                                        if (currentJam && currentJam.jenis_kegiatan === 'istirahat') {
                                                                            return (
                                                                                <td
                                                                                    key={hari}
                                                                                    className="p-1.5 border border-amber-200/70 bg-amber-50/80 text-center align-middle select-none"
                                                                                >
                                                                                    <div className="min-h-[74px] rounded-xl border border-amber-200 bg-amber-50 flex flex-col items-center justify-center gap-0.5 px-2 text-amber-900">
                                                                                        <span className="text-xs font-bold">☕ Istirahat</span>
                                                                                        <span className="text-[10px] font-mono text-amber-800">
                                                                                            {currentJam.mulai?.slice(0, 5)} – {currentJam.selesai?.slice(0, 5)}
                                                                                        </span>
                                                                                    </div>
                                                                                </td>
                                                                            );
                                                                        }

                                                                        const slot = currentJam ? findSlotForJam(hari, currentJam, kelas.id) : null;
                                                                        const isContinuation = continuationCells.has(`${hari}-${jam.sesi}-${jam.jam_ke}-${kelas.id}`);
                                                                        const specialType = slot ? isSpecialSlot(slot) : null;
                                                                        const isPrimary = slot ? isPrimarySlot(slot) : false;

                                                                        if (isContinuation) {
                                                                            return null;
                                                                        }

                                                                        if (!currentJam && !slot) {
                                                                            return (
                                                                                <td key={hari} className="p-1.5 border border-[#C5CEE3]/60 align-middle text-center bg-slate-50/40">
                                                                                    <div className="min-h-[74px] flex items-center justify-center rounded-xl border border-dashed border-[#C5CEE3]/60 px-2 text-[11px] text-slate-400">
                                                                                        Tidak ada
                                                                                    </div>
                                                                                </td>
                                                                            );
                                                                        }

                                                                        const resolvedJam = currentJam || jam;
                                                                        const onCellClick = () => openSlotModal(hari, resolvedJam.id, kelas.id, slot);
                                                                        const onCellDelete = () => (slot ? deleteSlot(slot.id) : undefined);
                                                                        const rowspan = slot && slot.durasi && slot.durasi > 1 && isPrimary ? slot.durasi : 1;

                                                                        return (
                                                                            <td
                                                                                key={hari}
                                                                                className={`p-1.5 border border-[#C5CEE3]/60 align-top h-full transition ${
                                                                                    slot ? 'hover:bg-emerald-50/50' : 'hover:bg-emerald-50/30'
                                                                                }`}
                                                                                rowSpan={rowspan}
                                                                            >
                                                                                {slot ? (
                                                                                    <SlotCard
                                                                                        slot={slot}
                                                                                        jam={resolvedJam}
                                                                                        hari={hari}
                                                                                        onClick={onCellClick}
                                                                                        onDelete={onCellDelete}
                                                                                        mapelList={mapelList}
                                                                                        isSpecial={!!specialType}
                                                                                        specialType={specialType}
                                                                                        isPrimary={isPrimary}
                                                                                        isContinuation={false}
                                                                                        jamList={fullJams}
                                                                                        rowspan={rowspan}
                                                                                    />
                                                                                ) : (
                                                                                    <button
                                                                                        type="button"
                                                                                        onClick={onCellClick}
                                                                                        disabled={selectedVersion.status === 'arsip'}
                                                                                        className="border-2 border-dashed border-[#C5CEE3] p-2.5 rounded-2xl w-full h-full min-h-[74px] text-left flex flex-col items-center justify-center gap-1.5 text-[#3F463F] hover:border-[#006C4A] hover:bg-[#82F5C1]/15 hover:text-[#002114] transition cursor-pointer disabled:opacity-40"
                                                                                        title="+ Tambah Jadwal"
                                                                                    >
                                                                                        <svg className="w-5 h-5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                                                                        </svg>
                                                                                        <span className="text-[11px] font-medium">+ Tambah</span>
                                                                                    </button>
                                                                                )}
                                                                            </td>
                                                                        );
                                                                    })}
                                                                </tr>
                                                            );
                                                        })}
                                                    </tbody>
                                                </table>
                                            </div>
                                        )}
                                    </div>
                                    );
                                });
                            })()}
                        </div>
                    </div>
                ) : (
                    <div className="p-12 text-center bg-white rounded-2xl border border-[#C5CEE3]">
                        <p className="text-sm font-semibold text-slate-700">Belum ada versi jadwal yang dipilih.</p>
                        <p className="text-xs text-slate-400 mt-1">Pilih versi di atas atau buat versi baru.</p>
                    </div>
                )}
            </div>

            {/* Modal Versi (Create / Edit) */}
            <Modal show={showVersionModal} onClose={() => setShowVersionModal(false)}>
                <form onSubmit={submitVersion} className="p-6 space-y-4">
                    <h2 className="text-lg font-bold text-[#111C2D]">
                        {editingVersion ? 'Edit Versi Jadwal' : 'Buat Versi Jadwal Baru'}
                    </h2>

                    <div>
                        <InputLabel htmlFor="nama" value="Nama Versi Jadwal" />
                        <TextInput
                            id="nama"
                            value={versionForm.data.nama}
                            onChange={(e) => versionForm.setData('nama', e.target.value)}
                            placeholder="Contoh: Jadwal Semester Genap 2026/2027"
                            className="mt-1 block w-full text-xs"
                            required
                        />
                        <InputError message={versionForm.errors.nama} className="mt-1" />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <InputLabel htmlFor="berlaku_mulai" value="Berlaku Mulai" />
                            <TextInput
                                id="berlaku_mulai"
                                type="date"
                                value={versionForm.data.berlaku_mulai}
                                onChange={(e) => versionForm.setData('berlaku_mulai', e.target.value)}
                                className="mt-1 block w-full text-xs"
                                required
                            />
                            <InputError message={versionForm.errors.berlaku_mulai} className="mt-1" />
                        </div>
                        <div>
                            <InputLabel htmlFor="berlaku_sampai" value="Berlaku Sampai" />
                            <TextInput
                                id="berlaku_sampai"
                                type="date"
                                value={versionForm.data.berlaku_sampai}
                                onChange={(e) => versionForm.setData('berlaku_sampai', e.target.value)}
                                className="mt-1 block w-full text-xs"
                                required
                            />
                            <InputError message={versionForm.errors.berlaku_sampai} className="mt-1" />
                        </div>
                    </div>

                    {!editingVersion && versions.length > 0 && (
                        <div>
                            <InputLabel htmlFor="source_versi_id" value="Salin Slot dari Versi Sebelumnya (Opsional)" />
                            <select
                                id="source_versi_id"
                                value={versionForm.data.source_versi_id}
                                onChange={(e) => versionForm.setData('source_versi_id', e.target.value)}
                                className="mt-1 block w-full rounded-xl border-[#C5CEE3] text-xs py-2.5"
                            >
                                <option value="">-- Mulai Kosong (Tanpa Salin) --</option>
                                {versions.map((v) => (
                                    <option key={v.id} value={v.id}>
                                        {v.nama} ({v.status.toUpperCase()} • {v.jadwal_slot_count ?? 0} slot)
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}

                    <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                        <SecondaryButton type="button" onClick={() => setShowVersionModal(false)}>
                            Batal
                        </SecondaryButton>
                        <PrimaryButton disabled={versionForm.processing}>
                            Simpan
                        </PrimaryButton>
                    </div>
                </form>
            </Modal>

            {/* Modal Isi/Edit Slot */}
            <Modal show={showSlotModal} onClose={() => setShowSlotModal(false)}>
                <form onSubmit={saveSlot} className="p-6 space-y-4">
                    <h2 className="text-lg font-bold text-[#111C2D]">
                        {editingCell?.isEdit ? 'Edit Slot Jadwal' : 'Isi Slot Jadwal'}
                    </h2>
                    <p className="text-xs text-slate-500">
                        {HARI_NAMES[editingCell?.hari]} • Jam ke-{(allJamList.length > 0 ? allJamList : jamList).find(j => j.id === editingCell?.jam_pelajaran_id)?.jam_ke || '-'} •
                        Kelas: <strong className="text-slate-800">{kelasList.find(k => k.id == editingCell?.kelas_id)?.nama || currentKelas?.nama}</strong>
                        {editingCell?.isEdit && <span> • Mapel: <strong className="text-slate-800">{editingCell.slot?.mapel?.nama}</strong></span>}
                    </p>

                    {(() => {
                        if (!editingCell || !slotForm.data.guru_id || slotForm.data.izinkan_kelas_gabungan) return null;
                        const selectedGuruId = Number(slotForm.data.guru_id);
                        const conflict = slots.find((s) =>
                            s.hari === editingCell.hari &&
                            s.jam_pelajaran_id === editingCell.jam_pelajaran_id &&
                            Number(s.guru_id) === selectedGuruId &&
                            Number(s.kelas_id) !== Number(editingCell.kelas_id) &&
                            !(editingCell.isEdit && s.id === editingCell.slot?.id)
                        );
                        if (!conflict) return null;
                        return (
                            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                                ⚠️ Bentrok Guru: Guru ini sudah dijadwalkan mengajar di{' '}
                                <strong>Kelas {conflict.kelas?.nama || 'lain'}</strong> pada hari dan jam yang sama.
                            </div>
                        );
                    })()}

                    <div>
                        <InputLabel htmlFor="mapel_id" value="Mata Pelajaran" />
                        <select
                            id="mapel_id"
                            value={slotForm.data.mapel_id}
                            onChange={(e) => slotForm.setData('mapel_id', e.target.value)}
                            className="mt-1 block w-full rounded-xl border-[#C5CEE3] text-xs py-2.5"
                            required
                        >
                            <option value="">-- Pilih Mata Pelajaran --</option>
                            {mapelList.map(m => (
                                <option key={m.id} value={m.id}>{m.nama} ({m.kode})</option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <InputLabel htmlFor="guru_id" value="Guru Pengampu" />
                        <select
                            id="guru_id"
                            value={slotForm.data.guru_id}
                            onChange={(e) => slotForm.setData('guru_id', e.target.value)}
                            className="mt-1 block w-full rounded-xl border-[#C5CEE3] text-xs py-2.5"
                        >
                            <option value="">-- Kosongkan (Belum assign guru) --</option>
                            {guruList.map(g => (
                                <option key={g.id} value={g.id}>{g.nama} ({g.username})</option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <InputLabel htmlFor="durasi" value="Durasi (Jam Pelajaran)" />
                        <select
                            id="durasi"
                            value={slotForm.data.durasi}
                            onChange={(e) => slotForm.setData('durasi', Number(e.target.value))}
                            className="mt-1 block w-full rounded-xl border-[#C5CEE3] text-xs py-2.5"
                        >
                            {(() => {
                                if (!editingCell) return [1, 2, 3, 4].map(d => <option key={d} value={d}>{d} jam pelajaran</option>);
                                const options = getAvailableDurasiOptions(
                                    editingCell.hari,
                                    editingCell.jam_pelajaran_id,
                                    editingCell.kelas_id,
                                    slotForm.data.durasi,
                                    slotForm.data.mapel_id,
                                    slotForm.data.guru_id,
                                    slotForm.data.izinkan_kelas_gabungan
                                );
                                return options.map(opt => (
                                    <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                                        {opt.label}{opt.conflictReason ? ` - ${opt.conflictReason}` : ''}
                                    </option>
                                ));
                            })()}
                        </select>
                        <p className="text-[10px] text-slate-500 mt-1">Jika {'>'}1, slot berikutnya akan terisi otomatis mapel &amp; guru yang sama.</p>
                    </div>

                    <label className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={slotForm.data.izinkan_kelas_gabungan}
                            onChange={(e) => slotForm.setData('izinkan_kelas_gabungan', e.target.checked)}
                            className="mt-0.5 rounded border-amber-300 text-[#006C4A] focus:ring-[#006C4A]"
                        />
                        <span>
                            <strong>Izinkan kelas gabungan</strong> (centang jika 1 guru mengajar 2 kelas bersamaan pada jam yang sama, misal di masjid / ruang gabungan).
                        </span>
                    </label>

                    <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                        <SecondaryButton type="button" onClick={() => setShowSlotModal(false)}>
                            Batal
                        </SecondaryButton>
                        <PrimaryButton>
                            {editingCell?.isEdit ? 'Update' : 'Simpan'}
                        </PrimaryButton>
                    </div>
                </form>
            </Modal>

            {/* Modal Generate Sesi Harian */}
            <Modal show={showGenerateModal} onClose={() => setShowGenerateModal(false)}>
                <form onSubmit={handleGenerate} className="p-6 space-y-4">
                    <h2 className="text-lg font-bold text-[#111C2D]">
                        Generate Sesi Harian dari Jadwal Aktif
                    </h2>
                    <p className="text-xs text-slate-500">
                        Sistem akan membuat record sesi absensi kelas secara otomatis berdasarkan slot jadwal aktif untuk rentang tanggal berikut. Hari Minggu dan hari libur akan dilewati secara otomatis.
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <InputLabel htmlFor="tanggal_mulai" value="Tanggal Mulai" />
                            <TextInput
                                id="tanggal_mulai"
                                type="date"
                                value={generateForm.data.tanggal_mulai}
                                onChange={(e) => generateForm.setData('tanggal_mulai', e.target.value)}
                                className="mt-1 block w-full text-xs"
                                required
                            />
                            <InputError message={generateForm.errors.tanggal_mulai} className="mt-1" />
                        </div>
                        <div>
                            <InputLabel htmlFor="tanggal_selesai" value="Tanggal Selesai" />
                            <TextInput
                                id="tanggal_selesai"
                                type="date"
                                value={generateForm.data.tanggal_selesai}
                                onChange={(e) => generateForm.setData('tanggal_selesai', e.target.value)}
                                className="mt-1 block w-full text-xs"
                                required
                            />
                            <InputError message={generateForm.errors.tanggal_selesai} className="mt-1" />
                        </div>
                    </div>

                    <div>
                        <InputLabel htmlFor="sesi" value="Sesi" />
                        <select
                            id="sesi"
                            value={generateForm.data.sesi}
                            onChange={(e) => generateForm.setData('sesi', e.target.value)}
                            className="mt-1 block w-full rounded-xl border-[#C5CEE3] text-xs py-2.5"
                            required
                        >
                            <option value="pagi">Sesi Pagi</option>
                            <option value="siang">Sesi Siang</option>
                        </select>
                    </div>

                    <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                        <SecondaryButton type="button" onClick={() => setShowGenerateModal(false)}>
                            Batal
                        </SecondaryButton>
                        <PrimaryButton disabled={generateForm.processing} className="bg-emerald-700 hover:bg-emerald-800">
                            Mulai Generate Sesi
                        </PrimaryButton>
                    </div>
                </form>
            </Modal>

            {/* Modal Copy Version */}
            <Modal show={showCopyModal} onClose={() => setShowCopyModal(false)}>
                <form onSubmit={handleCopy} className="p-6 space-y-4">
                    <h2 className="text-lg font-bold text-[#111C2D]">
                        Salin Slot dari Versi Lain
                    </h2>
                    <p className="text-xs text-slate-500">
                        Semua slot pada versi draf ini akan digantikan dengan salinan slot dari versi sumber yang dipilih.
                    </p>

                    <div>
                        <InputLabel htmlFor="source_versi_id" value="Pilih Versi Sumber" />
                        <select
                            id="source_versi_id"
                            value={copyForm.data.source_versi_id}
                            onChange={(e) => copyForm.setData('source_versi_id', e.target.value)}
                            className="mt-1 block w-full rounded-xl border-[#C5CEE3] text-xs py-2.5"
                            required
                            disabled={otherVersions.length === 0}
                        >
                            <option value="">
                                {otherVersions.length === 0 ? '-- Belum ada versi lain untuk disalin --' : '-- Pilih Versi --'}
                            </option>
                            {otherVersions.map(v => (
                                <option key={v.id} value={v.id}>{v.nama} ({v.status})</option>
                            ))}
                        </select>
                        {otherVersions.length === 0 && (
                            <p className="text-[11px] text-amber-700 mt-1">Buat minimal 2 versi jadwal agar dapat menyalin slot dari versi lain.</p>
                        )}
                        <InputError message={copyForm.errors.source_versi_id} className="mt-1" />
                    </div>

                    <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                        <SecondaryButton type="button" onClick={() => setShowCopyModal(false)}>
                            Batal
                        </SecondaryButton>
                        <PrimaryButton disabled={copyForm.processing || otherVersions.length === 0}>
                            Salin Slot Sekarang
                        </PrimaryButton>
                    </div>
                </form>
            </Modal>

            {/* Modal Bulk Copy to Classes */}
            <Modal show={showBulkCopyModal} onClose={() => { setShowBulkCopyModal(false); bulkCopyForm.reset(); }}>
                <form onSubmit={handleBulkCopy} className="p-6 space-y-4">
                    <h2 className="text-lg font-bold text-[#111C2D]">
                        Salin Jadwal ke Kelas Lain
                    </h2>
                    <p className="text-xs text-slate-500">
                        Salin seluruh slot jadwal dari satu kelas sumber ke beberapa kelas tujuan sekaligus.
                        Slot yang sudah ada di kelas tujuan tidak akan ditimpa (dilewati).
                    </p>

                    <div>
                        <InputLabel htmlFor="source_kelas_id" value="Kelas Sumber" />
                        <select
                            id="source_kelas_id"
                            value={bulkCopyForm.data.source_kelas_id}
                            onChange={(e) => bulkCopyForm.setData('source_kelas_id', e.target.value)}
                            className="mt-1 block w-full rounded-xl border-[#C5CEE3] text-xs py-2.5"
                            required
                        >
                            <option value="">-- Pilih Kelas Sumber --</option>
                            {kelasList.map(k => (
                                <option key={k.id} value={k.id}>{k.nama}</option>
                            ))}
                        </select>
                        <InputError message={bulkCopyForm.errors.source_kelas_id} className="mt-1" />
                    </div>

                    <div>
                        <InputLabel htmlFor="target_kelas_ids" value="Kelas Tujuan (bisa pilih beberapa)" />
                        <div className="mt-1 max-h-40 overflow-y-auto overscroll-contain border border-[#C5CEE3] rounded-xl bg-[#F5F8FF] p-2 space-y-1.5">
                            {kelasList.filter(k => k.id !== bulkCopyForm.data.source_kelas_id).map(k => (
                                <label key={k.id} className="flex items-center gap-2 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        value={k.id}
                                        checked={bulkCopyForm.data.target_kelas_ids?.includes(k.id)}
                                        onChange={(e) => {
                                            const ids = bulkCopyForm.data.target_kelas_ids || [];
                                            if (e.target.checked) {
                                                bulkCopyForm.setData('target_kelas_ids', [...ids, k.id]);
                                            } else {
                                                bulkCopyForm.setData('target_kelas_ids', ids.filter(id => id !== k.id));
                                            }
                                        }}
                                        className="w-4 h-4 text-emerald-600 border-[#C5CEE3] rounded focus:ring-2 focus:ring-emerald-500/20"
                                    />
                                    <span className="text-xs text-slate-700">{k.nama}</span>
                                </label>
                            ))}
                            {kelasList.filter(k => k.id !== bulkCopyForm.data.source_kelas_id).length === 0 && (
                                <p className="text-xs text-slate-500 text-center py-4">Tidak ada kelas tujuan tersedia</p>
                            )}
                        </div>
                        <InputError message={bulkCopyForm.errors.target_kelas_ids} className="mt-1" />
                    </div>

                    <label className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900 cursor-pointer">
                        <input
                            type="checkbox"
                            checked={bulkCopyForm.data.izinkan_kelas_gabungan}
                            onChange={(e) => bulkCopyForm.setData('izinkan_kelas_gabungan', e.target.checked)}
                            className="mt-0.5 rounded border-amber-300 text-[#006C4A] focus:ring-[#006C4A]"
                        />
                        <span>
                            <strong>Izinkan kelas gabungan</strong> (centang jika jadwal disalin untuk kelas yang diajar bersamaan oleh guru yang sama).
                        </span>
                    </label>

                    <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                        <SecondaryButton type="button" onClick={() => { setShowBulkCopyModal(false); bulkCopyForm.reset(); }}>
                            Batal
                        </SecondaryButton>
                        <PrimaryButton disabled={bulkCopyForm.processing}>
                            Salin ke Kelas Terpilih
                        </PrimaryButton>
                    </div>
                </form>
            </Modal>

            {/* Modal Import Jadwal Excel */}
            <Modal show={showImportModal} onClose={() => setShowImportModal(false)}>
                <form onSubmit={handleImportJadwal} className="p-6 space-y-4" encType="multipart/form-data">
                    <div className="flex items-start justify-between gap-3">
                        <div>
                            <h2 className="text-lg font-bold text-[#111C2D]">
                                Import Jadwal KBM (Excel / CSV)
                            </h2>
                            <p className="text-xs text-slate-500 mt-0.5">
                                Impor slot jadwal ke versi <strong>{selectedVersion?.nama}</strong>. Mendukung 1 kelas atau banyak kelas sekaligus via kolom KELAS.
                            </p>
                        </div>
                        <a
                            href="/templates/template_import_jadwal.xlsx"
                            download
                            className="shrink-0 text-xs font-bold text-[#006C4A] hover:text-[#143823] underline"
                        >
                            Download Template (.xlsx)
                        </a>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <InputLabel htmlFor="import_kelas_id" value="Kelas Default (Opsional)" />
                            <select
                                id="import_kelas_id"
                                value={importKelasId}
                                onChange={(e) => setImportKelasId(e.target.value)}
                                className="mt-1 block w-full rounded-xl border-[#C5CEE3] text-xs py-2.5"
                            >
                                <option value="">Sesuai kolom KELAS di file</option>
                                {kelasList.map(k => (
                                    <option key={k.id} value={k.id}>Kelas {k.nama}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <InputLabel htmlFor="import_sesi" value="Sesi Default (Opsional)" />
                            <select
                                id="import_sesi"
                                value={importSesi}
                                onChange={(e) => setImportSesi(e.target.value)}
                                className="mt-1 block w-full rounded-xl border-[#C5CEE3] text-xs py-2.5"
                            >
                                <option value="pagi">Sesi Pagi</option>
                                <option value="siang">Sesi Siang</option>
                            </select>
                        </div>
                    </div>

                    <div>
                        <InputLabel htmlFor="import_file" value="File Excel (.xlsx / .xls / .csv) *" />
                        <input
                            id="import_file"
                            type="file"
                            accept=".xlsx,.xls,.csv"
                            required
                            onChange={(e) => setImportFile(e.target.files?.[0] || null)}
                            className="mt-1 block w-full rounded-xl border border-[#C5CEE3] bg-white px-3 py-2 text-xs text-[#111C2D]"
                        />
                        <p className="text-[11px] text-slate-500 mt-1">
                            Kolom wajib: <strong>HARI</strong> (Senin-Jumat / 1-5), <strong>JAM_KE</strong>, <strong>MAPEL</strong> (kode/nama). Opsional: <strong>SESI</strong>, <strong>KELAS</strong>, <strong>GURU</strong> (NIP/nama), <strong>DURASI</strong> (1-4).
                        </p>
                    </div>

                    <div className="space-y-2">
                        <label className="flex items-center gap-2 text-xs text-[#111C2D] cursor-pointer">
                            <input
                                type="checkbox"
                                checked={importReplace}
                                onChange={(e) => setImportReplace(e.target.checked)}
                                className="rounded border-[#C5CEE3] text-[#006C4A] focus:ring-[#006C4A]"
                            />
                            <span>Timpa slot kelas yang sudah terisi jika jam sama</span>
                        </label>
                        <label className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 p-2.5 text-xs text-amber-900 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={importAllowCombined}
                                onChange={(e) => setImportAllowCombined(e.target.checked)}
                                className="mt-0.5 rounded border-amber-300 text-[#006C4A] focus:ring-[#006C4A]"
                            />
                            <span><strong>Izinkan kelas gabungan</strong> (1 guru mengajar lebih dari 1 kelas pada jam yang sama).</span>
                        </label>
                    </div>

                    <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                        <SecondaryButton type="button" onClick={() => setShowImportModal(false)}>
                            Batal
                        </SecondaryButton>
                        <PrimaryButton disabled={importProcessing || !importFile}>
                            {importProcessing ? 'Mengimport...' : 'Import Jadwal'}
                        </PrimaryButton>
                    </div>
                </form>
            </Modal>

            {/* Modal Kelola Slot Jam Pelajaran */}
            <Modal show={showJamManagerModal} onClose={() => setShowJamManagerModal(false)} maxWidth="3xl">
                <div className="p-6 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                        <div>
                            <h2 className="text-lg font-bold text-[#111C2D]">Kelola Slot Jam Pelajaran</h2>
                            <p className="text-xs text-slate-500 mt-0.5">
                                Atur daftar slot jam, waktu istirahat, atau generate otomatis untuk Senin–Kamis &amp; Jumat.
                            </p>
                        </div>
                        <div className="inline-flex items-center p-1 bg-[#E8EEFF] rounded-xl border border-[#C5CEE3]/60">
                            {[
                                { key: 'list', label: 'Daftar Slot Jam' },
                                { key: 'form', label: editingJamItem ? 'Edit Slot' : '+ Tambah Slot' },
                                { key: 'generator', label: '⚡ Generator Otomatis' },
                            ].map((tab) => (
                                <button
                                    key={tab.key}
                                    type="button"
                                    onClick={() => {
                                        if (tab.key === 'form' && jamManagerTab !== 'form') {
                                            openJamForm(null);
                                        } else {
                                            setJamManagerTab(tab.key);
                                        }
                                    }}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                                        jamManagerTab === tab.key
                                            ? 'bg-[#002114] text-white shadow-xs'
                                            : 'text-[#3F463F] hover:text-[#111C2D]'
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {jamManagerTab === 'list' && (
                        <div className="space-y-4">
                            {flash?.error && (
                                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
                                    {flash.error}
                                </div>
                            )}
                            {(flash?.success || flash?.message) && (
                                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium">
                                    {flash.success || flash.message}
                                </div>
                            )}
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div className="flex flex-wrap items-center gap-2">
                                    <select
                                        value={jamFilterSesi}
                                        onChange={(e) => setJamFilterSesi(e.target.value)}
                                        className="rounded-xl border-[#C5CEE3] bg-[#E8EEFF] text-xs font-semibold text-[#111C2D] px-3 py-1.5"
                                    >
                                        <option value="pagi">Sesi Pagi</option>
                                        <option value="siang">Sesi Siang</option>
                                    </select>
                                    <select
                                        value={jamFilterHari}
                                        onChange={(e) => setJamFilterHari(Number(e.target.value))}
                                        className="rounded-xl border-[#C5CEE3] bg-[#E8EEFF] text-xs font-semibold text-[#111C2D] px-3 py-1.5"
                                    >
                                        {[1, 2, 3, 4, 5].map((h) => (
                                            <option key={h} value={h}>{HARI_NAMES[h]}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="flex items-center gap-2">
                                    <SecondaryButton type="button" onClick={() => setJamManagerTab('generator')} className="text-xs">
                                        ⚡ Generator Otomatis
                                    </SecondaryButton>
                                    <PrimaryButton type="button" onClick={() => openJamForm(null)} className="text-xs">
                                        + Tambah Slot
                                    </PrimaryButton>
                                </div>
                            </div>

                            <div className="max-h-96 overflow-y-auto rounded-2xl border border-[#C5CEE3]">
                                <table className="w-full text-left border-collapse text-xs">
                                    <thead className="bg-[#E8EEFF] text-[#111C2D] sticky top-0">
                                        <tr>
                                            <th className="p-3 font-bold">Jam Ke</th>
                                            <th className="p-3 font-bold">Waktu</th>
                                            <th className="p-3 font-bold">Jenis Kegiatan</th>
                                            <th className="p-3 font-bold text-right">Aksi</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {(() => {
                                            const filtered = (allJamList || [])
                                                .filter((j) => j.sesi === jamFilterSesi && Number(j.hari) === Number(jamFilterHari))
                                                .sort((a, b) => a.jam_ke - b.jam_ke);

                                            if (filtered.length === 0) {
                                                return (
                                                    <tr>
                                                        <td colSpan={4} className="p-6 text-center text-slate-400">
                                                            Belum ada slot jam untuk {HARI_NAMES[jamFilterHari]} ({jamFilterSesi}).
                                                        </td>
                                                    </tr>
                                                );
                                            }

                                            return filtered.map((item) => (
                                                <tr key={item.id} className="border-t border-[#C5CEE3]/60 hover:bg-slate-50/70">
                                                    <td className="p-3 font-bold text-[#143823]">Jam ke-{item.jam_ke}</td>
                                                    <td className="p-3 font-mono text-[#3F463F]">
                                                        {item.mulai?.slice(0, 5)} – {item.selesai?.slice(0, 5)}
                                                    </td>
                                                    <td className="p-3">
                                                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                                            item.jenis_kegiatan === 'istirahat'
                                                                ? 'bg-amber-100 text-amber-800'
                                                                : 'bg-[#E3F5EC] text-[#006C4A]'
                                                        }`}>
                                                            {item.jenis_kegiatan || 'kbm'}
                                                        </span>
                                                    </td>
                                                    <td className="p-3 text-right space-x-2 whitespace-nowrap">
                                                        <button
                                                            type="button"
                                                            onClick={() => applyJamWeek(item)}
                                                            className="px-2 py-1 rounded-lg bg-[#E3F5EC] text-[#006C4A] hover:bg-[#82F5C1]/40 font-semibold text-[11px]"
                                                            title="Terapkan slot ini ke Senin–Jumat"
                                                        >
                                                            Terapkan ke 1 Minggu
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => openJamForm(item)}
                                                            className="text-[#006C4A] hover:underline font-semibold"
                                                        >
                                                            Edit
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => deleteJamItem(item)}
                                                            className="text-rose-600 hover:underline font-semibold"
                                                        >
                                                            Hapus
                                                        </button>
                                                    </td>
                                                </tr>
                                            ));
                                        })()}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {jamManagerTab === 'form' && (
                        <form onSubmit={submitJamCrud} className="space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <div>
                                    <InputLabel htmlFor="jam_sesi" value="Sesi" />
                                    <select
                                        id="jam_sesi"
                                        value={jamCrudForm.data.sesi}
                                        onChange={(e) => jamCrudForm.setData('sesi', e.target.value)}
                                        className="mt-1 block w-full rounded-xl border-[#C5CEE3] text-xs py-2.5"
                                    >
                                        <option value="pagi">Pagi</option>
                                        <option value="siang">Siang</option>
                                    </select>
                                    <InputError message={jamCrudForm.errors.sesi} className="mt-1" />
                                </div>
                                <div>
                                    <InputLabel htmlFor="jam_hari" value="Hari" />
                                    <select
                                        id="jam_hari"
                                        value={jamCrudForm.data.hari}
                                        onChange={(e) => jamCrudForm.setData('hari', Number(e.target.value))}
                                        className="mt-1 block w-full rounded-xl border-[#C5CEE3] text-xs py-2.5"
                                    >
                                        {[1, 2, 3, 4, 5].map((h) => (
                                            <option key={h} value={h}>{HARI_NAMES[h]}</option>
                                        ))}
                                    </select>
                                    <InputError message={jamCrudForm.errors.hari} className="mt-1" />
                                </div>
                                <div>
                                    <InputLabel htmlFor="jam_ke" value="Jam Ke" />
                                    <TextInput
                                        id="jam_ke"
                                        type="number"
                                        min="1"
                                        max="20"
                                        value={jamCrudForm.data.jam_ke}
                                        onChange={(e) => jamCrudForm.setData('jam_ke', Number(e.target.value))}
                                        className="mt-1 block w-full text-xs"
                                        required
                                    />
                                    <InputError message={jamCrudForm.errors.jam_ke} className="mt-1" />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <div>
                                    <InputLabel htmlFor="jam_mulai" value="Jam Mulai" />
                                    <TextInput
                                        id="jam_mulai"
                                        type="time"
                                        value={jamCrudForm.data.mulai}
                                        onChange={(e) => jamCrudForm.setData('mulai', e.target.value)}
                                        className="mt-1 block w-full text-xs"
                                        required
                                    />
                                    <InputError message={jamCrudForm.errors.mulai} className="mt-1" />
                                </div>
                                <div>
                                    <InputLabel htmlFor="jam_selesai" value="Jam Selesai" />
                                    <TextInput
                                        id="jam_selesai"
                                        type="time"
                                        value={jamCrudForm.data.selesai}
                                        onChange={(e) => jamCrudForm.setData('selesai', e.target.value)}
                                        className="mt-1 block w-full text-xs"
                                        required
                                    />
                                    <InputError message={jamCrudForm.errors.selesai} className="mt-1" />
                                </div>
                                <div>
                                    <InputLabel htmlFor="jam_jenis" value="Jenis Kegiatan" />
                                    <select
                                        id="jam_jenis"
                                        value={jamCrudForm.data.jenis_kegiatan}
                                        onChange={(e) => jamCrudForm.setData('jenis_kegiatan', e.target.value)}
                                        className="mt-1 block w-full rounded-xl border-[#C5CEE3] text-xs py-2.5"
                                    >
                                        <option value="kbm">KBM</option>
                                        <option value="upacara">Upacara</option>
                                        <option value="mengaji">Mengaji</option>
                                        <option value="dhuha">Dhuha</option>
                                        <option value="istirahat">Istirahat</option>
                                    </select>
                                    <InputError message={jamCrudForm.errors.jenis_kegiatan} className="mt-1" />
                                </div>
                            </div>

                            <div>
                                <InputLabel htmlFor="jam_cakupan_hari" value="Terapkan ke Hari" />
                                <select
                                    id="jam_cakupan_hari"
                                    value={jamCrudForm.data.cakupan_hari || 'single'}
                                    onChange={(e) => jamCrudForm.setData('cakupan_hari', e.target.value)}
                                    className="mt-1 block w-full rounded-xl border-[#C5CEE3] text-xs py-2.5"
                                >
                                    <option value="single">Hanya Hari Terpilih ({HARI_NAMES[jamCrudForm.data.hari] || '1 Hari'})</option>
                                    <option value="senin-kamis">Senin – Kamis</option>
                                    <option value="seminggu">Satu Minggu (Senin – Jumat)</option>
                                </select>
                            </div>

                            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                                <SecondaryButton type="button" onClick={() => setJamManagerTab('list')}>
                                    Kembali ke Daftar
                                </SecondaryButton>
                                <PrimaryButton disabled={jamCrudForm.processing}>
                                    {jamCrudForm.processing ? 'Menyimpan...' : editingJamItem ? 'Simpan Perubahan' : 'Tambah Slot Jam'}
                                </PrimaryButton>
                            </div>
                        </form>
                    )}

                    {jamManagerTab === 'generator' && (
                        <form onSubmit={submitJamGen} className="space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <InputLabel htmlFor="gen_kelompok" value="Kelompok Hari" />
                                    <select
                                        id="gen_kelompok"
                                        value={jamGenForm.data.kelompok_hari}
                                        onChange={(e) => jamGenForm.setData('kelompok_hari', e.target.value)}
                                        className="mt-1 block w-full rounded-xl border-[#C5CEE3] text-xs py-2.5"
                                    >
                                        <option value="senin-kamis">Senin – Kamis</option>
                                        <option value="jumat">Jumat</option>
                                    </select>
                                    <InputError message={jamGenForm.errors.kelompok_hari} className="mt-1" />
                                </div>
                                <div>
                                    <InputLabel htmlFor="gen_sesi" value="Sesi" />
                                    <select
                                        id="gen_sesi"
                                        value={jamGenForm.data.sesi}
                                        onChange={(e) => jamGenForm.setData('sesi', e.target.value)}
                                        className="mt-1 block w-full rounded-xl border-[#C5CEE3] text-xs py-2.5"
                                    >
                                        <option value="pagi">Sesi Pagi</option>
                                        <option value="siang">Sesi Siang</option>
                                    </select>
                                    <InputError message={jamGenForm.errors.sesi} className="mt-1" />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <div>
                                    <InputLabel htmlFor="gen_mulai" value="Jam Mulai Awal" />
                                    <TextInput
                                        id="gen_mulai"
                                        type="time"
                                        value={jamGenForm.data.jam_mulai_awal}
                                        onChange={(e) => jamGenForm.setData('jam_mulai_awal', e.target.value)}
                                        className="mt-1 block w-full text-xs"
                                        required
                                    />
                                    <InputError message={jamGenForm.errors.jam_mulai_awal} className="mt-1" />
                                </div>
                                <div>
                                    <InputLabel htmlFor="gen_jumlah" value="Jumlah Jam" />
                                    <TextInput
                                        id="gen_jumlah"
                                        type="number"
                                        min="1"
                                        max="15"
                                        value={jamGenForm.data.jumlah_jam}
                                        onChange={(e) => jamGenForm.setData('jumlah_jam', e.target.value)}
                                        className="mt-1 block w-full text-xs"
                                        required
                                    />
                                    <InputError message={jamGenForm.errors.jumlah_jam} className="mt-1" />
                                </div>
                                <div>
                                    <InputLabel htmlFor="gen_durasi" value="Durasi per Jam (Menit)" />
                                    <TextInput
                                        id="gen_durasi"
                                        type="number"
                                        min="15"
                                        max="120"
                                        value={jamGenForm.data.durasi_menit}
                                        onChange={(e) => jamGenForm.setData('durasi_menit', e.target.value)}
                                        className="mt-1 block w-full text-xs"
                                        required
                                    />
                                    <InputError message={jamGenForm.errors.durasi_menit} className="mt-1" />
                                </div>
                            </div>

                            <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-3">
                                <label className="flex items-center gap-2 text-xs font-semibold text-amber-900 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={jamGenForm.data.sisip_istirahat}
                                        onChange={(e) => jamGenForm.setData('sisip_istirahat', e.target.checked)}
                                        className="rounded border-amber-300 text-[#006C4A] focus:ring-[#006C4A]"
                                    />
                                    <span>Sisipkan jam istirahat otomatis</span>
                                </label>
                                {jamGenForm.data.sisip_istirahat && (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div>
                                            <InputLabel htmlFor="gen_ist_after" value="Istirahat Setelah Jam Ke-" />
                                            <TextInput
                                                id="gen_ist_after"
                                                type="number"
                                                min="1"
                                                max="14"
                                                value={jamGenForm.data.istirahat_setelah_jam}
                                                onChange={(e) => jamGenForm.setData('istirahat_setelah_jam', e.target.value)}
                                                className="mt-1 block w-full text-xs"
                                            />
                                        </div>
                                        <div>
                                            <InputLabel htmlFor="gen_ist_durasi" value="Durasi Istirahat (Menit)" />
                                            <TextInput
                                                id="gen_ist_durasi"
                                                type="number"
                                                min="5"
                                                max="60"
                                                value={jamGenForm.data.durasi_istirahat}
                                                onChange={(e) => jamGenForm.setData('durasi_istirahat', e.target.value)}
                                                className="mt-1 block w-full text-xs"
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                                <SecondaryButton type="button" onClick={() => setJamManagerTab('list')}>
                                    Batal
                                </SecondaryButton>
                                <PrimaryButton disabled={jamGenForm.processing}>
                                    {jamGenForm.processing ? 'Memproses...' : 'Generate Slot Jam'}
                                </PrimaryButton>
                            </div>
                        </form>
                    )}

                    <div className="flex justify-end pt-2 border-t border-slate-100">
                        <SecondaryButton type="button" onClick={() => setShowJamManagerModal(false)}>
                            Tutup
                        </SecondaryButton>
                    </div>
                </div>
            </Modal>
        </AuthenticatedLayout>
    );
}

// SlotCard component - placed outside main component for reuse
const SlotCard = ({ slot, jam, hari, onClick, onDelete, mapelList, isSpecial = false, specialType = null, isPrimary = true, isContinuation = false, jamList = [], rowspan = 1 }) => {
    if (isSpecial && specialType) {
        const style = SPECIAL_SLOT_TYPES[specialType];
        return (
            <div className={`${style.bg} ${style.border} ${style.text} border p-2 rounded-xl w-full h-full text-left flex flex-col items-start justify-center gap-1.5 transition-[transform,box-shadow] duration-150 ease-out hover:shadow-border-hover motion-safe:hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-[#006C4A]/30`}>
                <div className="flex items-center gap-1.5">
                    <span className="text-base">{style.icon}</span>
                    <span className="font-semibold text-xs">{style.label}</span>
                </div>
                <div className="text-[10px] opacity-70 font-mono">
                    {jam.mulai?.slice(0, 5)} - {jam.selesai?.slice(0, 5)}
                </div>
            </div>
        );
    }

    if (!slot) {
        return (
            <div className="border-2 border-dashed border-[#C5CEE3] p-2 rounded-xl w-full h-full text-left flex flex-col items-center justify-center gap-2 text-[#3F463F] hover:border-[#006C4A] hover:bg-[#82F5C1]/15 hover:text-[#002114] transition-[border-color,background-color,color] duration-150 ease-out focus:outline-none focus:ring-2 focus:ring-[#006C4A]/30">
                <svg className="w-5 h-5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                <span className="text-[10px] font-medium">+ Tambah</span>
            </div>
        );
    }

    if (isContinuation) {
        return null;
    }

    const category = getMapelCategory(slot.mapel);
    const style = MAPEL_CATEGORIES[category];
    const durasi = slot.durasi || 1;

    // Calculate end time for multi-period slots
    let endTime = jam.selesai?.slice(0, 5);
    if (durasi > 1 && jamList.length > 0) {
        const startJam = jamList.find(j => j.id === slot.jam_pelajaran_id) || jam;
        if (startJam) {
            const endJam = jamList.find(j => j.jam_ke === (startJam.jam_ke + durasi - 1) && j.sesi === startJam.sesi && j.hari === startJam.hari);
            if (endJam) {
                endTime = endJam.selesai?.slice(0, 5);
            }
        }
    }
    const timeRange = `${jam.mulai?.slice(0, 5)} - ${endTime}`;

    const borderColor = category === 'mipa' ? '#006C4A' : category === 'sosial' ? '#F59E0B' : category === 'bahasa' ? '#4F46E5' : '#64748B';

    return (
        <div className="relative group h-full" onClick={onClick}>
            <div
                className={`${style.bg} ${style.border} ${style.text} border p-2.5 rounded-2xl w-full h-full shadow-border hover:shadow-border-hover transition-shadow duration-150 ease-out relative overflow-hidden flex flex-col justify-between cursor-pointer`}
                style={{
                    borderLeft: `4px solid ${borderColor}`,
                    minHeight: rowspan > 1 ? `${rowspan * 74 + (rowspan - 1) * 14}px` : '74px',
                }}
            >
                <div>
                    <div className="flex items-start gap-1.5 mb-1.5">
                        <span className="text-sm mt-0.5 flex-shrink-0">{style.icon}</span>
                        <span className="font-bold text-xs truncate flex-1 leading-snug">{slot.mapel?.nama || 'Mapel'}</span>
                        {isPrimary && durasi > 1 && (
                            <span className="flex-shrink-0 ml-1 px-2 py-0.5 rounded-full bg-[#143823] text-[10px] font-bold text-[#82F5C1] shadow-xs">
                                {durasi} JP
                            </span>
                        )}
                    </div>

                    {slot.guru_id ? (
                        <div className="flex items-center gap-1.5 text-[11px] opacity-85 mt-1 font-medium">
                            <svg className="w-3.5 h-3.5 flex-shrink-0 text-[#006C4A]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                            </svg>
                            <span className="truncate">{slot.guru?.nama || slot.guru?.username}</span>
                        </div>
                    ) : (
                        <div className="flex items-center gap-1.5 text-[11px] opacity-70 text-amber-700 mt-1">
                            <svg className="w-3.5 h-3.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                            <span className="truncate italic">Belum assign guru</span>
                        </div>
                    )}
                </div>

                <div className="mt-3 pt-1.5 border-t border-slate-200/50 flex items-center justify-between text-[10px] opacity-80 font-mono">
                    <span className="flex items-center gap-1">
                        <svg className="w-3 h-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        {timeRange}
                    </span>
                    {durasi > 1 && (
                        <span className="font-semibold text-slate-700">
                            Jam {jam.jam_ke}-{jam.jam_ke + durasi - 1}
                        </span>
                    )}
                </div>
            </div>

            {isPrimary && (
                <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); onDelete(); }}
                    className="absolute top-1.5 right-1.5 opacity-0 group-hover:opacity-100 p-1 bg-[#F5F8FF] hover:bg-[#C41E1E]/10 text-[#C41E1E] rounded-full shadow-border transition-[opacity,background-color,transform] duration-150 ease-out motion-safe:enabled:active:scale-[0.96] focus:opacity-100 focus:outline-none focus:ring-2 focus:ring-[#C41E1E]/30 cursor-pointer"
                    title={`Hapus slot ini${durasi > 1 ? ` (${durasi} JP)` : ''}`}
                    aria-label="Hapus slot"
                >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
            )}
        </div>
    );
};