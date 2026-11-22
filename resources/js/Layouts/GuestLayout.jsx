import { Link } from '@inertiajs/react';

export default function GuestLayout({ children }) {
    return (
        <div className="min-h-screen w-full bg-[#CFD9F0] text-[#111C2D] p-4 sm:p-6 lg:p-8 flex items-center justify-center">
            <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                {/* Left Architectural Forest Showcase Panel */}
                <section className="lg:col-span-7 relative overflow-hidden rounded-[28px] bg-[#143823] text-white p-6 sm:p-9 lg:p-10 flex flex-col justify-between min-h-[260px] lg:min-h-[580px] border border-[#002114]">
                    <div
                        className="absolute inset-0 pointer-events-none opacity-35"
                        style={{
                            backgroundImage:
                                'linear-gradient(to right, rgba(130, 245, 193, 0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(130, 245, 193, 0.08) 1px, transparent 1px)',
                            backgroundSize: '36px 36px',
                        }}
                    />

                    {/* Top Bar */}
                    <div className="relative z-10 flex items-center justify-between gap-3">
                        <Link href="/" className="flex items-center gap-3 group">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#82F5C1] text-[#002114]">
                                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth="1.9" stroke="currentColor" aria-hidden="true">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 9.5L12 4l9 5.5M5 10.5v7.5m4.5-7.5v7.5m5-7.5v7.5m4.5-7.5v7.5M3.5 18.5h17M2.5 20.5h19" />
                                </svg>
                            </div>
                            <div>
                                <div className="text-sm sm:text-base font-extrabold tracking-tight text-white">
                                    SMPN 2 SOREANG
                                </div>
                                <div className="text-xs font-semibold text-[#82F5C1]">
                                    Portal Presensi SiSADA
                                </div>
                            </div>
                        </Link>

                        <Link
                            href="/"
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#002114] border border-white/15 px-3.5 py-1.5 text-xs font-semibold text-[#E8EEFF] hover:bg-[#006C4A] hover:text-white transition-colors"
                        >
                            <span aria-hidden="true">&larr;</span>
                            <span>Beranda</span>
                        </Link>
                    </div>

                    {/* Middle Editorial Statement */}
                    <div className="relative z-10 my-8 lg:my-0 max-w-xl">
                        <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight leading-[1.15] text-white">
                            Presensi Akurat, Penggantian Sesi Cepat, Laporan Real-Time.
                        </h2>
                        <p className="mt-3 text-xs sm:text-sm text-[#E8EEFF]/85 leading-relaxed max-w-lg">
                            Satu gerbang masuk berbasis NIP/NUPTK untuk Kepala Sekolah, Tata Usaha, Guru Pengajar, Tenaga Kependidikan, dan Guru Piket.
                        </p>
                    </div>

                    {/* Bottom Capabilities (Flat Divider Grid - No Nested Cards) */}
                    <div className="relative z-10 hidden sm:grid grid-cols-3 gap-5 pt-6 border-t border-white/15">
                        <div>
                            <div className="text-xs font-extrabold uppercase tracking-wider text-[#82F5C1]">
                                Kamera Live
                            </div>
                            <p className="mt-1.5 text-xs text-[#E8EEFF]/85 leading-relaxed">
                                Validasi wajah &amp; koordinat sekolah langsung.
                            </p>
                        </div>
                        <div>
                            <div className="text-xs font-extrabold uppercase tracking-wider text-[#82F5C1]">
                                Kode Piket
                            </div>
                            <p className="mt-1.5 text-xs text-[#E8EEFF]/85 leading-relaxed">
                                Buka sesi pengganti aman dengan kode 6-digit.
                            </p>
                        </div>
                        <div>
                            <div className="text-xs font-extrabold uppercase tracking-wider text-[#82F5C1]">
                                Konfirmasi Wali
                            </div>
                            <p className="mt-1.5 text-xs text-[#E8EEFF]/85 leading-relaxed">
                                Unggah bukti sakit/izin via tautan WA unik.
                            </p>
                        </div>
                    </div>
                </section>

                {/* Right Form Surface */}
                <section className="lg:col-span-5 flex flex-col justify-between rounded-[28px] bg-[#E8EEFF] border border-[#C5CEE3] p-6 sm:p-8 lg:p-9 shadow-border">
                    <div className="my-auto">{children}</div>

                    <div className="mt-8 pt-4 border-t border-[#C5CEE3] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#3F463F]">
                        <span>&copy; 2026 SiSADA SMPN 2 Soreang</span>
                        <span className="font-semibold text-[#006C4A]">Akreditasi A • NPSN 20206128</span>
                    </div>
                </section>
            </div>
        </div>
    );
}
