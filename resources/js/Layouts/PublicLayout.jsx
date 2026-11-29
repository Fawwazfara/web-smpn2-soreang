import { Head, Link } from '@inertiajs/react';
import { useState } from 'react';

export default function PublicLayout({
    children,
    auth,
    active = 'beranda',
    title = 'SMPN 2 Soreang',
    description = 'Portal Resmi Informasi, Layanan Pendidikan & Presensi Digital Terpadu SMP Negeri 2 Soreang Kab. Bandung',
}) {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    const navItems = [
        { id: 'beranda', label: 'Beranda', href: '/' },
        { id: 'profil', label: 'Profil', href: '/profil' },
        { id: 'berita', label: 'Berita', href: '/berita' },
        { id: 'galeri', label: 'Galeri', href: '/galeri' },
        { id: 'kontak', label: 'Kontak', href: '/kontak' },
    ];

    return (
        <div className="min-h-screen bg-[#CFD9F0] text-[#111C2D] font-sans selection:bg-[#006C4A] selection:text-white flex flex-col justify-between">
            <Head>
                <title>{title}</title>
                <meta name="description" content={description} />
            </Head>

            {/* FLOATING PILL NAVIGATION BAR */}
            <div className="sticky top-3 z-50 px-3 sm:px-5 lg:px-8 pt-3">
                <header className="max-w-7xl mx-auto rounded-[22px] bg-[#143823]/95 backdrop-blur-md border border-[#82F5C1]/20 shadow-border px-4 sm:px-6">
                    <div className="flex items-center justify-between h-16">
                        {/* School Logo & Title */}
                        <Link href="/" className="flex items-center gap-3 group focus:outline-none">
                            <div className="w-10 h-10 rounded-xl bg-[#82F5C1] flex items-center justify-center text-[#002114] flex-shrink-0 motion-safe:group-hover:scale-105 transition-transform duration-150 ease-out">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 14l9-5-9-5-9 5 9 5z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
                                </svg>
                            </div>
                            <div className="leading-tight">
                                <span className="block text-white font-extrabold text-sm sm:text-base tracking-tight group-hover:text-[#82F5C1] transition-colors duration-150">
                                    SMPN 2 Soreang
                                </span>
                                <span className="block text-[#82F5C1] text-[11px] font-semibold tracking-wider uppercase">
                                    Kab. Bandung
                                </span>
                            </div>
                        </Link>

                        {/* Desktop Pill Switcher Navigation */}
                        <nav
                            aria-label="Navigasi Publik"
                            className="hidden lg:flex items-center gap-1 rounded-full bg-[#002114]/80 border border-white/10 p-1 text-xs font-semibold"
                        >
                            {navItems.map((item) => {
                                const isActive = active === item.id;
                                return (
                                    <Link
                                        key={item.id}
                                        href={item.href}
                                        aria-current={isActive ? 'page' : undefined}
                                        className={`px-4 py-1.5 rounded-full transition-[background-color,color] duration-150 ease-out ${
                                            isActive
                                                ? 'bg-[#82F5C1] text-[#002114] font-extrabold'
                                                : 'text-[#E8EEFF]/85 hover:text-white hover:bg-white/10'
                                        }`}
                                    >
                                        {item.label}
                                    </Link>
                                );
                            })}
                        </nav>

                        {/* Search & Login Action */}
                        <div className="hidden sm:flex items-center gap-2.5">
                            <Link
                                href="/berita"
                                className="p-2 text-[#82F5C1] hover:text-white rounded-xl hover:bg-[#002114] transition-[transform,background-color,color] duration-150 ease-out motion-safe:active:scale-[0.96]"
                                title="Cari Berita & Informasi"
                                aria-label="Cari Berita & Informasi"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                </svg>
                            </Link>

                            {auth?.user ? (
                                <Link
                                    href={route('dashboard')}
                                    className="bg-[#82F5C1] hover:bg-white text-[#002114] ps-3.5 pe-4 py-2 rounded-xl font-extrabold text-xs tracking-wide transition-[transform,background-color] duration-150 ease-out motion-safe:active:scale-[0.96] inline-flex items-center gap-1.5"
                                >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                                    </svg>
                                    Dashboard ({auth.user.nama?.split(' ')[0]})
                                </Link>
                            ) : (
                                <Link
                                    href={route('login')}
                                    className="bg-[#E8EEFF] hover:bg-white text-[#002114] px-4 py-2 rounded-xl font-extrabold text-xs tracking-wide transition-[transform,background-color] duration-150 ease-out motion-safe:active:scale-[0.96] inline-flex items-center gap-1.5"
                                >
                                    Masuk Portal
                                </Link>
                            )}
                        </div>

                        {/* Mobile Hamburger Button */}
                        <div className="flex sm:hidden items-center gap-2">
                            {auth?.user ? (
                                <Link
                                    href={route('dashboard')}
                                    className="bg-[#82F5C1] text-[#002114] px-3 py-1.5 rounded-xl text-xs font-extrabold transition-transform duration-150 motion-safe:active:scale-[0.96]"
                                >
                                    Dashboard
                                </Link>
                            ) : (
                                <Link
                                    href={route('login')}
                                    className="bg-[#E8EEFF] text-[#002114] px-3 py-1.5 rounded-xl text-xs font-extrabold transition-transform duration-150 motion-safe:active:scale-[0.96]"
                                >
                                    Login
                                </Link>
                            )}
                            <button
                                type="button"
                                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                                className="p-2 text-[#82F5C1] hover:text-white rounded-xl focus:outline-none transition-[transform,color] duration-150 motion-safe:enabled:active:scale-[0.96]"
                                aria-label="Buka Menu"
                            >
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth="2"
                                        d={mobileMenuOpen ? 'M6 18L18 6M6 6l12 12' : 'M4 6h16M4 12h16M4 18h16'}
                                    />
                                </svg>
                            </button>
                        </div>
                    </div>

                    {/* Mobile Drawer */}
                    {mobileMenuOpen && (
                        <div className="lg:hidden border-t border-white/10 py-3 space-y-1 overscroll-contain">
                            {navItems.map((item) => {
                                const isActive = active === item.id;
                                return (
                                    <Link
                                        key={item.id}
                                        href={item.href}
                                        onClick={() => setMobileMenuOpen(false)}
                                        className={`block px-3.5 py-2 rounded-xl font-semibold text-sm transition-colors duration-150 ${
                                            isActive
                                                ? 'bg-[#82F5C1] text-[#002114] font-extrabold'
                                                : 'text-[#E8EEFF] hover:bg-white/10'
                                        }`}
                                    >
                                        {item.label}
                                    </Link>
                                );
                            })}
                        </div>
                    )}
                </header>
            </div>

            {/* MAIN CONTENT */}
            <main className="flex-1 -mt-[76px] pt-[76px]">
                {children}
            </main>

            {/* FOOTER */}
            <footer className="bg-[#002114] text-[#E8EEFF]/80 pt-14 pb-10 border-t border-[#143823]">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10">
                        {/* School Summary */}
                        <div className="lg:col-span-5 space-y-4">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-[#143823] border border-[#82F5C1]/25 flex items-center justify-center text-[#82F5C1]">
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 14l9-5-9-5-9 5 9 5z" />
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
                                    </svg>
                                </div>
                                <div>
                                    <p className="text-white font-extrabold text-base">SMP Negeri 2 Soreang</p>
                                    <p className="text-[#82F5C1] text-xs font-medium">Pendidikan Karakter &amp; Integritas Digital</p>
                                </div>
                            </div>
                            <p className="text-xs sm:text-sm text-[#E8EEFF]/75 leading-relaxed max-w-sm">
                                Membina generasi pelajar yang berakhlak mulia, cakap dalam teknologi, berakar pada kearifan budaya lokal, serta siap menyongsong masa depan gemilang.
                            </p>
                            <div className="flex items-center gap-2 pt-1">
                                <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#143823] text-[#82F5C1] border border-[#82F5C1]/20 tabular-nums">
                                    NPSN: 20206128
                                </span>
                                <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#143823] text-[#82F5C1] border border-[#82F5C1]/20">
                                    Akreditasi A
                                </span>
                            </div>
                        </div>

                        {/* Quick Navigation Links */}
                        <div className="lg:col-span-3 space-y-3">
                            <p className="text-xs font-bold text-white uppercase tracking-wider">
                                Menu Utama
                            </p>
                            <ul className="space-y-2 text-xs text-[#E8EEFF]/80">
                                <li>
                                    <Link href="/" className="hover:text-[#82F5C1] transition-colors duration-150">Beranda Utama</Link>
                                </li>
                                <li>
                                    <Link href="/profil" className="hover:text-[#82F5C1] transition-colors duration-150">Profil &amp; Visi Misi</Link>
                                </li>
                                <li>
                                    <Link href="/berita" className="hover:text-[#82F5C1] transition-colors duration-150">Pusat Berita &amp; Pengumuman</Link>
                                </li>
                                <li>
                                    <Link href="/galeri" className="hover:text-[#82F5C1] transition-colors duration-150">Galeri Kegiatan Sekolah</Link>
                                </li>
                                <li>
                                    <Link href="/kontak" className="hover:text-[#82F5C1] transition-colors duration-150">Kontak &amp; Layanan TU</Link>
                                </li>
                            </ul>
                        </div>

                        {/* Contact & Hours */}
                        <div className="lg:col-span-4 space-y-3">
                            <p className="text-xs font-bold text-white uppercase tracking-wider">
                                Alamat &amp; Kontak Resmi
                            </p>
                            <div className="space-y-2 text-xs text-[#E8EEFF]/80 leading-relaxed">
                                <p className="flex items-start gap-2">
                                    <svg className="w-4 h-4 text-[#82F5C1] flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                    </svg>
                                    <span>Jl. Soreang Raya No. 42, Soreang, Kec. Soreang, Kab. Bandung, Jawa Barat 40911</span>
                                </p>
                                <p className="flex items-center gap-2 tabular-nums">
                                    <svg className="w-4 h-4 text-[#82F5C1] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                                    </svg>
                                    <span>Hotline: +62 812-2345-6819</span>
                                </p>
                                <p className="flex items-center gap-2">
                                    <svg className="w-4 h-4 text-[#82F5C1] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                    </svg>
                                    <span className="font-mono">info@smpn2soreang.sch.id</span>
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Bottom Disclaimer */}
                    <div className="mt-10 pt-6 border-t border-[#143823] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#E8EEFF]/65">
                        <p>&copy; {new Date().getFullYear()} SMP Negeri 2 Soreang. Hak Cipta Dilindungi Undang-Undang.</p>
                        <p className="flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-[#82F5C1]" />
                            <span>SiSADA Portal V2.0</span>
                        </p>
                    </div>
                </div>
            </footer>
        </div>
    );
}
