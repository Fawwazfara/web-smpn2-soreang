import PublicLayout from '@/Layouts/PublicLayout';
import ArticleImage from '@/Components/ArticleImage';
import { Link } from '@inertiajs/react';
import { useMemo } from 'react';

const FEATURED_GALLERY_PREVIEW = [
    {
        id: 'gal-1',
        title: 'Laboratorium Komputer & Riset Literasi Digital',
        category: 'Fasilitas',
        badge: 'Fasilitas Unggulan',
        caption: 'Akses jaringan internet serat optik kecepatan tinggi untuk simulasi ANBK dan riset informatika.',
        image: 'https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=1200&q=80',
        featured: true,
    },
    {
        id: 'gal-2',
        title: 'Gerakan Pramuka Gugus Depan Soreang',
        category: 'Ekstrakurikuler',
        badge: 'Ekstrakurikuler',
        caption: 'Pembentukan kedisiplinan dan kepemimpinan kepanduan siswa di medan tangguh.',
        image: 'https://images.unsplash.com/photo-1526772662000-3f88f10405ff?auto=format&fit=crop&w=800&q=80',
    },
    {
        id: 'gal-3',
        title: 'Perpustakaan Cerdas "Pustaka Asri"',
        category: 'Fasilitas',
        badge: 'Fasilitas',
        caption: 'Koleksi 12.000 buku fisik dan akses digital library yang nyaman.',
        image: 'https://images.unsplash.com/photo-1521587760476-6c12a4b040da?auto=format&fit=crop&w=800&q=80',
    },
    {
        id: 'gal-4',
        title: 'Pasanggiri Karawitan & Angklung',
        category: 'Seni & Budaya',
        badge: 'Kesenian Sunda',
        caption: 'Pelestarian tradisi musik Sunda lewat ansambel musik bambu.',
        image: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=800&q=80',
    },
];

const formatDateIndo = (dateStr) => {
    if (!dateStr) return '';
    try {
        const d = new Date(dateStr);
        return d.toLocaleDateString('id-ID', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
        });
    } catch {
        return dateStr;
    }
};

const getCategoryColor = (kategori) => {
    const colors = {
        'Prestasi Siswa': 'bg-[#82F5C1] text-[#002114] border-[#006C4A]/30',
        'Prestasi': 'bg-[#82F5C1] text-[#002114] border-[#006C4A]/30',
        'Inovasi Sekolah': 'bg-[#E8EEFF] text-[#111C2D] border-[#C5CEE3]',
        'Inovasi': 'bg-[#E8EEFF] text-[#111C2D] border-[#C5CEE3]',
        'Agenda Akademik': 'bg-[#82F5C1] text-[#002114] border-[#006C4A]/30',
        'Akademik': 'bg-[#82F5C1] text-[#002114] border-[#006C4A]/30',
        'Kesiswaan': 'bg-[#CFD9F0] text-[#111C2D] border-[#C5CEE3]',
        'Fasilitas': 'bg-[#E8EEFF] text-[#111C2D] border-[#C5CEE3]',
        'Pengumuman': 'bg-[#C41E1E] text-white border-[#C41E1E]',
        'Umum': 'bg-[#E8EEFF] text-[#111C2D] border-[#C5CEE3]',
    };
    return colors[kategori] || 'bg-[#E8EEFF] text-[#111C2D] border-[#C5CEE3]';
};

export default function Welcome({ auth, berita = [], heroMedia = [], galeriMedia = [], kepsekMedia = null, guruList = [] }) {
    const displayNews = useMemo(() => {
        return Array.isArray(berita) ? berita.slice(0, 4) : [];
    }, [berita]);

    const heroImage =
        heroMedia?.[0]?.gambar_path ||
        'https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=1000&q=80';
    const heroAlt = heroMedia?.[0]?.judul || 'Lingkungan Belajar SMP Negeri 2 Soreang';

    const principalImage =
        kepsekMedia?.gambar_path ||
        heroMedia?.[1]?.gambar_path ||
        'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=900&q=80';
    const principalName = kepsekMedia?.judul || 'Drs. H. Ahmad Fauzi, M.Pd.';
    const principalRole = kepsekMedia?.kategori || 'Kepala Sekolah SMPN 2 Soreang';
    const principalQuote =
        kepsekMedia?.deskripsi ||
        'Pendidikan Berkualitas Bermula Dari Kedisiplinan yang Berkeadaban dan Akuntabel.';

    const galleryPreview = useMemo(() => {
        if (Array.isArray(galeriMedia) && galeriMedia.length > 0) {
            return galeriMedia.slice(0, 4).map((item, idx) => ({
                id: `db-${item.id}`,
                title: item.judul,
                category: item.kategori || 'Fasilitas',
                badge: item.kategori || 'Galeri',
                caption: item.deskripsi || '',
                image: item.gambar_path,
                featured: idx === 0,
            }));
        }
        return FEATURED_GALLERY_PREVIEW;
    }, [galeriMedia]);

    const featuredNews = displayNews[0] ?? null;
    const secondaryNews = displayNews.slice(1);

    const placeholderUrl =
        'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjI1MCIgdmlld0JveD0iMCAwIDQwMCAyNTAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSI0MDAiIGhlaWdodD0iMjUwIiBmaWxsPSIjRThFRUZGIi8+CjxwYXRoIGQ9Ik0yMDAgMTI1QzIyMi4wOTEgMTI1IDI0MCAxMDcuMDkxIDI0MCA4NUMyNDAgNjIuOTA5IDIyMi4wOTEgNDUgMjAwIDQ1QzE3Ny45MDkgNDUgMTYwIDYyLjkwOSAxNjAgODVDMTYwIDEwNy4wOTEgMTc3LjkwOSAxMjUgMjAwIDEyNVoiIGZpbGw9IiNDNUNFRDMiLz4KPHBhdGggZD0iTTIwMCAxNDVDMjE2LjU2OSAxNDUgMjMwIDEzMS41NjkgMjMwIDExNUMyMzAgOTguNDMxIDIxNi41NjkgODUgMjAwIDg1QzE4My40MzEgODUgMTcwIDk4LjQzMSAxNzAgMTE1QzE3MCAxMzEuNTY5IDE4My40MzEgMTQ1IDIwMCAxNDVaIiBmaWxsPSIjQzVDRUQzIi8+Cjx0ZXh0IHg9IjIwMCIgeT0iMTg1IiBmb250LWZhbWlseT0ic2Fucy1zZXJpZiIgZm9udC1zaXplPSIxNCIgZmlsbD0iIzlDOTM5OCIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZG9taW5hbnQtYmFzZWxpbmU9Im1pZGRsZSI+U01QTiAyIFNvcmVhbmc8L3RleHQ+Cjwvc3ZnPgo=';

    return (
        <PublicLayout
            auth={auth}
            active="beranda"
            title="SMPN 2 Soreang - Berkarakter, Unggul & Berkelanjutan"
            description="Portal Resmi Informasi, Layanan Pendidikan & Presensi Digital Terpadu SMP Negeri 2 Soreang Kab. Bandung"
        >
            {/* 1. SPLIT ASYMMETRIC BENTO HERO */}
            <section className="pt-8 pb-14 sm:pt-12 sm:pb-16 px-4 sm:px-6 lg:px-8">
                <div className="max-w-7xl mx-auto rounded-[32px] bg-[#143823] border border-[#002114] p-6 sm:p-10 lg:p-12 text-white relative overflow-hidden shadow-border">
                    <div
                        className="absolute inset-0 pointer-events-none opacity-35"
                        style={{
                            backgroundImage:
                                'linear-gradient(to right, rgba(130, 245, 193, 0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(130, 245, 193, 0.08) 1px, transparent 1px)',
                            backgroundSize: '40px 40px',
                        }}
                    />

                    <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
                        {/* Left Headline + Action */}
                        <div className="lg:col-span-7">
                            <h1 className="text-3xl sm:text-5xl lg:text-[52px] font-extrabold tracking-tight leading-[1.1] text-white">
                                Mewujudkan Generasi{' '}
                                <span className="text-[#82F5C1]">Cerdas, Berkarakter</span>{' '}
                                &amp; Unggul Berkelanjutan.
                            </h1>

                            <p className="mt-5 text-sm sm:text-base text-[#E8EEFF]/85 max-w-2xl leading-relaxed">
                                Portal resmi SMP Negeri 2 Soreang Kabupaten Bandung (Akreditasi A | NPSN 20206128) yang memadukan keunggulan akademik, literasi digital, serta transparansi presensi &amp; KBM terpadu.
                            </p>

                            <div className="mt-7 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                                {auth?.user ? (
                                    <Link
                                        href={route('dashboard')}
                                        className="bg-[#82F5C1] hover:bg-white text-[#002114] font-extrabold text-sm ps-5 pe-4 py-3.5 rounded-xl transition-[transform,background-color] duration-150 ease-out motion-safe:active:scale-[0.96] inline-flex items-center justify-center gap-2"
                                    >
                                        <span>Buka Dashboard SiSADA</span>
                                        <span aria-hidden="true">&rarr;</span>
                                    </Link>
                                ) : (
                                    <Link
                                        href={route('login')}
                                        className="bg-[#82F5C1] hover:bg-white text-[#002114] font-extrabold text-sm ps-5 pe-4 py-3.5 rounded-xl transition-[transform,background-color] duration-150 ease-out motion-safe:active:scale-[0.96] inline-flex items-center justify-center gap-2"
                                    >
                                        <span>Masuk Portal Pegawai</span>
                                        <span aria-hidden="true">&rarr;</span>
                                    </Link>
                                )}

                                <Link
                                    href="/profil"
                                    className="bg-[#002114] hover:bg-[#263147] text-white font-semibold text-sm px-5 py-3.5 rounded-xl border border-[#82F5C1]/25 transition-[transform,background-color] duration-150 ease-out motion-safe:active:scale-[0.96] inline-flex items-center justify-center gap-2"
                                >
                                    <span>Profil &amp; Visi Misi</span>
                                </Link>
                            </div>

                            {/* Key Metrics Strip */}
                            <div className="mt-9 pt-6 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-4 tabular-nums">
                                <div>
                                    <div className="text-2xl font-extrabold text-white">960+</div>
                                    <div className="text-xs text-[#E8EEFF]/75 mt-0.5">Peserta Didik</div>
                                </div>
                                <div>
                                    <div className="text-2xl font-extrabold text-white">52</div>
                                    <div className="text-xs text-[#E8EEFF]/75 mt-0.5">Pendidik &amp; Staf</div>
                                </div>
                                <div>
                                    <div className="text-2xl font-extrabold text-white">100%</div>
                                    <div className="text-xs text-[#E8EEFF]/75 mt-0.5">Tingkat Kelulusan</div>
                                </div>
                                <div>
                                    <div className="text-2xl font-extrabold text-[#82F5C1]">Adiwiyata</div>
                                    <div className="text-xs text-[#E8EEFF]/75 mt-0.5">Sekolah Berbudaya</div>
                                </div>
                            </div>
                        </div>

                        {/* Right Bento Visual Stack */}
                        <div className="lg:col-span-5 space-y-3.5">
                            <div className="relative rounded-[24px] overflow-hidden border border-[#82F5C1]/20 bg-[#002114]">
                                <img
                                    src={heroImage}
                                    alt={heroAlt}
                                    className="w-full h-[250px] sm:h-[290px] object-cover ui-content-image"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-[#002114] via-[#002114]/25 to-transparent" />
                                <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3">
                                    <div>
                                        <span className="inline-flex items-center rounded-full bg-[#82F5C1] px-2.5 py-0.5 text-[11px] font-extrabold text-[#002114]">
                                            SiSADA Terpadu
                                        </span>
                                        <p className="mt-1.5 text-sm font-bold text-white">
                                            Monitoring Kehadiran &amp; Akademik Real-Time
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4 pt-3 border-t border-white/15">
                                <div>
                                    <div className="text-xs font-extrabold uppercase tracking-wider text-[#82F5C1]">
                                        Presensi Pegawai
                                    </div>
                                    <p className="mt-1 text-xs text-[#E8EEFF]/85 leading-relaxed">
                                        Kamera live &amp; validasi geofence area sekolah.
                                    </p>
                                </div>
                                <div>
                                    <div className="text-xs font-extrabold uppercase tracking-wider text-[#82F5C1]">
                                        Notifikasi Wali
                                    </div>
                                    <p className="mt-1 text-xs text-[#E8EEFF]/85 leading-relaxed">
                                        Konfirmasi sakit &amp; izin via tautan WhatsApp unik.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* 2. BENTO SAMBUTAN KEPALA SEKOLAH & PILAR */}
            <section className="py-10 sm:py-14 px-4 sm:px-6 lg:px-8">
                <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                    {/* Principal Portrait Tile */}
                    <div className="lg:col-span-5">
                        <div className="relative h-full min-h-[360px] rounded-[28px] overflow-hidden border border-[#C5CEE3] bg-[#002114]">
                            <img
                                src={principalImage}
                                alt={principalName}
                                className="w-full h-full object-cover object-top ui-content-image"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-[#002114] via-[#002114]/40 to-transparent" />
                            <div className="absolute bottom-4 left-4 right-4 p-4 rounded-2xl bg-[#002114]/90 border border-[#82F5C1]/25 text-white">
                                <p className="text-base sm:text-lg font-extrabold text-white">
                                    {principalName}
                                </p>
                                <p className="text-[#82F5C1] text-xs font-semibold mt-0.5">
                                    {principalRole}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Speech + Bento Pillars */}
                    <div className="lg:col-span-7 flex flex-col gap-5">
                        <div className="flex-1 rounded-[28px] bg-[#E8EEFF] border border-[#C5CEE3] p-6 sm:p-8 flex flex-col justify-between">
                            <div>
                                <span className="inline-flex items-center rounded-full bg-[#143823] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#82F5C1]">
                                    Sambutan Kepala Sekolah
                                </span>
                                <h2 className="mt-4 text-2xl sm:text-3xl font-extrabold text-[#111C2D] tracking-tight leading-snug">
                                    &ldquo;{principalQuote}&rdquo;
                                </h2>
                                <p className="mt-3 text-[#3F463F] text-sm sm:text-base leading-relaxed">
                                    Kami mendedikasikan sekolah ini sebagai wadah tumbuh kembang insan muda Kabupaten Bandung yang tangguh dalam sains, berakhlak mulia, serta berakar luhur pada kearifan budaya Sunda.
                                </p>
                            </div>

                            <div className="mt-6">
                                <Link
                                    href="/profil"
                                    className="inline-flex items-center gap-2 ps-5 pe-4 py-3 rounded-xl bg-[#002114] hover:bg-[#143823] text-white font-semibold text-xs tracking-wide transition-[transform,background-color] duration-150 ease-out motion-safe:active:scale-[0.96]"
                                >
                                    <span>Lihat Profil Lengkap, Visi &amp; Misi</span>
                                    <span aria-hidden="true">&rarr;</span>
                                </Link>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                            <div className="p-5 rounded-[24px] bg-[#E8EEFF] border border-[#C5CEE3] flex items-start gap-3.5">
                                <div className="w-10 h-10 rounded-full bg-[#143823] text-[#82F5C1] flex items-center justify-center flex-shrink-0">
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M5 13l4 4L19 7" />
                                    </svg>
                                </div>
                                <div>
                                    <h3 className="text-sm font-extrabold text-[#111C2D]">100% Bebas Pungli</h3>
                                    <p className="text-xs text-[#3F463F] mt-1 leading-relaxed">Pelayanan tata usaha transparan dan inklusif untuk seluruh warga sekolah.</p>
                                </div>
                            </div>

                            <div className="p-5 rounded-[24px] bg-[#143823] text-white border border-[#002114] flex items-start gap-3.5">
                                <div className="w-10 h-10 rounded-full bg-[#82F5C1] text-[#002114] flex items-center justify-center flex-shrink-0">
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                                    </svg>
                                </div>
                                <div>
                                    <h3 className="text-sm font-extrabold text-white">Sekolah Adiwiyata</h3>
                                    <p className="text-xs text-[#E8EEFF]/80 mt-1 leading-relaxed">Lingkungan belajar asri, hemat energi &amp; berkelanjutan.</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* 3. ASYMMETRIC BERITA BENTO SHOWCASE */}
            <section className="py-12 sm:py-16 bg-[#E8EEFF] border-y border-[#C5CEE3]">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
                        <div>
                            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#111C2D] tracking-tight">
                                Informasi &amp; Berita Terkini
                            </h2>
                            <p className="text-sm text-[#3F463F] mt-1">
                                Pengumuman resmi, agenda akademik, dan capaian siswa SMPN 2 Soreang.
                            </p>
                        </div>

                        <Link
                            href="/berita"
                            className="inline-flex items-center gap-2 rounded-xl bg-[#002114] text-white px-4 py-2.5 text-xs font-bold hover:bg-[#143823] transition-colors self-start"
                        >
                            <span>Arsip Berita Lengkap</span>
                            <span aria-hidden="true">&rarr;</span>
                        </Link>
                    </div>

                    {displayNews.length === 0 ? (
                        <div className="p-12 text-center bg-[#F5F8FF] rounded-[24px] border border-[#C5CEE3]">
                            <p className="text-base font-bold text-[#111C2D]">Belum ada berita saat ini.</p>
                            <p className="text-sm text-[#3F463F] mt-1">Berita terbaru akan segera dirilis oleh humas sekolah.</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                            {/* Spotlight Featured Article */}
                            {featuredNews && (
                                <article className={`${secondaryNews.length > 0 ? 'lg:col-span-6' : 'lg:col-span-12'} group rounded-[26px] border border-[#C5CEE3] bg-[#F5F8FF] hover:bg-white overflow-hidden transition-colors flex flex-col`}>
                                    <Link href="/berita" className="flex flex-col h-full">
                                        <div className="relative w-full overflow-hidden bg-[#143823]" style={{ aspectRatio: '16/10' }}>
                                            <img
                                                src={featuredNews.gambar_path || placeholderUrl}
                                                alt={featuredNews.judul}
                                                loading="lazy"
                                                className="w-full h-full object-cover object-center transition-transform duration-200 ease-out motion-safe:group-hover:scale-105 ui-content-image"
                                                onError={(e) => {
                                                    if (e.target.src !== placeholderUrl) {
                                                        e.target.src = placeholderUrl;
                                                    }
                                                }}
                                            />
                                            <div className="absolute top-3.5 left-3.5 flex items-center gap-2">
                                                <span className={`inline-flex items-center px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider border ${getCategoryColor(featuredNews.kategori)}`}>
                                                    {featuredNews.kategori || 'Umum'}
                                                </span>
                                                {featuredNews.is_pinned && (
                                                    <span className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-bold bg-[#002114] text-[#82F5C1] uppercase tracking-wider">
                                                        Disematkan
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                        <div className="p-6 flex flex-col flex-1 justify-between">
                                            <div>
                                                <time dateTime={featuredNews.tanggal} className="text-xs font-semibold text-[#006C4A]">
                                                    {formatDateIndo(featuredNews.tanggal)}
                                                </time>
                                                <h3 className="mt-2 text-xl font-extrabold text-[#111C2D] leading-snug group-hover:text-[#006C4A] transition-colors">
                                                    {featuredNews.judul}
                                                </h3>
                                                <p className="mt-2.5 text-sm text-[#3F463F] leading-relaxed line-clamp-3">
                                                    {featuredNews.ringkasan || (featuredNews.isi ? `${featuredNews.isi.substring(0, 170)}...` : 'Tidak ada ringkasan')}
                                                </p>
                                            </div>
                                            <span className="mt-5 text-xs font-bold text-[#006C4A] inline-flex items-center gap-1 group-hover:underline">
                                                Baca Selengkapnya <span aria-hidden="true">&rarr;</span>
                                            </span>
                                        </div>
                                    </Link>
                                </article>
                            )}

                            {/* Compact Side Stack */}
                            {secondaryNews.length > 0 && (
                                <div className="lg:col-span-6 flex flex-col gap-4 justify-between">
                                    {secondaryNews.map((article) => {
                                        const displayImageUrl = article.gambar_path || placeholderUrl;
                                        return (
                                            <article
                                                key={article.id}
                                                className="group rounded-[22px] border border-[#C5CEE3] bg-[#F5F8FF] hover:bg-white overflow-hidden transition-colors"
                                            >
                                                <Link href="/berita" className="grid grid-cols-1 sm:grid-cols-12 items-stretch">
                                                    <div className="sm:col-span-4 relative bg-[#143823] min-h-[130px] overflow-hidden">
                                                        <img
                                                            src={displayImageUrl}
                                                            alt={article.judul}
                                                            loading="lazy"
                                                            className="w-full h-full object-cover transition-transform duration-200 motion-safe:group-hover:scale-105 ui-content-image"
                                                            onError={(e) => {
                                                                if (e.target.src !== placeholderUrl) {
                                                                    e.target.src = placeholderUrl;
                                                                }
                                                            }}
                                                        />
                                                    </div>
                                                    <div className="sm:col-span-8 p-4 sm:p-5 flex flex-col justify-between">
                                                        <div>
                                                            <div className="flex items-center justify-between gap-2">
                                                                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${getCategoryColor(article.kategori)}`}>
                                                                    {article.kategori || 'Umum'}
                                                                </span>
                                                                <time dateTime={article.tanggal} className="text-[11px] font-semibold text-[#3F463F]">
                                                                    {formatDateIndo(article.tanggal)}
                                                                </time>
                                                            </div>
                                                            <h3 className="mt-2 text-sm sm:text-base font-extrabold text-[#111C2D] leading-snug line-clamp-2 group-hover:text-[#006C4A] transition-colors">
                                                                {article.judul}
                                                            </h3>
                                                        </div>
                                                        <p className="mt-1.5 text-xs text-[#3F463F] line-clamp-2">
                                                            {article.ringkasan || (article.isi ? `${article.isi.substring(0, 120)}...` : '')}
                                                        </p>
                                                    </div>
                                                </Link>
                                            </article>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </section>

            {/* 4. BENTO GALERI FASILITAS */}
            <section className="py-12 sm:py-16 px-4 sm:px-6 lg:px-8">
                <div className="max-w-7xl mx-auto">
                    <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
                        <div>
                            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#111C2D] tracking-tight">
                                Galeri Aktivitas &amp; Fasilitas
                            </h2>
                            <p className="text-sm text-[#3F463F] mt-1">
                                Dokumentasi pembelajaran, sarana laboratorium, dan ekstrakurikuler siswa.
                            </p>
                        </div>
                        <Link
                            href="/galeri"
                            className="inline-flex items-center gap-2 rounded-xl border border-[#C5CEE3] bg-[#E8EEFF] hover:bg-white px-4 py-2.5 text-xs font-bold text-[#111C2D] transition-colors self-start"
                        >
                            <span>Jelajahi Galeri</span>
                            <span aria-hidden="true">&rarr;</span>
                        </Link>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-5">
                        {galleryPreview.map((item, idx) => (
                            <div
                                key={item.id}
                                className={`relative rounded-[24px] overflow-hidden border border-[#C5CEE3] group bg-[#002114] ${
                                    idx === 0 ? 'lg:col-span-6 lg:row-span-2 min-h-[280px] lg:min-h-[380px]' : idx === 1 ? 'lg:col-span-6 min-h-[180px]' : 'lg:col-span-3 min-h-[180px]'
                                }`}
                            >
                                <ArticleImage
                                    src={item.image}
                                    alt={item.title}
                                    aspectRatio={idx === 0 ? '4/3' : '16/10'}
                                    showBadge
                                    badgeText={item.badge}
                                    enableLightbox
                                />
                                <div className="absolute bottom-0 inset-x-0 p-4 bg-gradient-to-t from-[#002114]/95 via-[#002114]/65 to-transparent text-white z-20 pointer-events-none">
                                    <h3 className={`${idx === 0 ? 'text-base' : 'text-xs sm:text-sm'} font-extrabold leading-snug text-white`}>
                                        {item.title}
                                    </h3>
                                    {idx === 0 && (
                                        <p className="mt-1 text-xs text-[#E8EEFF]/80 line-clamp-2">
                                            {item.caption}
                                        </p>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* 4B. PROFIL GURU & TENAGA PENDIDIK */}
            {Array.isArray(guruList) && guruList.length > 0 && (
                <section className="py-12 sm:py-16 px-4 sm:px-6 lg:px-8 bg-[#F5F8FF] border-t border-[#C5CEE3]">
                    <div className="max-w-7xl mx-auto">
                        <div className="mb-8">
                            <span className="inline-flex items-center rounded-full bg-[#82F5C1] px-3 py-1 text-[11px] font-extrabold text-[#002114]">
                                Tenaga Pendidik
                            </span>
                            <h2 className="mt-2 text-2xl font-extrabold text-[#111C2D] tracking-tight">
                                Profil Guru SMP Negeri 2 Soreang
                            </h2>
                            <p className="text-sm text-[#3F463F] mt-1">
                                Pendidik profesional dan berdedikasi dalam membimbing siswa berprestasi.
                            </p>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
                            {guruList.map((g) => (
                                <div
                                    key={g.id}
                                    className="bg-[#E8EEFF] border border-[#C5CEE3] rounded-[24px] overflow-hidden flex flex-col"
                                >
                                    <div className="aspect-[3/4] bg-[#CFD9F0] overflow-hidden">
                                        <img
                                            src={g.foto_path || placeholderUrl}
                                            alt={g.nama}
                                            className="w-full h-full object-cover object-top"
                                        />
                                    </div>
                                    <div className="p-4">
                                        <h3 className="text-sm font-extrabold text-[#111C2D] leading-snug">
                                            {g.nama}
                                        </h3>
                                        <p className="text-xs font-semibold text-[#006C4A] mt-1">
                                            {g.jabatan_mapel}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>
            )}

            {/* 5. LAYANAN TATA USAHA & KONTAK */}
            <section className="py-12 sm:py-16 bg-[#E8EEFF] border-t border-[#C5CEE3]">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-8">
                        <div>
                            <h2 className="text-2xl font-extrabold text-[#111C2D] tracking-tight">
                                Layanan Tata Usaha &amp; Informasi Publik
                            </h2>
                            <p className="text-sm text-[#3F463F] mt-1">
                                Pusat konsultasi administrasi siswa, legalisir, dan kontak resmi sekolah.
                            </p>
                        </div>
                        <Link
                            href="/kontak"
                            className="inline-flex items-center gap-2 rounded-xl bg-[#002114] hover:bg-[#143823] text-white px-5 py-3 text-xs font-bold transition-colors self-start"
                        >
                            <span>Buka Halaman Kontak</span>
                            <span aria-hidden="true">&rarr;</span>
                        </Link>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="p-5 bg-[#F5F8FF] rounded-[22px] border border-[#C5CEE3]">
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#143823] text-[#82F5C1]">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                            </div>
                            <h3 className="mt-3.5 text-sm font-extrabold text-[#111C2D]">Jam Layanan TU</h3>
                            <p className="mt-1 text-xs text-[#3F463F]">07.30 – 15.00 WIB (Senin – Jumat)</p>
                        </div>

                        <div className="p-5 bg-[#F5F8FF] rounded-[22px] border border-[#C5CEE3]">
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#006C4A] text-white">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                                </svg>
                            </div>
                            <h3 className="mt-3.5 text-sm font-extrabold text-[#111C2D]">Hotline WhatsApp</h3>
                            <p className="mt-1 text-xs font-bold text-[#006C4A] tabular-nums">+62 812-2345-6819</p>
                        </div>

                        <div className="p-5 bg-[#F5F8FF] rounded-[22px] border border-[#C5CEE3]">
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#263147] text-white">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                </svg>
                            </div>
                            <h3 className="mt-3.5 text-sm font-extrabold text-[#111C2D]">Email Resmi</h3>
                            <p className="mt-1 text-xs text-[#3F463F] font-mono">info@smpn2soreang.sch.id</p>
                        </div>

                        <div className="p-5 bg-[#F5F8FF] rounded-[22px] border border-[#C5CEE3]">
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#111C2D] text-[#82F5C1]">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                </svg>
                            </div>
                            <h3 className="mt-3.5 text-sm font-extrabold text-[#111C2D]">Lokasi Kampus</h3>
                            <p className="mt-1 text-xs text-[#3F463F]">Soreang, Kab. Bandung</p>
                        </div>
                    </div>
                </div>
            </section>
        </PublicLayout>
    );
}
