import React, { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { CheckCircle2, Pencil, Plus, Trash2, X } from 'lucide-react';

export default function Index({ auth, media = [], guru = [], flash }) {
    const [activeTab, setActiveTab] = useState('media');
    const [mediaModalOpen, setMediaModalOpen] = useState(false);
    const [editingMedia, setEditingMedia] = useState(null);
    const [guruModalOpen, setGuruModalOpen] = useState(false);
    const [editingGuru, setEditingGuru] = useState(null);

    const heroGaleriMedia = media.filter((item) => item.section !== 'kepsek');
    const kepsekMedia = media.filter((item) => item.section === 'kepsek');

    const mediaForm = useForm({
        section: 'hero',
        judul: '',
        kategori: 'Fasilitas',
        deskripsi: '',
        gambar: null,
        urutan: 0,
        aktif: true,
    });

    const guruForm = useForm({
        nama: '',
        jabatan_mapel: '',
        foto: null,
        urutan: 0,
        aktif: true,
    });

    const openCreateMedia = (defaultSection = 'hero') => {
        setEditingMedia(null);
        mediaForm.setData({
            section: defaultSection,
            judul: '',
            kategori: defaultSection === 'kepsek' ? 'Kepala Sekolah SMPN 2 Soreang' : 'Fasilitas',
            deskripsi: '',
            gambar: null,
            urutan: 0,
            aktif: true,
        });
        mediaForm.clearErrors();
        setMediaModalOpen(true);
    };

    const openEditMedia = (item) => {
        setEditingMedia(item);
        mediaForm.setData({
            section: item.section || 'galeri',
            judul: item.judul || '',
            kategori: item.kategori || 'Fasilitas',
            deskripsi: item.deskripsi || '',
            gambar: null,
            urutan: item.urutan ?? 0,
            aktif: Boolean(item.aktif),
        });
        mediaForm.clearErrors();
        setMediaModalOpen(true);
    };

    const submitMedia = (e) => {
        e.preventDefault();
        if (editingMedia) {
            mediaForm.post(route('admin.landing-page.media.update', editingMedia.id), {
                forceFormData: true,
                onSuccess: () => setMediaModalOpen(false),
            });
        } else {
            mediaForm.post(route('admin.landing-page.media.store'), {
                forceFormData: true,
                onSuccess: () => setMediaModalOpen(false),
            });
        }
    };

    const deleteMedia = (id) => {
        if (confirm('Yakin ingin menghapus media ini?')) {
            router.delete(route('admin.landing-page.media.destroy', id));
        }
    };

    const openCreateGuru = () => {
        setEditingGuru(null);
        guruForm.setData({
            nama: '',
            jabatan_mapel: '',
            foto: null,
            urutan: 0,
            aktif: true,
        });
        guruForm.clearErrors();
        setGuruModalOpen(true);
    };

    const openEditGuru = (item) => {
        setEditingGuru(item);
        guruForm.setData({
            nama: item.nama || '',
            jabatan_mapel: item.jabatan_mapel || '',
            foto: null,
            urutan: item.urutan ?? 0,
            aktif: Boolean(item.aktif),
        });
        guruForm.clearErrors();
        setGuruModalOpen(true);
    };

    const submitGuru = (e) => {
        e.preventDefault();
        if (editingGuru) {
            guruForm.post(route('admin.landing-page.guru.update', editingGuru.id), {
                forceFormData: true,
                onSuccess: () => setGuruModalOpen(false),
            });
        } else {
            guruForm.post(route('admin.landing-page.guru.store'), {
                forceFormData: true,
                onSuccess: () => setGuruModalOpen(false),
            });
        }
    };

    const deleteGuru = (id) => {
        if (confirm('Yakin ingin menghapus data guru ini?')) {
            router.delete(route('admin.landing-page.guru.destroy', id));
        }
    };

    return (
        <AuthenticatedLayout>
            <Head title="Kelola Landing Page & Guru" />

            <div className="space-y-6">
                {/* Header */}
                <div className="bg-[#E8EEFF] border border-[#C5CEE3] rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-[#111C2D]">
                            Kelola Landing Page, Kepala Sekolah &amp; Guru
                        </h1>
                        <p className="text-sm text-[#3F463F] mt-1">
                            Atur foto Hero/Banner, Galeri Fasilitas, Kepala Sekolah, serta daftar profil Guru yang tampil di halaman publik.
                        </p>
                    </div>
                    <div className="flex items-center gap-3">
                        {activeTab === 'media' ? (
                            <button
                                type="button"
                                onClick={() => openCreateMedia('hero')}
                                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#002114] text-white text-sm font-semibold hover:bg-[#143823] transition"
                            >
                                <Plus className="w-4 h-4 text-[#82F5C1]" />
                                Tambah Foto
                            </button>
                        ) : activeTab === 'kepsek' ? (
                            <button
                                type="button"
                                onClick={() => openCreateMedia('kepsek')}
                                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#002114] text-white text-sm font-semibold hover:bg-[#143823] transition"
                            >
                                <Plus className="w-4 h-4 text-[#82F5C1]" />
                                Tambah Foto Kepsek
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={openCreateGuru}
                                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#002114] text-white text-sm font-semibold hover:bg-[#143823] transition"
                            >
                                <Plus className="w-4 h-4 text-[#82F5C1]" />
                                Tambah Guru
                            </button>
                        )}
                    </div>
                </div>

                {/* Flash message */}
                {flash?.message && (
                    <div className="bg-[#E8EEFF] border border-[#006C4A] text-[#143823] px-4 py-3 rounded-2xl flex items-center gap-2 text-sm font-medium">
                        <CheckCircle2 className="w-4 h-4 text-[#006C4A] shrink-0" />
                        <span>{flash.message}</span>
                    </div>
                )}

                    {/* Tabs */}
                    <div className="flex flex-wrap gap-2">
                        <button
                            type="button"
                            onClick={() => setActiveTab('media')}
                            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition ${
                                activeTab === 'media'
                                    ? 'bg-[#002114] text-white'
                                    : 'bg-[#E8EEFF] text-[#111C2D] border border-[#C5CEE3]'
                            }`}
                        >
                            Foto Hero &amp; Galeri ({heroGaleriMedia.length})
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab('kepsek')}
                            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition ${
                                activeTab === 'kepsek'
                                    ? 'bg-[#002114] text-white'
                                    : 'bg-[#E8EEFF] text-[#111C2D] border border-[#C5CEE3]'
                            }`}
                        >
                            Kepala Sekolah ({kepsekMedia.length})
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab('guru')}
                            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition ${
                                activeTab === 'guru'
                                    ? 'bg-[#002114] text-white'
                                    : 'bg-[#E8EEFF] text-[#111C2D] border border-[#C5CEE3]'
                            }`}
                        >
                            Informasi Guru ({guru.length})
                        </button>
                    </div>

                    {/* Tab Content: Media */}
                    {activeTab === 'media' && (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {heroGaleriMedia.length === 0 ? (
                                <div className="col-span-full bg-[#E8EEFF] border border-[#C5CEE3] rounded-3xl p-10 text-center text-[#3F463F]">
                                    Belum ada foto landing page. Klik "Tambah Foto" untuk menambahkan foto Hero/Banner atau Galeri Fasilitas.
                                </div>
                            ) : (
                                heroGaleriMedia.map((item) => (
                                    <div
                                        key={item.id}
                                        className="bg-[#E8EEFF] border border-[#C5CEE3] rounded-3xl overflow-hidden flex flex-col"
                                    >
                                        <div className="aspect-video bg-[#CFD9F0] relative overflow-hidden">
                                            <img
                                                src={item.gambar_path}
                                                alt={item.judul}
                                                className="w-full h-full object-cover"
                                            />
                                            <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md text-xs font-semibold bg-[#002114] text-[#82F5C1] uppercase">
                                                {item.section}
                                            </span>
                                            {!item.aktif && (
                                                <span className="absolute top-3 right-3 px-2.5 py-1 rounded-md text-xs font-semibold bg-[#C41E1E] text-white">
                                                    Nonaktif
                                                </span>
                                            )}
                                        </div>
                                        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                                            <div>
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="text-xs font-semibold text-[#006C4A]">
                                                        {item.kategori || 'Umum'}
                                                    </span>
                                                    <span className="text-xs text-[#3F463F]">
                                                        Urutan: {item.urutan}
                                                    </span>
                                                </div>
                                                <h3 className="text-base font-bold text-[#111C2D] mt-1">
                                                    {item.judul}
                                                </h3>
                                                {item.deskripsi && (
                                                    <p className="text-xs text-[#3F463F] mt-1 line-clamp-2">
                                                        {item.deskripsi}
                                                    </p>
                                                )}
                                            </div>
                                            <div className="flex items-center gap-2 pt-2 border-t border-[#C5CEE3]">
                                                <button
                                                    type="button"
                                                    onClick={() => openEditMedia(item)}
                                                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#263147] text-white text-xs font-semibold hover:opacity-90"
                                                >
                                                    <Pencil className="w-3.5 h-3.5" />
                                                    Edit
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => deleteMedia(item.id)}
                                                    className="inline-flex items-center justify-center p-2 rounded-lg bg-[#C41E1E] text-white hover:opacity-90"
                                                    title="Hapus"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    )}

                    {/* Tab Content: Kepala Sekolah */}
                    {activeTab === 'kepsek' && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                            {kepsekMedia.length === 0 ? (
                                <div className="col-span-full bg-[#E8EEFF] border border-[#C5CEE3] rounded-3xl p-10 text-center text-[#3F463F]">
                                    Belum ada foto &amp; profil Kepala Sekolah. Klik &quot;Tambah Foto Kepsek&quot; untuk mengganti data default di Beranda dan Halaman Profil.
                                </div>
                            ) : (
                                kepsekMedia.map((item) => (
                                    <div
                                        key={item.id}
                                        className="bg-[#E8EEFF] border border-[#C5CEE3] rounded-3xl overflow-hidden flex flex-col"
                                    >
                                        <div className="aspect-[3/4] bg-[#CFD9F0] relative overflow-hidden">
                                            <img
                                                src={item.gambar_path}
                                                alt={item.judul}
                                                className="w-full h-full object-cover object-top"
                                            />
                                            <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md text-xs font-semibold bg-[#002114] text-[#82F5C1] uppercase">
                                                KEPSEK
                                            </span>
                                            {!item.aktif && (
                                                <span className="absolute top-3 right-3 px-2.5 py-1 rounded-md text-xs font-semibold bg-[#C41E1E] text-white">
                                                    Nonaktif
                                                </span>
                                            )}
                                        </div>
                                        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                                            <div>
                                                <h3 className="text-base font-bold text-[#111C2D]">
                                                    {item.judul}
                                                </h3>
                                                <p className="text-xs font-medium text-[#006C4A] mt-0.5">
                                                    {item.kategori || 'Kepala Sekolah SMPN 2 Soreang'}
                                                </p>
                                                {item.deskripsi && (
                                                    <p className="text-xs text-[#3F463F] mt-2 line-clamp-3">
                                                        {item.deskripsi}
                                                    </p>
                                                )}
                                            </div>
                                            <div className="flex items-center gap-2 pt-2 border-t border-[#C5CEE3]">
                                                <button
                                                    type="button"
                                                    onClick={() => openEditMedia(item)}
                                                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#263147] text-white text-xs font-semibold hover:opacity-90"
                                                >
                                                    <Pencil className="w-3.5 h-3.5" />
                                                    Edit
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => deleteMedia(item.id)}
                                                    className="inline-flex items-center justify-center p-2 rounded-lg bg-[#C41E1E] text-white hover:opacity-90"
                                                    title="Hapus"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    )}

                    {/* Tab Content: Guru */}
                    {activeTab === 'guru' && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                            {guru.length === 0 ? (
                                <div className="col-span-full bg-[#E8EEFF] border border-[#C5CEE3] rounded-3xl p-10 text-center text-[#3F463F]">
                                    Belum ada data guru untuk landing page. Klik "Tambah Guru" untuk menambahkan.
                                </div>
                            ) : (
                                guru.map((item) => (
                                    <div
                                        key={item.id}
                                        className="bg-[#E8EEFF] border border-[#C5CEE3] rounded-3xl overflow-hidden flex flex-col"
                                    >
                                        <div className="aspect-[3/4] bg-[#CFD9F0] relative overflow-hidden">
                                            {item.foto_path ? (
                                                <img
                                                    src={item.foto_path}
                                                    alt={item.nama}
                                                    className="w-full h-full object-cover object-top"
                                                />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center text-[#3F463F] text-xs">
                                                    Tanpa Foto
                                                </div>
                                            )}
                                            {!item.aktif && (
                                                <span className="absolute top-3 right-3 px-2.5 py-1 rounded-md text-xs font-semibold bg-[#C41E1E] text-white">
                                                    Nonaktif
                                                </span>
                                            )}
                                        </div>
                                        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                                            <div>
                                                <h3 className="text-base font-bold text-[#111C2D]">
                                                    {item.nama}
                                                </h3>
                                                <p className="text-xs font-medium text-[#006C4A] mt-0.5">
                                                    {item.jabatan_mapel}
                                                </p>
                                                <p className="text-xs text-[#3F463F] mt-1">
                                                    Urutan: {item.urutan}
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-2 pt-2 border-t border-[#C5CEE3]">
                                                <button
                                                    type="button"
                                                    onClick={() => openEditGuru(item)}
                                                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#263147] text-white text-xs font-semibold hover:opacity-90"
                                                >
                                                    <Pencil className="w-3.5 h-3.5" />
                                                    Edit
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => deleteGuru(item.id)}
                                                    className="inline-flex items-center justify-center p-2 rounded-lg bg-[#C41E1E] text-white hover:opacity-90"
                                                    title="Hapus"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    )}
            </div>

            {/* Modal Media */}
            {mediaModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="bg-[#E8EEFF] border border-[#C5CEE3] rounded-3xl max-w-lg w-full p-6 space-y-4">
                        <div className="flex items-center justify-between">
                            <h2 className="text-lg font-bold text-[#111C2D]">
                                {mediaForm.data.section === 'kepsek'
                                    ? (editingMedia ? 'Edit Foto & Profil Kepala Sekolah' : 'Tambah Foto & Profil Kepala Sekolah')
                                    : (editingMedia ? 'Edit Foto Landing Page' : 'Tambah Foto Landing Page')}
                            </h2>
                            <button
                                type="button"
                                onClick={() => setMediaModalOpen(false)}
                                className="p-1.5 rounded-lg text-[#3F463F] hover:bg-[#CFD9F0]"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <form onSubmit={submitMedia} className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-[#111C2D] mb-1">
                                        Bagian
                                    </label>
                                    <select
                                        value={mediaForm.data.section}
                                        onChange={(e) => mediaForm.setData('section', e.target.value)}
                                        className="w-full rounded-lg border border-[#C5CEE3] bg-white px-3 py-2 text-sm text-[#111C2D]"
                                    >
                                        <option value="hero">Hero / Banner</option>
                                        <option value="galeri">Galeri Fasilitas</option>
                                        <option value="kepsek">Kepala Sekolah</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[#111C2D] mb-1">
                                        {mediaForm.data.section === 'kepsek' ? 'Jabatan / NIP (Opsional)' : 'Kategori'}
                                    </label>
                                    <input
                                        type="text"
                                        value={mediaForm.data.kategori}
                                        onChange={(e) => mediaForm.setData('kategori', e.target.value)}
                                        placeholder={mediaForm.data.section === 'kepsek' ? 'Kepala Sekolah SMPN 2 Soreang' : 'Fasilitas / Kegiatan'}
                                        className="w-full rounded-lg border border-[#C5CEE3] bg-white px-3 py-2 text-sm text-[#111C2D]"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[#111C2D] mb-1">
                                    {mediaForm.data.section === 'kepsek' ? 'Nama Lengkap & Gelar Kepala Sekolah' : 'Judul'}
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={mediaForm.data.judul}
                                    onChange={(e) => mediaForm.setData('judul', e.target.value)}
                                    placeholder={mediaForm.data.section === 'kepsek' ? 'Contoh: Drs. H. Ahmad Fauzi, M.Pd.' : ''}
                                    className="w-full rounded-lg border border-[#C5CEE3] bg-white px-3 py-2 text-sm text-[#111C2D]"
                                />
                                {mediaForm.errors.judul && (
                                    <p className="text-xs text-[#C41E1E] mt-1">{mediaForm.errors.judul}</p>
                                )}
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[#111C2D] mb-1">
                                    {mediaForm.data.section === 'kepsek' ? 'Kutipan / Sambutan Singkat (Opsional)' : 'Deskripsi (Opsional)'}
                                </label>
                                <textarea
                                    rows={2}
                                    value={mediaForm.data.deskripsi}
                                    onChange={(e) => mediaForm.setData('deskripsi', e.target.value)}
                                    className="w-full rounded-lg border border-[#C5CEE3] bg-white px-3 py-2 text-sm text-[#111C2D]"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[#111C2D] mb-1">
                                    File Foto {editingMedia ? '(Kosongkan jika tidak diubah)' : '(Wajib)'}
                                </label>
                                <input
                                    type="file"
                                    accept="image/*"
                                    required={!editingMedia}
                                    onChange={(e) => mediaForm.setData('gambar', e.target.files[0])}
                                    className="w-full text-sm text-[#3F463F]"
                                />
                                {mediaForm.data.section === 'kepsek' && (
                                    <p className="text-[11px] text-[#3F463F] mt-1">
                                        Rekomendasi foto potret vertikal (rasio 3:4, kepala hingga atas perut).
                                    </p>
                                )}
                                {mediaForm.errors.gambar && (
                                    <p className="text-xs text-[#C41E1E] mt-1">{mediaForm.errors.gambar}</p>
                                )}
                            </div>

                            <div className="grid grid-cols-2 gap-4 items-center">
                                <div>
                                    <label className="block text-xs font-semibold text-[#111C2D] mb-1">
                                        Urutan
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={mediaForm.data.urutan}
                                        onChange={(e) => mediaForm.setData('urutan', Number(e.target.value))}
                                        className="w-full rounded-lg border border-[#C5CEE3] bg-white px-3 py-2 text-sm text-[#111C2D]"
                                    />
                                </div>
                                <label className="inline-flex items-center gap-2 text-sm font-medium text-[#111C2D] mt-5">
                                    <input
                                        type="checkbox"
                                        checked={mediaForm.data.aktif}
                                        onChange={(e) => mediaForm.setData('aktif', e.target.checked)}
                                        className="rounded border-[#C5CEE3]"
                                    />
                                    Tampilkan (Aktif)
                                </label>
                            </div>

                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setMediaModalOpen(false)}
                                    className="px-4 py-2 rounded-lg border border-[#C5CEE3] text-sm font-semibold text-[#111C2D]"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={mediaForm.processing}
                                    className="px-4 py-2 rounded-lg bg-[#002114] text-white text-sm font-semibold hover:bg-[#143823] disabled:opacity-50"
                                >
                                    {mediaForm.processing ? 'Menyimpan...' : 'Simpan'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal Guru */}
            {guruModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="bg-[#E8EEFF] border border-[#C5CEE3] rounded-3xl max-w-lg w-full p-6 space-y-4">
                        <div className="flex items-center justify-between">
                            <h2 className="text-lg font-bold text-[#111C2D]">
                                {editingGuru ? 'Edit Informasi Guru' : 'Tambah Informasi Guru'}
                            </h2>
                            <button
                                type="button"
                                onClick={() => setGuruModalOpen(false)}
                                className="p-1.5 rounded-lg text-[#3F463F] hover:bg-[#CFD9F0]"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <form onSubmit={submitGuru} className="space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-[#111C2D] mb-1">
                                    Nama Lengkap & Gelar
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={guruForm.data.nama}
                                    onChange={(e) => guruForm.setData('nama', e.target.value)}
                                    placeholder="Contoh: Budi Santoso, S.Pd."
                                    className="w-full rounded-lg border border-[#C5CEE3] bg-white px-3 py-2 text-sm text-[#111C2D]"
                                />
                                {guruForm.errors.nama && (
                                    <p className="text-xs text-[#C41E1E] mt-1">{guruForm.errors.nama}</p>
                                )}
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[#111C2D] mb-1">
                                    Mata Pelajaran / Jabatan
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={guruForm.data.jabatan_mapel}
                                    onChange={(e) => guruForm.setData('jabatan_mapel', e.target.value)}
                                    placeholder="Contoh: Guru Matematika"
                                    className="w-full rounded-lg border border-[#C5CEE3] bg-white px-3 py-2 text-sm text-[#111C2D]"
                                />
                                {guruForm.errors.jabatan_mapel && (
                                    <p className="text-xs text-[#C41E1E] mt-1">{guruForm.errors.jabatan_mapel}</p>
                                )}
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[#111C2D] mb-1">
                                    Foto Profil (Opsional)
                                </label>
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => guruForm.setData('foto', e.target.files[0])}
                                    className="w-full text-sm text-[#3F463F]"
                                />
                                <p className="text-[11px] text-[#3F463F] mt-1">
                                    Rekomendasi foto potret vertikal (rasio 3:4, kepala hingga atas perut).
                                </p>
                                {guruForm.errors.foto && (
                                    <p className="text-xs text-[#C41E1E] mt-1">{guruForm.errors.foto}</p>
                                )}
                            </div>

                            <div className="grid grid-cols-2 gap-4 items-center">
                                <div>
                                    <label className="block text-xs font-semibold text-[#111C2D] mb-1">
                                        Urutan
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={guruForm.data.urutan}
                                        onChange={(e) => guruForm.setData('urutan', Number(e.target.value))}
                                        className="w-full rounded-lg border border-[#C5CEE3] bg-white px-3 py-2 text-sm text-[#111C2D]"
                                    />
                                </div>
                                <label className="inline-flex items-center gap-2 text-sm font-medium text-[#111C2D] mt-5">
                                    <input
                                        type="checkbox"
                                        checked={guruForm.data.aktif}
                                        onChange={(e) => guruForm.setData('aktif', e.target.checked)}
                                        className="rounded border-[#C5CEE3]"
                                    />
                                    Tampilkan (Aktif)
                                </label>
                            </div>

                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setGuruModalOpen(false)}
                                    className="px-4 py-2 rounded-lg border border-[#C5CEE3] text-sm font-semibold text-[#111C2D]"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={guruForm.processing}
                                    className="px-4 py-2 rounded-lg bg-[#002114] text-white text-sm font-semibold hover:bg-[#143823] disabled:opacity-50"
                                >
                                    {guruForm.processing ? 'Menyimpan...' : 'Simpan'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}
