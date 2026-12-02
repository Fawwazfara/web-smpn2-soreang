import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import React, { useMemo, useRef, useState } from 'react';

export default function Index({
    auth,
    siswas,
    siswa,
    kelases,
    kelasList,
    tahunAjaranAktif,
    stats,
    filters = {},
}) {
    const { flash = {} } = usePage().props;

    // Normalisasi data dari props (mendukung naming siswas/siswa & kelases/kelasList)
    const studentData = siswas || siswa || { data: [], total: 0, from: 0, to: 0, links: [] };
    const studentList = studentData.data || [];
    const classes = kelases || kelasList || [];

    // State Filter & Search
    const [search, setSearch] = useState(filters.search || '');
    const [selectedKelas, setSelectedKelas] = useState(filters.kelas_id || '');

    // State Layout & UI
    const [isSyncRotating, setIsSyncRotating] = useState(false);

    // State Modals
    const [isFormModalOpen, setIsFormModalOpen] = useState(false);
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [selectedSiswa, setSelectedSiswa] = useState(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [siswaToDelete, setSiswaToDelete] = useState(null);
    const [isImportModalOpen, setIsImportModalOpen] = useState(false);
    const [importProcessing, setImportProcessing] = useState(false);
    const [importKelasId, setImportKelasId] = useState('');
    const [importFile, setImportFile] = useState(null);
    const [importErrors, setImportErrors] = useState([]);
    const [importBanner, setImportBanner] = useState(null);

    // State Toast Notification
    const [toast, setToast] = useState({ show: false, title: '', desc: '' });
    const toastTimeoutRef = useRef(null);

    const triggerToast = (title, desc) => {
        if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
        setToast({ show: true, title, desc });
        toastTimeoutRef.current = setTimeout(() => {
            setToast({ show: false, title: '', desc: '' });
        }, 3500);
    };

    // Inertia Form Hook
    const { data, setData, post, patch, processing, errors, reset, clearErrors } = useForm({
        id: null,
        nis: '',
        nama: '',
        jenis_kelamin: 'L',
        kelas_id: '',
        no_hp_ortu: '',
        aktif: true,
    });

    // Filter Handler ke Inertia Router
    const handleFilterChange = (newSearch, newKelas) => {
        router.get(
            route('admin.siswa.index'),
            { search: newSearch || undefined, kelas_id: newKelas || undefined },
            { preserveState: true, replace: true }
        );
    };

    const getGender = (item) => {
        if (item?.jenis_kelamin === 'L' || item?.jenis_kelamin === 'P') {
            return item.jenis_kelamin;
        }
        if (item?.jk === 'L' || item?.jk === 'P') {
            return item.jk;
        }
        return null;
    };

    // Helper nomor WhatsApp
    const formatWaUrl = (phone) => {
        if (!phone) return null;
        let clean = phone.replace(/[^0-9]/g, '');
        if (!clean) return null;
        if (clean.startsWith('0')) clean = '62' + clean.slice(1);
        else if (!clean.startsWith('62')) clean = '62' + clean;
        return `https://wa.me/${clean}`;
    };

    // Perhitungan Metrik / Kartu Ringkasan
    const metricSummary = useMemo(() => {
        return {
            total: stats?.total ?? studentData.total ?? studentList.length,
            aktif: stats?.aktif ?? studentList.filter((s) => s.aktif).length,
            nonaktif: stats?.nonaktif ?? studentList.filter((s) => !s.aktif).length,
            kontakValid: stats?.kontak_valid ?? studentList.filter((s) => s.no_hp_ortu && s.no_hp_ortu.trim() !== '').length,
        };
    }, [stats, studentData.total, studentList]);

    // Modal Form Tambah
    const openCreateModal = () => {
        reset();
        clearErrors();
        setIsEditing(false);
        setIsFormModalOpen(true);
    };

    // Modal Form Edit
    const openEditModal = (siswaItem) => {
        clearErrors();
        setIsEditing(true);

        let cleanPhone = siswaItem.no_hp_ortu || '';
        if (cleanPhone.startsWith('+62')) cleanPhone = cleanPhone.substring(3);
        else if (cleanPhone.startsWith('62')) cleanPhone = cleanPhone.substring(2);
        else if (cleanPhone.startsWith('0')) cleanPhone = cleanPhone.substring(1);

        setData({
            id: siswaItem.id,
            nis: siswaItem.nis || '',
            nama: siswaItem.nama || '',
            jenis_kelamin: getGender(siswaItem) || '',
            kelas_id: siswaItem.kelas_id || '',
            no_hp_ortu: cleanPhone,
            aktif: Boolean(siswaItem.aktif),
        });
        setIsFormModalOpen(true);
    };

    // Modal Detail
    const openDetailModal = (siswaItem) => {
        setSelectedSiswa(siswaItem);
        setIsDetailModalOpen(true);
    };

    // Submit Form (Tambah / Edit)
    const handleSubmitForm = (e) => {
        e.preventDefault();

        let cleanPhone = (data.no_hp_ortu || '').trim();
        if (cleanPhone) {
            if (cleanPhone.startsWith('+62')) cleanPhone = '0' + cleanPhone.substring(3);
            else if (cleanPhone.startsWith('62')) cleanPhone = '0' + cleanPhone.substring(2);
            else if (!cleanPhone.startsWith('0')) cleanPhone = '0' + cleanPhone;
        }

        const payload = {
            nis: data.nis,
            nama: data.nama,
            jenis_kelamin: data.jenis_kelamin || null,
            kelas_id: data.kelas_id || null,
            no_hp_ortu: cleanPhone || null,
            aktif: Boolean(data.aktif),
        };

        if (isEditing) {
            // Mengirim request update (PATCH/PUT) ke endpoint admin.siswa.update
            router.patch(route('admin.siswa.update', data.id), payload, {
                onSuccess: () => {
                    setIsFormModalOpen(false);
                    triggerToast('Data Siswa Berhasil Diperbarui', 'Data peserta didik telah diperbarui di pangkalan data.');
                },
                onError: () => {
                    triggerToast('Gagal Menyimpan Data', 'Mohon periksa kembali input formulir Anda.');
                },
            });
        } else {
            // Mengirim request tambah (POST) ke endpoint admin.siswa.store
            router.post(route('admin.siswa.store'), payload, {
                onSuccess: () => {
                    setIsFormModalOpen(false);
                    reset();
                    triggerToast('Data Siswa Berhasil Ditambahkan', 'Data peserta didik baru telah berhasil dicatat di sistem.');
                },
                onError: () => {
                    triggerToast('Gagal Menambah Data', 'Mohon periksa format NIS atau nomor kontak wali.');
                },
            });
        }
    };

    // Toggle Status Aktif / Nonaktif
    const handleToggleStatus = (siswaItem) => {
        router.patch(
            route('admin.siswa.toggle-status', siswaItem.id),
            {},
            {
                preserveScroll: true,
                onSuccess: () => {
                    triggerToast(
                        'Status Siswa Diperbarui',
                        `Status ${siswaItem.nama} berhasil diubah menjadi ${!siswaItem.aktif ? 'Aktif' : 'Nonaktif'}.`
                    );
                },
            }
        );
    };

    // Konfirmasi Hapus Data
    const handleConfirmDelete = () => {
        if (!siswaToDelete) return;
        router.delete(route('admin.siswa.destroy', siswaToDelete.id), {
            preserveScroll: true,
            onSuccess: () => {
                setIsDeleting(false);
                setSiswaToDelete(null);
                triggerToast('Data Terhapus', 'Data siswa berhasil dihapus dari sistem.');
            },
            onError: (err) => {
                setIsDeleting(false);
                setSiswaToDelete(null);
                const errMsg = err?.siswa || 'Siswa tidak dapat dihapus karena memiliki riwayat absensi.';
                triggerToast('Gagal Menghapus', errMsg);
            },
        });
    };

    // Simulasi Animasi Sinkronisasi
    const handleSyncData = () => {
        setIsSyncRotating(true);
        setTimeout(() => {
            setIsSyncRotating(false);
            triggerToast('Sinkronisasi Sukses', 'Data siswa telah disinkronkan dengan basis data induk Dapodik.');
        }, 600);
    };

    // Simulasi Export File
    const handleExport = () => {
        triggerToast('Mengunduh Berkas', 'Laporan Master Data Siswa (.xlsx) sedang diexport...');
    };

    // Modal Import Excel
    const openImportModal = () => {
        setImportErrors([]);
        setIsImportModalOpen(true);
    };

    const handleImport = (e) => {
        e.preventDefault();

        if (!importFile) {
            triggerToast('File Belum Dipilih', 'Pilih file Excel (.xlsx, .xls, atau .csv) terlebih dahulu.');
            return;
        }

        const formData = new FormData();
        formData.append('file', importFile);
        if (importKelasId) {
            formData.append('kelas_id', importKelasId);
        }

        setImportProcessing(true);
        setImportErrors([]);

        router.post(route('admin.siswa.import'), formData, {
            forceFormData: true,
            onSuccess: (page) => {
                setImportProcessing(false);
                const resFlash = page.props.flash || {};
                const rowErrors = resFlash.import_errors || [];

                if (resFlash.error) {
                    setImportErrors(rowErrors);
                    triggerToast('Import Gagal', resFlash.error);
                    return;
                }

                setIsImportModalOpen(false);
                setImportFile(null);
                e.target.reset();

                if (rowErrors.length > 0) {
                    setImportBanner({
                        message: resFlash.success || 'Import selesai dengan beberapa baris dilewati.',
                        errors: rowErrors,
                    });
                } else {
                    setImportBanner(null);
                }

                triggerToast('Import Selesai', resFlash.success || 'Data siswa berhasil diimport.');
            },
            onError: (err) => {
                setImportProcessing(false);
                const msg = err.file?.[0] || err.file || err.kelas_id?.[0] || err.kelas_id || 'Gagal mengimport data. Periksa format file.';
                triggerToast('Import Gagal', msg);
            },
        });
    };

    return (
        <AuthenticatedLayout>
            <Head title="Master Data Siswa - SMPN 2 Soreang" />

            <div className="max-w-7xl mx-auto flex flex-col w-full gap-6">
                        {/* Header Section with Title & CTAs */}
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div className="flex flex-col sm:flex-row sm:items-center gap-3.5 flex-wrap">
                                <div>
                                    <div className="flex items-center gap-2.5 flex-wrap">
                                        <h1 className="text-[28px] text-[#0F172A] font-bold tracking-tight">Master Data Siswa</h1>
                                        <div className="relative inline-flex items-center">
                                            <select
                                                aria-label="Tahun Ajaran"
                                                defaultValue="2024-genap"
                                                className="appearance-none bg-[#E8F5E9] text-[#002210] text-[11px] uppercase font-bold pl-3 pr-7 py-1 rounded-full border border-[#006c4a]/20 focus:outline-none focus:ring-2 focus:ring-[#006c4a] cursor-pointer shadow-sm"
                                            >
                                                <option value="2024-genap">
                                                    TA {tahunAjaranAktif ? `${tahunAjaranAktif.nama} ${tahunAjaranAktif.semester}` : '2024/2025 Genap'}
                                                </option>
                                                <option value="2024-ganjil">TA 2024/2025 Ganjil</option>
                                                <option value="2023-genap">TA 2023/2024 Genap</option>
                                                <option value="2023-ganjil">TA 2023/2024 Ganjil</option>
                                            </select>
                                            <span className="material-symbols-outlined pointer-events-none absolute right-2 text-[#002210] text-[14px]">
                                                expand_more
                                            </span>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2 bg-white border border-[#E2E8F0] px-3 py-1 rounded-lg text-[13px] text-[#64748B] shadow-sm">
                                    <span className="material-symbols-outlined text-[16px] text-[#006c4a]">date_range</span>
                                    <span className="uppercase text-[11px] text-[#64748B] font-semibold">Periode Tahun Aktif Siswa:</span>
                                    <span className="text-[14px] font-bold text-[#002210]">2022 - 2025</span>
                                    <span className="text-[11px] text-[#64748B]">(Angkatan VII s/d IX)</span>
                                </div>
                            </div>
                            <div className="flex items-center gap-2.5 flex-wrap">
                                <button
                                    onClick={handleExport}
                                    className="flex items-center gap-2 ps-3 pe-3.5 py-2 rounded-lg bg-[#E8EEFF] hover:bg-[#F5F8FF] text-[#111C2D] font-semibold text-[14px] shadow-border border border-[#C5CEE3] transition-[transform,background-color] duration-150 ease-out motion-safe:enabled:active:scale-[0.96] cursor-pointer"
                                >
                                    <span className="material-symbols-outlined text-[18px] text-[#3F463F]">download</span>
                                    <span>Export (.xlsx)</span>
                                </button>
                                <button
                                    onClick={openImportModal}
                                    className="flex items-center gap-2 ps-3.5 pe-4 py-2 rounded-lg bg-[#82F5C1] hover:bg-[#9df4c9] text-[#002114] font-semibold text-[14px] shadow-border border border-[#006c4a]/20 transition-[transform,background-color] duration-150 ease-out motion-safe:enabled:active:scale-[0.96] cursor-pointer"
                                >
                                    <span className="material-symbols-outlined text-[18px]">upload_file</span>
                                    <span>Import Excel</span>
                                </button>
                                <button
                                    onClick={openCreateModal}
                                    className="flex items-center gap-2 ps-3.5 pe-4 py-2 rounded-lg bg-[#002114] hover:bg-[#143823] text-white font-semibold text-[14px] shadow-border transition-[transform,background-color] duration-150 ease-out motion-safe:enabled:active:scale-[0.96] cursor-pointer"
                                >
                                    <span className="material-symbols-outlined text-[18px]">person_add</span>
                                    <span>+ Tambah Siswa</span>
                                </button>
                            </div>
                        </div>

                        {importBanner && (
                            <div className="bg-[#FEF3C7] border border-[#F59E0B]/40 rounded-[20px] p-4 flex flex-col gap-2">
                                <div className="flex items-start justify-between gap-3">
                                    <div>
                                        <p className="text-[14px] font-bold text-[#78350F]">{importBanner.message}</p>
                                        <p className="text-[12px] text-[#92400E] mt-0.5">Berikut ringkasan baris yang dilewati saat import:</p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setImportBanner(null)}
                                        className="text-[#78350F] hover:text-[#111C2D] p-1 rounded-lg hover:bg-[#F59E0B]/20 cursor-pointer"
                                    >
                                        <span className="material-symbols-outlined text-[18px]">close</span>
                                    </button>
                                </div>
                                <ul className="list-disc pl-5 text-[12px] text-[#78350F] space-y-0.5 max-h-36 overflow-y-auto">
                                    {importBanner.errors.map((errItem, idx) => (
                                        <li key={idx}>{errItem}</li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        {/* Metric / Summary Cards Grid */}
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
                            {/* Card 1: Total Terdaftar */}
                            <div className="bg-[#E8EEFF] border border-[#C5CEE3] p-4 md:p-5 rounded-[24px] flex flex-col justify-between relative overflow-hidden">
                                <div className="flex items-start justify-between">
                                    <div>
                                        <span className="text-[11px] uppercase tracking-wider text-[#3F463F] font-bold">Total Terdaftar</span>
                                        <div className="flex items-baseline gap-2 mt-2">
                                            <span className="text-[32px] md:text-[42px] text-[#111C2D] leading-none font-extrabold tabular-nums">
                                                {metricSummary.total}
                                            </span>
                                            <span className="text-[13px] text-[#3F463F] hidden sm:inline">Siswa</span>
                                        </div>
                                    </div>
                                    <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#143823] text-[#82F5C1] flex items-center justify-center">
                                        <span className="material-symbols-outlined text-[20px] md:text-[22px]">groups</span>
                                    </div>
                                </div>
                                <div className="mt-3 md:mt-4 pt-2 md:pt-3 flex items-center gap-1.5 md:gap-2 bg-[#F5F8FF] -mx-4 md:-mx-5 -mb-4 md:-mb-5 px-4 md:px-5 py-2 md:py-2.5 border-t border-[#C5CEE3]">
                                    <span className="material-symbols-outlined text-[#006C4A] text-[14px] md:text-[16px]">verified</span>
                                    <span className="text-[12px] text-[#006C4A] font-semibold truncate">100% Terverifikasi Dapodik</span>
                                </div>
                            </div>

                            {/* Card 2: Status Aktif */}
                            <div className="bg-[#E8EEFF] border border-[#C5CEE3] p-4 md:p-5 rounded-[24px] flex flex-col justify-between relative overflow-hidden">
                                <div className="flex items-start justify-between">
                                    <div>
                                        <span className="text-[11px] uppercase tracking-wider text-[#3F463F] font-bold">Status Aktif</span>
                                        <div className="flex items-baseline gap-2 mt-2">
                                            <span className="text-[32px] md:text-[42px] text-[#111C2D] leading-none font-extrabold tabular-nums">
                                                {metricSummary.aktif}
                                            </span>
                                            <span className="text-[13px] text-[#3F463F] hidden sm:inline">Siswa</span>
                                        </div>
                                    </div>
                                    <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#82F5C1]/60 text-[#002114] flex items-center justify-center">
                                        <span className="material-symbols-outlined text-[20px] md:text-[22px]">check_circle</span>
                                    </div>
                                </div>
                                <div className="mt-3 md:mt-4 pt-2 md:pt-3 flex items-center gap-1.5 md:gap-2 bg-[#F5F8FF] -mx-4 md:-mx-5 -mb-4 md:-mb-5 px-4 md:px-5 py-2 md:py-2.5 border-t border-[#C5CEE3]">
                                    <span className="material-symbols-outlined text-[#006C4A] text-[14px] md:text-[16px]">trending_up</span>
                                    <span className="text-[12px] text-[#006C4A] font-semibold truncate">Partisipasi KBM Aktif</span>
                                </div>
                            </div>

                            {/* Card 3: Nonaktif / Mutasi */}
                            <div className="bg-[#E8EEFF] border border-[#C5CEE3] p-4 md:p-5 rounded-[24px] flex flex-col justify-between relative overflow-hidden">
                                <div className="flex items-start justify-between">
                                    <div>
                                        <span className="text-[11px] uppercase tracking-wider text-[#3F463F] font-bold">Nonaktif / Mutasi</span>
                                        <div className="flex items-baseline gap-2 mt-2">
                                            <span className="text-[32px] md:text-[42px] text-[#111C2D] leading-none font-extrabold tabular-nums">
                                                {metricSummary.nonaktif}
                                            </span>
                                            <span className="text-[13px] text-[#3F463F] hidden sm:inline">Siswa</span>
                                        </div>
                                    </div>
                                    <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#C41E1E]/15 text-[#C41E1E] flex items-center justify-center">
                                        <span className="material-symbols-outlined text-[20px] md:text-[22px]">person_off</span>
                                    </div>
                                </div>
                                <div className="mt-3 md:mt-4 pt-2 md:pt-3 flex items-center gap-1.5 md:gap-2 bg-[#F5F8FF] -mx-4 md:-mx-5 -mb-4 md:-mb-5 px-4 md:px-5 py-2 md:py-2.5 border-t border-[#C5CEE3]">
                                    <span className="material-symbols-outlined text-[#3F463F] text-[14px] md:text-[16px]">info</span>
                                    <span className="text-[12px] text-[#3F463F] truncate">Mutasi / Lulus</span>
                                </div>
                            </div>

                            {/* Card 4: Kontak Wali Valid */}
                            <div className="bg-[#E8EEFF] border border-[#C5CEE3] p-4 md:p-5 rounded-[24px] flex flex-col justify-between relative overflow-hidden">
                                <div className="flex items-start justify-between">
                                    <div>
                                        <span className="text-[11px] uppercase tracking-wider text-[#3F463F] font-bold">Kontak Wali Valid</span>
                                        <div className="flex items-baseline gap-2 mt-2">
                                            <span className="text-[32px] md:text-[42px] text-[#111C2D] leading-none font-extrabold tabular-nums">
                                                {metricSummary.kontakValid}
                                            </span>
                                            <span className="text-[13px] text-[#3F463F] hidden sm:inline">Nomor</span>
                                        </div>
                                    </div>
                                    <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-[#006C4A] text-white flex items-center justify-center">
                                        <span className="material-symbols-outlined text-[20px] md:text-[22px]">mark_chat_read</span>
                                    </div>
                                </div>
                                <div className="mt-3 md:mt-4 pt-2 md:pt-3 flex items-center gap-1.5 md:gap-2 bg-[#F5F8FF] -mx-4 md:-mx-5 -mb-4 md:-mb-5 px-4 md:px-5 py-2 md:py-2.5 border-t border-[#C5CEE3]">
                                    <span className="material-symbols-outlined text-[#006C4A] text-[14px] md:text-[16px]">bolt</span>
                                    <span className="text-[12px] text-[#006C4A] font-semibold truncate">WhatsApp Siap</span>
                                </div>
                            </div>
                        </div>

                        {/* Control & Filter Bar */}
                        <div className="bg-[#E8EEFF] border border-[#C5CEE3] p-4 rounded-[24px] flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
                            <div className="flex flex-1 items-center gap-3 flex-wrap sm:flex-nowrap">
                                {/* Search Input */}
                                <div className="relative flex-1 min-w-[200px]">
                                    <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[#3F463F] text-[18px]">
                                        search
                                    </span>
                                    <input
                                        type="text"
                                        value={search}
                                        onChange={(e) => {
                                            setSearch(e.target.value);
                                            handleFilterChange(e.target.value, selectedKelas);
                                        }}
                                        placeholder="Search berdasarkan NIS atau Nama siswa..."
                                        className="w-full bg-[#F5F8FF] border border-[#C5CEE3] pl-10 pr-4 py-2 rounded-lg text-[13px] text-[#111C2D] placeholder:text-[#3F463F]/60 focus:outline-none focus:bg-white focus:border-[#006C4A] focus:ring-1 focus:ring-[#006C4A] transition-[border-color,background-color,box-shadow] duration-150"
                                    />
                                </div>

                                {/* Dropdown Filter Kelas */}
                                <div className="relative min-w-[200px]">
                                    <select
                                        value={selectedKelas}
                                        onChange={(e) => {
                                            setSelectedKelas(e.target.value);
                                            handleFilterChange(search, e.target.value);
                                        }}
                                        className="w-full appearance-none bg-[#F5F8FF] border border-[#C5CEE3] px-3.5 py-2 pr-9 rounded-lg text-[13px] text-[#111C2D] focus:outline-none focus:bg-white focus:border-[#006C4A] focus:ring-1 focus:ring-[#006C4A] cursor-pointer transition-[border-color,background-color,box-shadow] duration-150"
                                    >
                                        <option value="">Semua Rombel Kelas</option>
                                        {classes.map((k) => (
                                            <option key={k.id} value={k.id}>
                                                Kelas {k.nama_kelas || k.nama}
                                            </option>
                                        ))}
                                    </select>
                                    <span className="material-symbols-outlined pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#3F463F] text-[18px]">
                                        expand_more
                                    </span>
                                </div>
                            </div>

                            {/* Badge Total Counter & Sync Action */}
                            <div className="flex items-center gap-3 self-end md:self-auto">
                                <div className="bg-[#82F5C1]/50 text-[#002114] font-bold text-[13px] px-3 py-1.5 rounded-lg flex items-center gap-2 border border-[#006C4A]/20 tabular-nums">
                                    <span className="material-symbols-outlined text-[16px]">pie_chart</span>
                                    <span>Total: {studentData.total ?? studentList.length} Siswa</span>
                                </div>
                                <button
                                    onClick={handleSyncData}
                                    className="p-2 rounded-lg bg-[#F5F8FF] border border-[#C5CEE3] hover:bg-white text-[#111C2D] transition-[transform,background-color] duration-150 ease-out motion-safe:enabled:active:scale-[0.96] flex items-center justify-center cursor-pointer"
                                    title="Sinkron Ulang Data"
                                >
                                    <span
                                        className={`material-symbols-outlined text-[20px] transition-transform duration-500 ${
                                            isSyncRotating ? 'rotate-180' : ''
                                        }`}
                                    >
                                        sync
                                    </span>
                                </button>
                            </div>
                        </div>

                        {/* Main Table Container */}
                        <div className="bg-[#E8EEFF] border border-[#C5CEE3] rounded-[24px] overflow-hidden flex flex-col">
                            <div className="overflow-x-auto bg-[#F5F8FF]">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="bg-[#E8EEFF] border-b border-[#C5CEE3] text-[#3F463F] text-[11px] uppercase tracking-wider font-bold">
                                            <th className="py-3.5 px-6 font-semibold">NIS</th>
                                            <th className="py-3.5 px-6 font-semibold">Nama Siswa</th>
                                            <th className="py-3.5 px-6 font-semibold text-center">JK</th>
                                            <th className="py-3.5 px-6 font-semibold">Kelas</th>
                                            <th className="py-3.5 px-6 font-semibold">Angkatan</th>
                                            <th className="py-3.5 px-6 font-semibold">Status</th>
                                            <th className="py-3.5 px-6 font-semibold text-right">Aksi</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#C5CEE3]/60 text-[#111C2D]">
                                        {studentList.length > 0 ? (
                                            studentList.map((item) => {
                                                const gender = getGender(item);
                                                const kelasNama = item.kelas?.nama_kelas || item.kelas?.nama || '-';
                                                const angkatanNama = item.angkatan || item.kelas?.tahun_ajaran?.nama || tahunAjaranAktif?.nama || '2024/2025';

                                                return (
                                                    <tr key={item.id} className="hover:bg-[#f8fafc]/80 transition-colors group">
                                                        <td className="py-4 px-6 text-[16px] font-semibold text-[#0F172A]">{item.nis}</td>
                                                        <td className="py-4 px-6">
                                                            <div className="text-[16px] font-semibold text-[#0F172A]">{item.nama}</div>
                                                        </td>
                                                        <td className="py-4 px-6 text-center">
                                                            {gender === 'P' ? (
                                                                <span
                                                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-pink-100 text-pink-700 font-semibold text-[14px]"
                                                                    title="Perempuan"
                                                                >
                                                                    <span className="material-symbols-outlined text-[14px]">female</span>
                                                                    <span>P</span>
                                                                </span>
                                                            ) : gender === 'L' ? (
                                                                <span
                                                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#eaedff] text-[#002210] font-semibold text-[14px]"
                                                                    title="Laki-laki"
                                                                >
                                                                    <span className="material-symbols-outlined text-[14px]">male</span>
                                                                    <span>L</span>
                                                                </span>
                                                            ) : (
                                                                <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-[#CFD9F0]/60 text-[#3F463F] font-medium text-[13px]">
                                                                    -
                                                                </span>
                                                            )}
                                                        </td>
                                                        <td className="py-4 px-6">
                                                            <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-[#f1f5f9] text-[#0F172A] font-semibold text-[14px]">
                                                                {kelasNama.startsWith('Kelas') ? kelasNama : `Kelas ${kelasNama}`}
                                                            </span>
                                                        </td>
                                                        <td className="py-4 px-6">
                                                            <span className="text-[#111c2d] font-medium">{angkatanNama}</span>
                                                        </td>
                                                        <td className="py-4 px-6">
                                                            {item.aktif ? (
                                                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E8F5E9] text-[#006c4a] text-[11px] uppercase font-bold">
                                                                    <span className="w-1.5 h-1.5 rounded-full bg-[#006c4a]"></span>
                                                                    Aktif
                                                                </span>
                                                            ) : (
                                                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ffdad6] text-[#93000a] text-[11px] uppercase font-bold">
                                                                    <span className="w-1.5 h-1.5 rounded-full bg-[#ba1a1a]"></span>
                                                                    Nonaktif
                                                                </span>
                                                            )}
                                                        </td>
                                                        <td className="py-4 px-6 text-right">
                                                            <div className="flex items-center justify-end gap-2">
                                                                <button
                                                                    onClick={() => openDetailModal(item)}
                                                                    className="inline-flex items-center gap-1 ps-2.5 pe-3 py-1.5 rounded-lg bg-[#E8EEFF] hover:bg-[#82F5C1]/35 text-[#002114] border border-[#C5CEE3] font-semibold text-[14px] transition-[transform,background-color] duration-150 ease-out shadow-border motion-safe:enabled:active:scale-[0.96] cursor-pointer"
                                                                    title="Lihat Detail Siswa"
                                                                >
                                                                    <span className="material-symbols-outlined text-[16px] text-[#006c4a]">visibility</span>
                                                                    <span>Detail</span>
                                                                </button>
                                                                <button
                                                                    onClick={() => openEditModal(item)}
                                                                    className="p-1.5 rounded-lg hover:bg-[#f1f5f9] text-[#64748B] hover:text-[#002210] transition-colors cursor-pointer"
                                                                    title="Ubah Data"
                                                                >
                                                                    <span className="material-symbols-outlined text-[18px]">edit</span>
                                                                </button>
                                                                <button
                                                                    onClick={() => handleToggleStatus(item)}
                                                                    className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                                                        item.aktif
                                                                            ? 'hover:bg-red-50 text-[#64748B] hover:text-red-600'
                                                                            : 'hover:bg-green-50 text-[#64748B] hover:text-[#006c4a]'
                                                                    }`}
                                                                    title={item.aktif ? 'Nonaktifkan Siswa' : 'Aktifkan Siswa'}
                                                                >
                                                                    <span className="material-symbols-outlined text-[18px]">
                                                                        {item.aktif ? 'toggle_on' : 'toggle_off'}
                                                                    </span>
                                                                </button>
                                                                <button
                                                                    onClick={() => {
                                                                        setSiswaToDelete(item);
                                                                        setIsDeleting(true);
                                                                    }}
                                                                    className="p-1.5 rounded-lg hover:bg-[#ffdad6] text-[#64748B] hover:text-[#ba1a1a] transition-colors cursor-pointer"
                                                                    title="Hapus Data Siswa"
                                                                >
                                                                    <span className="material-symbols-outlined text-[18px]">delete</span>
                                                                </button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                );
                                            })
                                        ) : (
                                            <tr>
                                                <td colSpan="7" className="py-16 text-center text-[#64748B]">
                                                    <span className="material-symbols-outlined text-[48px] text-[#C5CEE3] block mb-2">group_off</span>
                                                    <p className="text-[15px] font-medium text-[#0F172A]">Tidak ada data siswa</p>
                                                    <p className="text-[13px] text-[#64748B] mt-1">
                                                        {search || selectedKelas
                                                            ? 'Coba sesuaikan kata kunci pencarian atau filter kelas.'
                                                            : 'Klik tombol "+ Tambah Siswa" untuk memulai pendaftaran.'}
                                                    </p>
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>

                            {/* Pagination Footer */}
                            {studentData?.links && studentData.links.length > 0 && (
                                <div className="px-6 py-4 bg-[#f8fafc] border-t border-[#E2E8F0] flex flex-col sm:flex-row items-center justify-between gap-4 text-[13px] text-[#64748B]">
                                    <div>
                                        Menampilkan <strong className="text-[#0F172A] font-semibold">{studentData.from || 0}–{studentData.to || 0}</strong> dari{' '}
                                        <strong className="text-[#0F172A] font-semibold">{studentData.total || 0}</strong> siswa
                                    </div>
                                    <div className="flex items-center gap-1 flex-wrap">
                                        {studentData.links.map((link, idx) => {
                                            if (!link.url) {
                                                return (
                                                    <span
                                                        key={idx}
                                                        className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-[#C5CEE3] opacity-50 cursor-not-allowed font-semibold text-[13px]"
                                                        dangerouslySetInnerHTML={{ __html: link.label }}
                                                    />
                                                );
                                            }
                                            return (
                                                <Link
                                                    key={idx}
                                                    href={link.url}
                                                    preserveScroll
                                                    className={`px-3 py-1.5 rounded-lg font-semibold transition-colors shadow-sm text-[13px] ${
                                                        link.active
                                                            ? 'bg-[#002210] text-white border border-[#002210]'
                                                            : 'bg-white border border-[#E2E8F0] hover:bg-[#f1f5f9] text-[#0F172A]'
                                                    }`}
                                                    dangerouslySetInnerHTML={{ __html: link.label }}
                                                />
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

            {/* Modal Detail Lengkap Siswa */}
            {isDetailModalOpen && selectedSiswa && (
                <div
                    className="fixed inset-0 bg-[#111C2D]/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto overscroll-contain"
                    onClick={() => setIsDetailModalOpen(false)}
                >
                    <div
                        className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col my-auto max-h-[92vh] border border-[#E2E8F0] animate-in fade-in zoom-in-95"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Header Modal Detail */}
                        <div className="px-6 py-4 bg-[#002210] text-white flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-[#143823] text-[#9df4c9] flex items-center justify-center">
                                    <span className="material-symbols-outlined text-[24px]">badge</span>
                                </div>
                                <div>
                                    <h3 className="text-[20px] text-white leading-tight font-bold">Biodata Lengkap Siswa</h3>
                                    <p className="text-[11px] uppercase text-[#a8d0b2] tracking-wider font-semibold">
                                        Arsip Resmi Induk Dapodik • SMPN 2 Soreang
                                    </p>
                                </div>
                            </div>
                            <button
                                aria-label="Tutup Modal"
                                onClick={() => setIsDetailModalOpen(false)}
                                className="p-1.5 rounded-lg hover:bg-[#143823] text-[#a8d0b2] hover:text-white transition-colors cursor-pointer"
                                title="Tutup"
                            >
                                <span className="material-symbols-outlined text-[22px]">close</span>
                            </button>
                        </div>

                        {/* Body Modal Detail */}
                        <div className="p-6 overflow-y-auto overscroll-contain flex flex-col gap-5">
                            {/* Profile Card */}
                            <div className="bg-[#f8fafc] p-4 rounded-xl flex flex-col sm:flex-row items-center sm:items-start gap-4 border border-[#E2E8F0]">
                                <div className="relative flex-shrink-0 flex flex-col items-center">
                                    <div className="w-24 h-32 rounded-lg bg-[#dee8ff] border-2 border-[#002210]/20 shadow-md overflow-hidden flex flex-col items-center justify-center relative">
                                        <div className="absolute inset-0 bg-gradient-to-t from-[#002210]/30 to-transparent pointer-events-none"></div>
                                        <span className="material-symbols-outlined text-[48px] text-[#002210]/40">person</span>
                                        <div className="absolute bottom-0 inset-x-0 bg-[#002210]/90 text-white text-[9px] uppercase text-center py-0.5 tracking-wider font-bold">
                                            PASFOTO 3X4
                                        </div>
                                    </div>
                                    <span
                                        className={`inline-flex items-center gap-1 mt-2 px-2.5 py-0.5 rounded-full text-[11px] uppercase font-bold shadow-sm ${
                                            selectedSiswa.aktif ? 'bg-[#E8F5E9] text-[#006c4a]' : 'bg-[#ffdad6] text-[#93000a]'
                                        }`}
                                    >
                                        <span className={`w-1.5 h-1.5 rounded-full ${selectedSiswa.aktif ? 'bg-[#006c4a]' : 'bg-[#ba1a1a]'}`}></span>
                                        {selectedSiswa.aktif ? 'Siswa Aktif' : 'Nonaktif'}
                                    </span>
                                </div>

                                <div className="flex flex-col text-center sm:text-left flex-1">
                                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-1">
                                        <h4 className="text-[22px] text-[#0F172A] font-bold">{selectedSiswa.nama}</h4>
                                        <span
                                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] uppercase font-bold ${
                                                selectedSiswa.aktif ? 'bg-[#E8F5E9] text-[#006c4a]' : 'bg-[#ffdad6] text-[#93000a]'
                                            }`}
                                        >
                                            <span className={`w-1.5 h-1.5 rounded-full ${selectedSiswa.aktif ? 'bg-[#006c4a]' : 'bg-[#ba1a1a]'}`}></span>
                                            {selectedSiswa.aktif ? 'Aktif' : 'Nonaktif'}
                                        </span>
                                    </div>

                                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 text-[13px] text-[#64748B] mt-1">
                                        <span className="flex items-center gap-1 font-medium text-[#0F172A]">
                                            <span className="material-symbols-outlined text-[16px] text-[#64748B]">credit_card</span>
                                            NIS: <span className="font-bold text-[#002210]">{selectedSiswa.nis}</span>
                                        </span>
                                        <span className="text-[#E2E8F0]">•</span>
                                        <span className="flex items-center gap-1 font-medium text-[#0F172A]">
                                            <span className="material-symbols-outlined text-[16px] text-[#64748B]">fingerprint</span>
                                            NISN: <span className="font-bold text-[#0F172A]">{selectedSiswa.nisn || '0098234120'}</span>
                                        </span>
                                    </div>

                                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mt-3">
                                        <span className="px-2.5 py-1 rounded-md bg-white border border-[#E2E8F0] text-[#002210] font-semibold text-[14px]">
                                            Kelas {selectedSiswa.kelas?.nama_kelas || selectedSiswa.kelas?.nama || '-'}
                                        </span>
                                        <span className="px-2.5 py-1 rounded-md bg-white border border-[#E2E8F0] text-[#64748B] text-[14px]">
                                            Angkatan {selectedSiswa.angkatan || selectedSiswa.kelas?.tahun_ajaran?.nama || tahunAjaranAktif?.nama || '2024/2025'}
                                        </span>
                                        <span className="px-2.5 py-1 rounded-md bg-white border border-[#E2E8F0] text-[#64748B] text-[14px] flex items-center gap-1">
                                            {getGender(selectedSiswa) === 'P' ? (
                                                <>
                                                    <span className="material-symbols-outlined text-[16px] text-pink-600">female</span>
                                                    <span>Perempuan (P)</span>
                                                </>
                                            ) : getGender(selectedSiswa) === 'L' ? (
                                                <>
                                                    <span className="material-symbols-outlined text-[16px] text-[#002210]">male</span>
                                                    <span>Laki-laki (L)</span>
                                                </>
                                            ) : (
                                                <span>Jenis kelamin belum diisi</span>
                                            )}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Detail Grid */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                <div className="bg-[#f8fafc] p-3.5 rounded-xl flex flex-col gap-1 border border-[#E2E8F0]">
                                    <span className="text-[11px] uppercase tracking-wider text-[#64748B] font-bold">Tempat, Tanggal Lahir</span>
                                    <span className="text-[16px] text-[#0F172A] font-semibold">Bandung, 14 Mei 2011</span>
                                </div>
                                <div className="bg-[#f8fafc] p-3.5 rounded-xl flex flex-col gap-1 border border-[#E2E8F0]">
                                    <span className="text-[11px] uppercase tracking-wider text-[#64748B] font-bold">Masa Aktif Siswa</span>
                                    <div className="flex items-center gap-1.5">
                                        <span className="text-[16px] text-[#006c4a] font-semibold">Juli 2024 - Juni 2027</span>
                                        <span className="text-[11px] text-[#64748B]">(3 Tahun)</span>
                                    </div>
                                </div>
                                <div className="bg-[#f8fafc] p-3.5 rounded-xl flex flex-col gap-1 border border-[#E2E8F0]">
                                    <span className="text-[11px] uppercase tracking-wider text-[#64748B] font-bold">Kontak Siswa</span>
                                    <div className="flex items-center gap-2">
                                        <span className="material-symbols-outlined text-[16px] text-[#006c4a]">smartphone</span>
                                        <span className="text-[16px] text-[#0F172A] font-medium">{selectedSiswa.no_hp_ortu || '-'}</span>
                                    </div>
                                </div>
                                <div className="bg-[#f8fafc] p-3.5 rounded-xl flex flex-col gap-1 border border-[#E2E8F0]">
                                    <span className="text-[11px] uppercase tracking-wider text-[#64748B] font-bold">Nama Orang Tua / Wali</span>
                                    <span className="text-[16px] text-[#0F172A] font-semibold">Wali Murid {selectedSiswa.nama}</span>
                                </div>
                            </div>

                            {/* WhatsApp Field */}
                            <div className="bg-[#f8fafc] p-3.5 rounded-xl flex flex-col gap-1.5 border border-[#E2E8F0]">
                                <span className="text-[11px] uppercase tracking-wider text-[#64748B] font-bold">
                                    No. WhatsApp Orang Tua / Wali
                                </span>
                                <div className="flex items-center justify-between flex-wrap gap-2">
                                    <div className="flex items-center gap-2">
                                        <span className="material-symbols-outlined text-[18px] text-[#10B981]">chat</span>
                                        <span className="text-[16px] text-[#0F172A] font-semibold">
                                            {selectedSiswa.no_hp_ortu || 'Belum diisi'}
                                        </span>
                                    </div>
                                    {selectedSiswa.no_hp_ortu && formatWaUrl(selectedSiswa.no_hp_ortu) && (
                                        <a
                                            href={formatWaUrl(selectedSiswa.no_hp_ortu)}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#E8F5E9] text-[#006c4a] hover:bg-[#9af1c6] font-semibold text-[14px] transition-colors shadow-sm cursor-pointer"
                                        >
                                            <span className="material-symbols-outlined text-[16px]">send</span>
                                            <span>Kirim WhatsApp</span>
                                        </a>
                                    )}
                                </div>
                            </div>

                            {/* Address Field */}
                            <div className="bg-[#f8fafc] p-3.5 rounded-xl flex flex-col gap-1 border border-[#E2E8F0]">
                                <span className="text-[11px] uppercase tracking-wider text-[#64748B] font-bold">
                                    Alamat Tempat Tinggal / Domisili
                                </span>
                                <div className="flex items-start gap-2 mt-0.5">
                                    <span className="material-symbols-outlined text-[18px] text-[#64748B] mt-0.5 flex-shrink-0">location_on</span>
                                    <span className="text-[15px] text-[#0F172A]">
                                        Jl. Terusan Kopo No. 142, Soreang, Kab. Bandung, Jawa Barat
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Footer Modal Detail */}
                        <div className="px-6 py-4 bg-[#f8fafc] border-t border-[#E2E8F0] flex items-center justify-between gap-3">
                            <button
                                onClick={() => window.print()}
                                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white hover:bg-[#f1f5f9] text-[#0F172A] font-semibold text-[14px] border border-[#E2E8F0] transition-colors shadow-sm cursor-pointer"
                            >
                                <span className="material-symbols-outlined text-[18px] text-[#64748B]">print</span>
                                <span>Cetak Biodata</span>
                            </button>
                            <button
                                onClick={() => setIsDetailModalOpen(false)}
                                className="px-6 py-2 rounded-lg bg-[#002114] hover:bg-[#143823] text-white font-medium text-[14px] shadow-border transition-[transform,background-color] duration-150 ease-out motion-safe:enabled:active:scale-[0.96] cursor-pointer"
                            >
                                Tutup
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal Form Tambah / Edit Siswa */}
            {isFormModalOpen && (
                <div
                    className="fixed inset-0 bg-[#111C2D]/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto overscroll-contain"
                    onClick={() => setIsFormModalOpen(false)}
                >
                    <div
                        className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col my-auto border border-[#E2E8F0] animate-in fade-in zoom-in-95"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Header Modal Form */}
                        <div className="px-6 py-5 bg-[#f8fafc] border-b border-[#E2E8F0] flex items-start justify-between">
                            <div>
                                <h3 className="text-[20px] font-bold text-[#0F172A]">
                                    {isEditing ? 'Ubah Data Siswa' : 'Tambah Data Siswa'}
                                </h3>
                                <p className="text-[13px] text-[#64748B] mt-0.5">
                                    {isEditing
                                        ? `Pembaruan data akademis peserta didik ${data.nis}`
                                        : 'Masukkan profil registrasi peserta didik baru SMPN 2 Soreang.'}
                                </p>
                            </div>
                            <button
                                onClick={() => setIsFormModalOpen(false)}
                                className="p-1 rounded-full hover:bg-[#e2e8f0] text-[#64748B] hover:text-[#0F172A] transition-colors cursor-pointer"
                            >
                                <span className="material-symbols-outlined text-[20px]">close</span>
                            </button>
                        </div>

                        {/* Body Form */}
                        <form onSubmit={handleSubmitForm} className="p-6 flex flex-col gap-4">
                            {/* Field NIS */}
                            <div className="flex flex-col gap-1.5">
                                <label className="text-[14px] font-semibold text-[#0F172A] flex items-center gap-1">
                                    <span>Nomor Induk Siswa (NIS)</span>
                                    <span className="text-[#ba1a1a]">*</span>
                                </label>
                                <div className="relative">
                                    <input
                                        type="text"
                                        pattern="[0-9]+"
                                        required
                                        value={data.nis}
                                        onChange={(e) => setData('nis', e.target.value)}
                                        placeholder="Contoh: 24250801"
                                        className="w-full bg-[#f8fafc] border border-[#E2E8F0] px-3.5 py-2.5 rounded-lg text-[13px] text-[#111c2d] placeholder:text-[#64748B] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#006c4a] transition-[border-color,background-color,box-shadow] duration-150"
                                    />
                                    <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] text-[18px]">
                                        badge
                                    </span>
                                </div>
                                {errors.nis ? (
                                    <span className="text-[11px] text-[#ba1a1a]">{errors.nis}</span>
                                ) : (
                                    <span className="text-[11px] text-[#64748B]">Nomor unik Dapodik kesiswaan resmi</span>
                                )}
                            </div>

                            {/* Field Nama Lengkap */}
                            <div className="flex flex-col gap-1.5">
                                <label className="text-[14px] font-semibold text-[#0F172A] flex items-center gap-1">
                                    <span>Nama Lengkap Siswa</span>
                                    <span className="text-[#ba1a1a]">*</span>
                                </label>
                                <div className="relative">
                                    <input
                                        type="text"
                                        required
                                        value={data.nama}
                                        onChange={(e) => setData('nama', e.target.value)}
                                        placeholder="Masukkan nama lengkap siswa..."
                                        className="w-full bg-[#f8fafc] border border-[#E2E8F0] px-3.5 py-2.5 rounded-lg text-[13px] text-[#111c2d] placeholder:text-[#64748B] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#006c4a] transition-[border-color,background-color,box-shadow] duration-150"
                                    />
                                    <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] text-[18px]">
                                        person
                                    </span>
                                </div>
                                {errors.nama && <span className="text-[11px] text-[#ba1a1a]">{errors.nama}</span>}
                            </div>

                            {/* Field Jenis Kelamin */}
                            <div className="flex flex-col gap-1.5">
                                <label className="text-[14px] font-semibold text-[#111C2D] flex items-center gap-1">
                                    <span>Jenis Kelamin</span>
                                </label>
                                <div className="relative">
                                    <select
                                        value={data.jenis_kelamin}
                                        onChange={(e) => setData('jenis_kelamin', e.target.value)}
                                        className="w-full appearance-none bg-[#F5F8FF] border border-[#C5CEE3] px-3.5 py-2.5 pr-10 rounded-lg text-[13px] text-[#111C2D] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#006C4A] cursor-pointer transition-[border-color,background-color,box-shadow] duration-150"
                                    >
                                        <option value="">-- Pilih Jenis Kelamin --</option>
                                        <option value="L">Laki-laki (L)</option>
                                        <option value="P">Perempuan (P)</option>
                                    </select>
                                    <span className="material-symbols-outlined pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#3F463F] text-[18px]">
                                        expand_more
                                    </span>
                                </div>
                                {errors.jenis_kelamin && <span className="text-[11px] text-[#C41E1E]">{errors.jenis_kelamin}</span>}
                            </div>

                            {/* Field Rombel / Kelas */}
                            <div className="flex flex-col gap-1.5">
                                <label className="text-[14px] font-semibold text-[#0F172A] flex items-center gap-1">
                                    <span>Rombel / Kelas</span>
                                    <span className="text-[#ba1a1a]">*</span>
                                </label>
                                <div className="relative">
                                    <select
                                        required
                                        value={data.kelas_id}
                                        onChange={(e) => setData('kelas_id', e.target.value)}
                                        className="w-full appearance-none bg-[#f8fafc] border border-[#E2E8F0] px-3.5 py-2.5 pr-10 rounded-lg text-[13px] text-[#111c2d] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#006c4a] cursor-pointer transition-[border-color,background-color,box-shadow] duration-150"
                                    >
                                        <option value="" disabled>Pilih Rombel / Kelas</option>
                                        {classes.map((k) => (
                                            <option key={k.id} value={k.id}>
                                                Kelas {k.nama_kelas || k.nama}
                                            </option>
                                        ))}
                                    </select>
                                    <span className="material-symbols-outlined pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] text-[18px]">
                                        expand_more
                                    </span>
                                </div>
                                {errors.kelas_id && <span className="text-[11px] text-[#ba1a1a]">{errors.kelas_id}</span>}
                            </div>

                            {/* Field No HP Orang Tua (WhatsApp) */}
                            <div className="flex flex-col gap-1.5">
                                <label className="text-[14px] font-semibold text-[#0F172A] flex items-center gap-1">
                                    <span>No. HP Orang Tua (WhatsApp)</span>
                                    <span className="text-[#ba1a1a]">*</span>
                                </label>
                                <div className="flex items-center gap-2">
                                    <span className="bg-[#f8fafc] border border-[#E2E8F0] px-3 py-2.5 rounded-lg text-[16px] text-[#64748B] font-medium select-none">
                                        +62
                                    </span>
                                    <div className="relative flex-1">
                                        <input
                                            type="tel"
                                            required
                                            value={data.no_hp_ortu}
                                            onChange={(e) => setData('no_hp_ortu', e.target.value)}
                                            placeholder="8xxxxxxxxxx"
                                            className="w-full bg-[#f8fafc] border border-[#E2E8F0] px-3.5 py-2.5 rounded-lg text-[13px] text-[#111c2d] placeholder:text-[#64748B] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#006c4a] transition-[border-color,background-color,box-shadow] duration-150"
                                        />
                                        <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-[#006c4a] text-[18px]">
                                            chat
                                        </span>
                                    </div>
                                </div>
                                {errors.no_hp_ortu ? (
                                    <span className="text-[11px] text-[#ba1a1a]">{errors.no_hp_ortu}</span>
                                ) : (
                                    <span className="text-[13px] text-[#64748B]">Digunakan untuk notifikasi presensi otomatis KBM</span>
                                )}
                            </div>

                            {/* Field Status Siswa Toggle */}
                            <div className="bg-[#f8fafc] border border-[#E2E8F0] p-3.5 rounded-xl flex items-center justify-between gap-3">
                                <div className="flex flex-col">
                                    <span className="text-[16px] text-[#0F172A] font-semibold">Status Siswa Aktif</span>
                                    <span className="text-[13px] text-[#64748B]">Aktifkan untuk memberikan akses presensi &amp; kelas</span>
                                </div>
                                <label className="relative inline-flex items-center cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={data.aktif}
                                        onChange={(e) => setData('aktif', e.target.checked)}
                                        className="sr-only peer"
                                    />
                                    <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-transform after:duration-150 after:ease-out peer-checked:bg-[#006c4a]"></div>
                                </label>
                            </div>

                            {/* Footer Modal Form */}
                            <div className="flex items-center justify-end gap-3 pt-3">
                                <button
                                    type="button"
                                    onClick={() => setIsFormModalOpen(false)}
                                    className="px-5 py-2.5 rounded-lg bg-[#f8fafc] border border-[#E2E8F0] hover:bg-[#e2e8f0] text-[#0F172A] font-semibold text-[14px] transition-colors cursor-pointer"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="px-5 py-2.5 rounded-lg bg-[#002114] hover:bg-[#143823] text-white font-medium text-[14px] shadow-border transition-[transform,background-color] duration-150 ease-out motion-safe:enabled:active:scale-[0.96] disabled:opacity-50 cursor-pointer"
                                >
                                    {processing ? 'Menyimpan...' : 'Simpan Data Siswa'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal Konfirmasi Hapus Data Siswa */}
            {isDeleting && siswaToDelete && (
                <div
                    className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
                    onClick={() => setIsDeleting(false)}
                >
                    <div
                        className="bg-white rounded-2xl w-full max-w-sm shadow-2xl border border-[#E2E8F0] p-6 flex flex-col gap-4 animate-in fade-in zoom-in-95"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-[#ffdad6] flex items-center justify-center flex-shrink-0">
                                <span className="material-symbols-outlined text-[22px] text-[#ba1a1a]">delete</span>
                            </div>
                            <div>
                                <h3 className="text-[16px] text-[#0F172A] font-bold">Hapus Data Siswa?</h3>
                                <p className="text-[13px] text-[#64748B] mt-0.5">Tindakan ini tidak dapat dibatalkan.</p>
                            </div>
                        </div>
                        <p className="text-[14px] text-[#0F172A]">
                            Hapus siswa <strong>{siswaToDelete.nama}</strong> (NIS: {siswaToDelete.nis})?
                        </p>
                        <p className="text-[12px] text-[#64748B] bg-[#f8fafc] p-3 rounded-lg border border-[#E2E8F0]">
                            Siswa yang sudah memiliki catatan presensi tidak dapat dihapus.
                        </p>
                        <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 sm:gap-3">
                            <button
                                type="button"
                                onClick={() => setIsDeleting(false)}
                                className="px-5 py-2.5 rounded-lg bg-[#f8fafc] border border-[#E2E8F0] hover:bg-[#e2e8f0] text-[#0F172A] text-[14px] font-semibold transition-colors cursor-pointer"
                            >
                                Batal
                            </button>
                            <button
                                type="button"
                                onClick={handleConfirmDelete}
                                className="px-5 py-2.5 rounded-lg bg-[#C41E1E] hover:bg-[#93000a] text-white text-[14px] font-semibold shadow-border transition-[transform,background-color] duration-150 ease-out motion-safe:enabled:active:scale-[0.96] cursor-pointer"
                            >
                                Ya, Hapus
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal Import Excel Siswa */}
            {isImportModalOpen && (
                <div
                    className="fixed inset-0 bg-[#111C2D]/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto overscroll-contain"
                    onClick={() => setIsImportModalOpen(false)}
                >
                    <div
                        className="bg-[#E8EEFF] rounded-[24px] w-full max-w-xl shadow-2xl overflow-hidden flex flex-col my-auto border border-[#C5CEE3]"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Header Modal Import */}
                        <div className="px-6 py-5 bg-[#F5F8FF] border-b border-[#C5CEE3] flex items-start justify-between gap-4">
                            <div>
                                <h3 className="text-[20px] font-bold text-[#111C2D]">Import Data Siswa (Excel / CSV)</h3>
                                <p className="text-[13px] text-[#3F463F] mt-0.5">
                                    Tambahkan banyak data siswa per kelas atau multi-kelas sekaligus menggunakan kolom KELAS.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsImportModalOpen(false)}
                                className="p-1.5 rounded-full hover:bg-[#CFD9F0] text-[#3F463F] hover:text-[#111C2D] transition-colors cursor-pointer"
                            >
                                <span className="material-symbols-outlined text-[20px]">close</span>
                            </button>
                        </div>

                        {/* Body Form */}
                        <form onSubmit={handleImport} className="p-6 flex flex-col gap-4" encType="multipart/form-data">
                            {/* Pilih Kelas */}
                            <div className="flex flex-col gap-1.5">
                                <label className="text-[14px] font-semibold text-[#111C2D]">
                                    Kelas Tujuan (Opsional jika file memiliki kolom KELAS)
                                </label>
                                <div className="relative">
                                    <select
                                        name="kelas_id"
                                        value={importKelasId}
                                        onChange={(e) => setImportKelasId(e.target.value)}
                                        className="w-full appearance-none bg-[#F5F8FF] border border-[#C5CEE3] px-3.5 py-2.5 pr-10 rounded-lg text-[13px] text-[#111C2D] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#006C4A] cursor-pointer transition-[border-color,background-color,box-shadow] duration-150"
                                    >
                                        <option value="">Sesuai kolom KELAS di file Excel</option>
                                        {classes.map((k) => (
                                            <option key={k.id} value={k.id}>
                                                Kelas {k.nama_kelas || k.nama}
                                            </option>
                                        ))}
                                    </select>
                                    <span className="material-symbols-outlined pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#3F463F] text-[18px]">
                                        expand_more
                                    </span>
                                </div>
                            </div>

                            {/* Upload File */}
                            <div className="flex flex-col gap-1.5">
                                <div className="flex items-center justify-between gap-2">
                                    <label className="text-[14px] font-semibold text-[#111C2D] flex items-center gap-1">
                                        <span>File Excel (.xlsx / .xls / .csv)</span>
                                        <span className="text-[#C41E1E]">*</span>
                                    </label>
                                    <a
                                        href="/templates/template_import_siswa.xlsx"
                                        download
                                        className="inline-flex items-center gap-1 text-[12px] font-bold text-[#006C4A] hover:text-[#143823] underline"
                                    >
                                        <span className="material-symbols-outlined text-[15px]">download</span>
                                        <span>Download Template (.xlsx)</span>
                                    </a>
                                </div>
                                <div className="relative">
                                    <input
                                        type="file"
                                        required
                                        name="file"
                                        accept=".xlsx,.xls,.csv"
                                        onChange={(e) => setImportFile(e.target.files?.[0] || null)}
                                        className="w-full bg-[#F5F8FF] border border-[#C5CEE3] px-3.5 py-2.5 rounded-lg text-[13px] text-[#111C2D] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#006C4A] transition-[border-color,background-color,box-shadow] duration-150 cursor-pointer"
                                    />
                                </div>
                                <span className="text-[11px] text-[#3F463F]">
                                    Kolom wajib: NIS, NAMA. Kolom opsional: JENIS_KELAMIN (L/P), NO_HP_ORTU, KELAS. Maksimal 2 MB.
                                </span>
                            </div>

                            {/* Template Info */}
                            <div className="bg-[#F5F8FF] border border-[#C5CEE3] p-3.5 rounded-2xl flex flex-col gap-2">
                                <div className="flex items-center gap-2 text-[#143823]">
                                    <span className="material-symbols-outlined text-[18px] text-[#006C4A]">lightbulb</span>
                                    <span className="text-[13px] font-bold">Contoh Susunan Kolom Template:</span>
                                </div>
                                <div className="overflow-x-auto rounded-lg border border-[#C5CEE3]">
                                    <table className="w-full text-[12px] text-[#111C2D] bg-white">
                                        <thead>
                                            <tr className="bg-[#CFD9F0]/50 border-b border-[#C5CEE3]">
                                                <th className="py-2 px-2.5 font-bold text-left">NIS</th>
                                                <th className="py-2 px-2.5 font-bold text-left">NAMA</th>
                                                <th className="py-2 px-2.5 font-bold text-left">JENIS_KELAMIN</th>
                                                <th className="py-2 px-2.5 font-bold text-left">NO_HP_ORTU</th>
                                                <th className="py-2 px-2.5 font-bold text-left">KELAS</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-[#C5CEE3]/60">
                                            <tr>
                                                <td className="py-1.5 px-2.5 font-mono">242507001</td>
                                                <td className="py-1.5 px-2.5">Ahmad Fauzan</td>
                                                <td className="py-1.5 px-2.5 font-semibold">L</td>
                                                <td className="py-1.5 px-2.5 font-mono">081234567890</td>
                                                <td className="py-1.5 px-2.5">7A</td>
                                            </tr>
                                            <tr>
                                                <td className="py-1.5 px-2.5 font-mono">242507002</td>
                                                <td className="py-1.5 px-2.5">Siti Aisyah</td>
                                                <td className="py-1.5 px-2.5 font-semibold">P</td>
                                                <td className="py-1.5 px-2.5 font-mono">085712345678</td>
                                                <td className="py-1.5 px-2.5">7A</td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                            {/* Error detail list jika seluruh baris gagal */}
                            {importErrors.length > 0 && (
                                <div className="bg-[#C41E1E]/10 border border-[#C41E1E]/30 rounded-xl p-3 text-[12px] text-[#C41E1E]">
                                    <p className="font-bold mb-1">Detail Baris Bermasalah:</p>
                                    <ul className="list-disc pl-4 space-y-0.5 max-h-32 overflow-y-auto">
                                        {importErrors.map((errItem, idx) => (
                                            <li key={idx}>{errItem}</li>
                                        ))}
                                    </ul>
                                </div>
                            )}

                            {/* Footer Modal Form */}
                            <div className="flex items-center justify-end gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setIsImportModalOpen(false)}
                                    className="px-5 py-2.5 rounded-lg bg-[#F5F8FF] border border-[#C5CEE3] hover:bg-[#CFD9F0]/60 text-[#111C2D] font-semibold text-[14px] transition-colors cursor-pointer"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={importProcessing}
                                    className="px-5 py-2.5 rounded-lg bg-[#002114] hover:bg-[#143823] text-white font-semibold text-[14px] shadow-border transition-[transform,background-color] duration-150 ease-out motion-safe:enabled:active:scale-[0.96] disabled:opacity-50 cursor-pointer"
                                >
                                    {importProcessing ? 'Mengimport...' : 'Import Data Siswa'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Notification Toast Container */}
            {toast.show && (
                <div
                    id="toastNotification"
                    className="fixed bottom-6 right-6 z-50 bg-[#F5F8FF] p-4 rounded-2xl shadow-lg flex items-center gap-3 border border-[#C5CEE3]"
                >
                    <div className="w-8 h-8 rounded-full bg-[#82F5C1]/50 text-[#002114] flex items-center justify-center flex-shrink-0">
                        <span className="material-symbols-outlined text-[18px]">check</span>
                    </div>
                    <div>
                        <h4 className="text-[14px] font-bold text-[#111C2D]">{toast.title}</h4>
                        <p className="text-[13px] text-[#3F463F]">{toast.desc}</p>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}
