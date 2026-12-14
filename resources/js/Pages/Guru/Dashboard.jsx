import { CetakJadwalModal, PrintJadwalSection } from '@/Components/GuruSchedulePrint';
import Modal from '@/Components/Modal';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { BookOpen, CalendarDays, CheckCircle2, ClipboardCheck, Clock, Eye, KeyRound, Lock, MessageCircle, Printer, ShieldCheck, UserCheck, Users } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

export default function Dashboard({
    piketHariIni = [],
    sesiHariIni = [],
    jadwalMingguan = {},
    hariIniIso = 1,
    waliKelasList = [],
    jadwalPiketSaya = [],
    isTugasPiketHariIni = false,
    tahunAjaranAktif = null,
    absenHariIni = null,
    aturanJam = {},
    logPekanIni = [],
    ringkasanBulanIni = null,
    flashStatus = null,
}) {
    const { auth, flash, errors = {} } = usePage().props;
    const user = auth.user;

    const sekolah = aturanJam.sekolah ?? {
        latitude: -7.02614,
        longitude: 107.51928,
    };
    const [now, setNow] = useState(() => new Date());
    const [showPiketModal, setShowPiketModal] = useState(false);
    const [showPrintModal, setShowPrintModal] = useState(false);
    const [printMode, setPrintMode] = useState('hariIni');
    const [generatingSesi, setGeneratingSesi] = useState(null);
    const [activeKodeModal, setActiveKodeModal] = useState(null);
    const [copied, setCopied] = useState(false);
    const [replacementToast, setReplacementToast] = useState(null);
    const [cameraActive, setCameraActive] = useState(false);
    const [cameraLoading, setCameraLoading] = useState(false);
    const [cameraNote, setCameraNote] = useState(null);
    const [capturedPreview, setCapturedPreview] = useState(null);
    const [submittingMode, setSubmittingMode] = useState(null);
    const [geoCoords, setGeoCoords] = useState({
        detected: false,
        lat: sekolah.latitude,
        lng: sekolah.longitude,
        accuracy: null,
    });

    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const streamRef = useRef(null);
    const previousReplacedIds = useRef(new Set());

    // 1. Inisialisasi previous replaced IDs
    useEffect(() => {
        sesiHariIni.forEach((s) => {
            if (s.guru_pengganti || s.status === 'digantikan') {
                previousReplacedIds.current.add(s.id);
            }
        });
    }, []);

    // 2. Deteksi perubahan sesi yang baru saja digantikan saat polling data
    useEffect(() => {
        sesiHariIni.forEach((s) => {
            const isNowReplaced = Boolean(s.guru_pengganti || s.status === 'digantikan');
            if (isNowReplaced && !previousReplacedIds.current.has(s.id)) {
                previousReplacedIds.current.add(s.id);

                // Jika modal kode aktif sedang terbuka untuk sesi ini, tutup
                if (activeKodeModal?.sesi_id === s.id) {
                    setActiveKodeModal(null);
                }

                // Munculkan notifikasi toast
                setReplacementToast({
                    mapel: s.mapel?.nama,
                    kelas: s.kelas?.nama,
                    piketNama: s.guru_pengganti?.nama || 'Guru Piket',
                });
            }
        });
    }, [sesiHariIni]);

    // 3. Polling status penggantian (PRD Bagian 3 poin 6)
    // Berjalan jika ada sesi hari ini yang belum digantikan (lebih cepat saat kode aktif)
    const hasPendingReplacement = sesiHariIni.some(
        (s) => s.active_kode && !s.guru_pengganti && s.status !== 'digantikan'
    );
    const hasUnreplacedSession = sesiHariIni.some(
        (s) => !s.guru_pengganti && s.status !== 'digantikan' && s.status_waktu !== 'selesai'
    );

    const { orderedSesiHariIni, sesiCounts } = useMemo(() => {
        const getPriority = (s) => {
            const w = s.status_waktu ?? 'belum_mulai';
            if (w === 'sedang_berlangsung') return s.sudah_diabsen ? 1 : 0;
            if (w === 'belum_mulai') return 2;
            return 3;
        };

        const sorted = [...sesiHariIni].sort((a, b) => getPriority(a) - getPriority(b));
        const counts = sesiHariIni.reduce(
            (acc, s) => {
                const w = s.status_waktu ?? 'belum_mulai';
                if (w === 'sedang_berlangsung') acc.berlangsung += 1;
                else if (w === 'belum_mulai') acc.belum += 1;
                else acc.selesai += 1;
                if (s.sudah_diabsen) acc.sudahDiabsen += 1;
                return acc;
            },
            { berlangsung: 0, belum: 0, selesai: 0, sudahDiabsen: 0 }
        );

        return { orderedSesiHariIni: sorted, sesiCounts: counts };
    }, [sesiHariIni]);

    useEffect(() => {
        if (!hasUnreplacedSession) return;

        const intervalMs = hasPendingReplacement ? 5000 : 10000;
        const pollTimer = setInterval(() => {
            router.reload({
                only: ['sesiHariIni'],
                preserveScroll: true,
                preserveState: true,
            });
        }, intervalMs);

        return () => clearInterval(pollTimer);
    }, [hasPendingReplacement, hasUnreplacedSession]);

    // 4. Hitung sisa masa berlaku kode (countdown helper)
    const getRemainingTime = (isoExpiry) => {
        if (!isoExpiry) return null;
        const diff = new Date(isoExpiry) - now;
        if (diff <= 0) return 'Kadaluarsa';
        const totalMinutes = Math.floor(diff / 60000);
        const hours = Math.floor(totalMinutes / 60);
        const minutes = totalMinutes % 60;
        const seconds = Math.floor((diff % 60000) / 1000);
        if (hours > 0) {
            return `${hours}j ${minutes}m`;
        }
        return `${minutes}m ${seconds}d`;
    };

    useEffect(() => {
        if (flash?.generated_kode) {
            setActiveKodeModal(flash.generated_kode);
        }
    }, [flash]);

    const handleOpenExistingKode = (sesi) => {
        if (!sesi?.active_kode) return;
        setActiveKodeModal({
            sesi_id: sesi.id,
            kode: sesi.active_kode.kode,
            berlaku_sampai: sesi.active_kode.berlaku_sampai,
            kelas: sesi.kelas?.nama,
            mapel: sesi.mapel?.nama,
            jam_ke: sesi.jam_pelajaran?.jam_ke,
        });
    };

    const handleGenerateKode = (sesi) => {
        setGeneratingSesi(sesi.id);
        router.post(
            route('sesi.generate-kode', sesi.id),
            {},
            {
                preserveScroll: true,
                onSuccess: (page) => {
                    setGeneratingSesi(null);
                    if (page.props.flash?.generated_kode) {
                        setActiveKodeModal(page.props.flash.generated_kode);
                        return;
                    }
                    const updatedSesi = (page.props.sesiHariIni || []).find((s) => s.id === sesi.id);
                    if (updatedSesi?.active_kode) {
                        setActiveKodeModal({
                            sesi_id: updatedSesi.id,
                            kode: updatedSesi.active_kode.kode,
                            berlaku_sampai: updatedSesi.active_kode.berlaku_sampai,
                            kelas: updatedSesi.kelas?.nama,
                            mapel: updatedSesi.mapel?.nama,
                            jam_ke: updatedSesi.jam_pelajaran?.jam_ke,
                        });
                    }
                },
                onError: () => {
                    setGeneratingSesi(null);
                },
            }
        );
    };

    const handleCopyKode = (kode) => {
        if (navigator?.clipboard?.writeText) {
            navigator.clipboard.writeText(kode);
            setCopied(true);
            setTimeout(() => setCopied(false), 2500);
        }
    };

    const serverOffsetMs = useMemo(() => {
        if (!aturanJam.server_now_iso) return 0;
        const parsed = Date.parse(aturanJam.server_now_iso);
        return Number.isNaN(parsed) ? 0 : parsed - Date.now();
    }, [aturanJam.server_now_iso]);

    const stopCamera = useCallback(() => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach((track) => track.stop());
            streamRef.current = null;
        }
        setCameraActive(false);
    }, []);

    useEffect(() => {
        const timer = setInterval(() => setNow(new Date()), 1000);
        return () => {
            clearInterval(timer);
            stopCamera();
        };
    }, [stopCamera]);

    useEffect(() => {
        if (typeof navigator === 'undefined' || !navigator.geolocation) {
            return;
        }

        navigator.geolocation.getCurrentPosition(
            (pos) => {
                setGeoCoords({
                    detected: true,
                    lat: Number(pos.coords.latitude.toFixed(5)),
                    lng: Number(pos.coords.longitude.toFixed(5)),
                    accuracy: Math.max(1, Math.round(pos.coords.accuracy || 5)),
                });
            },
            () => {},
            { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
        );
    }, []);

    useEffect(() => {
        if (videoRef.current && streamRef.current && videoRef.current.srcObject !== streamRef.current) {
            videoRef.current.srcObject = streamRef.current;
            videoRef.current.play().catch(() => {});
        }
    }, [cameraActive]);

    const startLiveCamera = useCallback(async () => {
        if (!navigator?.mediaDevices?.getUserMedia) {
            setCameraNote('Perangkat atau browser belum mengizinkan akses kamera live.');
            return false;
        }

        setCameraLoading(true);
        setCameraNote(null);

        try {
            if (streamRef.current) {
                streamRef.current.getTracks().forEach((t) => t.stop());
            }

            let stream;
            try {
                stream = await navigator.mediaDevices.getUserMedia({
                    video: {
                        facingMode: 'user',
                        width: { ideal: 1280 },
                        height: { ideal: 720 },
                    },
                    audio: false,
                });
            } catch {
                stream = await navigator.mediaDevices.getUserMedia({
                    video: true,
                    audio: false,
                });
            }

            streamRef.current = stream;
            setCapturedPreview(null);
            setCameraActive(true);
            setCameraLoading(false);

            requestAnimationFrame(() => {
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                    videoRef.current.play().catch(() => {});
                }
            });

            return true;
        } catch {
            setCameraLoading(false);
            setCameraActive(false);
            setCameraNote('Izin akses kamera ditolak atau perangkat kamera tidak ditemukan.');
            return false;
        }
    }, []);

    const handleCaptureAndSubmit = async (mode) => {
        setCameraNote(null);

        if (!cameraActive || !streamRef.current || !videoRef.current) {
            const opened = await startLiveCamera();
            if (opened) {
                setCameraNote('Kamera aktif. Klik tombol sekali lagi untuk mengambil foto & menyimpan presensi.');
            }
            return;
        }

        setSubmittingMode(mode);

        const video = videoRef.current;
        const canvas = canvasRef.current;

        if (!canvas || video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
            setSubmittingMode(null);
            setCameraNote('Sensor kamera sedang memuat gambar, tunggu 1 detik lalu tekan kembali.');
            return;
        }

        const maxWidth = 960;
        const scale = Math.min(1, maxWidth / video.videoWidth);
        const targetWidth = Math.round(video.videoWidth * scale);
        const targetHeight = Math.round(video.videoHeight * scale);

        canvas.width = targetWidth;
        canvas.height = targetHeight;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
            setSubmittingMode(null);
            setCameraNote('Gagal memproses kanvas kamera pada browser ini.');
            return;
        }

        ctx.save();
        ctx.translate(targetWidth, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(video, 0, 0, targetWidth, targetHeight);
        ctx.restore();

        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        const waktuAmbilIso = new Date(Date.now() + serverOffsetMs).toISOString();

        setCapturedPreview(dataUrl);

        const targetRoute =
            mode === 'pulang' ? route('absen-harian.pulang') : route('absen-harian.store');

        const payload = {
            foto_capture: dataUrl,
            waktu_ambil: waktuAmbilIso,
            sumber: 'live',
            redirect_to: 'dashboard',
        };

        if (geoCoords.detected) {
            payload.latitude = geoCoords.lat;
            payload.longitude = geoCoords.lng;
            payload.akurasi_meter = geoCoords.accuracy;
        }

        router.post(targetRoute, payload, {
            preserveScroll: true,
            onSuccess: () => {
                setSubmittingMode(null);
                stopCamera();
            },
            onError: () => {
                setSubmittingMode(null);
                setCapturedPreview(null);
            },
            onFinish: () => {
                setSubmittingMode(null);
            },
        });
    };

    const wibTimeStr = useMemo(() => {
        return new Intl.DateTimeFormat('id-ID', {
            timeZone: aturanJam.timezone || 'Asia/Jakarta',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false,
        })
            .format(now)
            .replace(/\./g, ':');
    }, [now, aturanJam.timezone]);

    const [wibHour = '00', wibMin = '00'] = wibTimeStr.split(':');
    const hourNum = Number(wibHour);

    const sundaGreeting =
        hourNum < 11
            ? 'Wilujeng Enjing'
            : hourNum < 15
              ? 'Wilujeng Siang'
              : hourNum < 18
                ? 'Wilujeng Sonten'
                : 'Wilujeng Wengi';

    const formattedFullDate = now.toLocaleDateString('id-ID', {
        timeZone: aturanJam.timezone || 'Asia/Jakarta',
        weekday: 'long',
        day: '2-digit',
        month: 'long',
        year: 'numeric',
    });

    const formattedShortDate = now.toLocaleDateString('id-ID', {
        timeZone: aturanJam.timezone || 'Asia/Jakarta',
        weekday: 'long',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });

    const batasMasuk = aturanJam.batas_tepat_waktu || '08:30';
    const jamPulang = aturanJam.jam_pulang || '15:30';

    const deadlineStatus = useMemo(() => {
        if (absenHariIni) {
            const tepat = absenHariIni.status === 'tepat waktu';
            return {
                badgeText: tepat
                    ? `Hadir ${absenHariIni.jam_masuk} | Tepat Waktu`
                    : `Hadir ${absenHariIni.jam_masuk} | Terlambat`,
                isAlert: !tepat,
                isSuccess: tepat,
            };
        }

        const [bH, bM] = batasMasuk.split(':').map(Number);
        const nowTotalMin = Number(wibHour) * 60 + Number(wibMin);
        const batasTotalMin = bH * 60 + bM;
        const diff = batasTotalMin - nowTotalMin;

        if (diff > 0) {
            return {
                badgeText:
                    diff >= 60
                        ? `Tersisa ${Math.floor(diff / 60)} Jam ${diff % 60} Menit`
                        : `Tersisa ${diff} Menit`,
                isAlert: false,
                isSuccess: false,
            };
        }

        if (diff === 0) {
            return {
                badgeText: 'Menit Terakhir Toleransi',
                isAlert: false,
                isSuccess: false,
            };
        }

        return {
            badgeText: `Lewat ${Math.abs(diff)} Menit`,
            isAlert: true,
            isSuccess: false,
        };
    }, [absenHariIni, batasMasuk, wibHour, wibMin]);

    const bisaPulang = useMemo(() => {
        return Boolean(absenHariIni && !absenHariIni.jam_pulang);
    }, [absenHariIni]);

    const jenisLabel = 'Guru Pengajar';

    const serverError =
        errors.absen ||
        errors.foto_capture ||
        errors.waktu_ambil ||
        errors.sumber ||
        null;

    const pctBulanIni = ringkasanBulanIni?.persentase_kehadiran ?? '100.0';
    const bulanLabel = ringkasanBulanIni?.bulan_label ?? 'Bulan Ini';
    const hadirTepatBulanIni = ringkasanBulanIni?.hadir_tepat_waktu ?? 0;
    const hariKerjaBulanIni = ringkasanBulanIni?.hari_kerja_efektif ?? 1;
    const terlambatBulanIni = ringkasanBulanIni?.terlambat ?? 0;

    return (
        <AuthenticatedLayout>
            <Head title="Dashboard Guru - SiSADA" />

            <div className="flex flex-col gap-6">
                {/* Print-Only Official Schedule Header & Table (Hari Ini / Mingguan per Hari) */}
                <PrintJadwalSection
                    mode={printMode}
                    user={user}
                    tahunAjaranAktif={tahunAjaranAktif}
                    jadwalHariIni={sesiHariIni}
                    jadwalMingguan={jadwalMingguan}
                    hariIniIso={hariIniIso}
                    tanggalLabel={formattedFullDate}
                />

                {/* 1. Greetings Card */}
                <div className="rounded-[24px] bg-[#143823] border border-[#002114] p-6 text-white shadow-border print:hidden">
                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
                        <div>
                            <span className="inline-flex items-center rounded-md border border-[#82F5C1]/25 bg-[#002114] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#82F5C1]">
                                {tahunAjaranAktif
                                    ? `T.A. ${tahunAjaranAktif.nama} ${tahunAjaranAktif.semester}`
                                    : 'T.A. 2025/2026 GANJIL'}
                            </span>
                            <h1 className="mt-2.5 text-xl sm:text-2xl font-extrabold tracking-tight text-white">
                                {sundaGreeting}, {user.nama}!
                            </h1>
                            <p className="mt-1 text-xs text-[#E8EEFF]/80">
                                {jenisLabel} | NIP: {user.username} | Unit Penugasan: Wilayah Soreang
                            </p>
                            {(waliKelasList.length > 0 || jadwalPiketSaya.length > 0) && (
                                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                                    {waliKelasList.map((wk) => (
                                        <Link
                                            key={wk.id}
                                            href={route('guru.wali-kelas.index', { kelas_id: wk.id })}
                                            className="inline-flex items-center gap-1.5 rounded-full bg-[#82F5C1] hover:bg-white px-3 py-0.5 text-[11px] font-bold text-[#002114] transition"
                                        >
                                            <Users className="w-3.5 h-3.5 shrink-0" />
                                            Wali Kelas {wk.nama} →
                                        </Link>
                                    ))}
                                    {jadwalPiketSaya.map((p) => (
                                        <span
                                            key={p.id}
                                            className="inline-flex items-center gap-1.5 rounded-full border border-[#82F5C1]/40 bg-[#002114]/70 px-3 py-0.5 text-[11px] font-bold text-[#82F5C1]"
                                        >
                                            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                                            Jadwal Piket: {p.hari_label} ({p.sesi_label})
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Live Clock Box */}
                        <div className="flex items-center gap-3.5 rounded-xl border border-white/15 bg-[#002114]/70 px-4 py-3 self-start lg:self-auto">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#006C4A] text-[#82F5C1]">
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth="1.9" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                            </div>
                            <div>
                                <div className="flex items-baseline gap-1.5">
                                    <span className="font-mono text-lg font-extrabold tracking-tight text-white tabular-nums">
                                        {wibTimeStr}
                                    </span>
                                    <span className="text-[10.5px] font-bold text-[#82F5C1]">WIB</span>
                                </div>
                                <p className="text-[11px] text-[#E8EEFF]/75">{formattedFullDate}</p>
                            </div>
                        </div>
                    </div>

                    {/* Hero Footer Strip */}
                    <div className="mt-5 pt-3.5 border-t border-white/10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <div className="flex items-center gap-2.5 text-xs text-[#E8EEFF]/90">
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#82F5C1] text-[#002114]">
                                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" strokeWidth="2.2" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 10.5a2.25 2.25 0 100-4.5 2.25 2.25 0 000 4.5z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 19.5s6-5.25 6-10.125a6 6 0 10-12 0C6 14.25 12 19.5 12 19.5z" />
                                </svg>
                            </span>
                            <span>
                                <strong className="text-[#82F5C1]">Status Presensi Hari Ini:</strong>{' '}
                                {absenHariIni
                                    ? `Tercatat pukul ${absenHariIni.jam_masuk}${
                                          absenHariIni.jam_pulang
                                              ? ` | Pulang ${absenHariIni.jam_pulang}${absenHariIni.is_psw ? ' (PSW)' : ''}`
                                              : ''
                                      }`
                                    : `Belum presensi (Batas tepat waktu ${batasMasuk} WIB)`}
                            </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <Link
                                href={route('absen-harian.index')}
                                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#82F5C1]/25 bg-[#006C4A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#002114] transition-[transform,background-color] duration-150 ease-out motion-safe:active:scale-[0.96] whitespace-nowrap"
                            >
                                Presensi Mandiri
                            </Link>
                            <button
                                type="button"
                                onClick={() => setShowPiketModal(true)}
                                className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/10 ps-3 pe-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20 transition-[transform,background-color] duration-150 ease-out motion-safe:enabled:active:scale-[0.96] whitespace-nowrap"
                            >
                                <ShieldCheck className="w-4 h-4 shrink-0 text-[#82F5C1]" />
                                <span>Guru Piket Hari Ini</span>
                                {piketHariIni.length > 0 && (
                                    <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[#82F5C1] text-[#002114] text-[10px] font-bold tabular-nums">
                                        {piketHariIni.length}
                                    </span>
                                )}
                            </button>
                        </div>
                    </div>
                </div>

                {/* Banner Tugas Piket Hari Ini (jika guru terjadwal piket hari ini) */}
                {isTugasPiketHariIni && (
                    <div className="rounded-[24px] border border-[#006C4A] bg-[#E8EEFF] p-4 sm:p-5 shadow-border flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
                        <div className="flex items-start gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#143823] text-[#82F5C1]">
                                <ShieldCheck className="w-5 h-5" />
                            </div>
                            <div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#82F5C1] px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-[#002114]">
                                        <span className="h-1.5 w-1.5 rounded-full bg-[#006C4A] motion-safe:animate-ping" />
                                        Tugas Piket Hari Ini
                                    </span>
                                    <h2 className="text-sm sm:text-base font-extrabold text-[#111C2D]">
                                        Anda Terjadwal Sebagai Guru Piket
                                    </h2>
                                </div>
                                <p className="text-xs text-[#3F463F] mt-1">
                                    Buka Panel Guru Piket untuk menerima kode pengganti dari guru yang berhalangan dan mengabsen kelas pengganti.
                                </p>
                            </div>
                        </div>
                        <Link
                            href={route('piket.dashboard')}
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#002114] hover:bg-[#143823] text-white px-4 py-2.5 text-xs font-bold shadow-border transition shrink-0"
                        >
                            <KeyRound className="w-4 h-4 text-[#82F5C1]" />
                            <span>Buka Panel Guru Piket</span>
                        </Link>
                    </div>
                )}

                {/* 2. Jadwal Mengajar Hari Ini (Terpadu dengan KBM Aktif) */}
                <div className="rounded-[24px] border border-[#C5CEE3] bg-[#E8EEFF] p-5 sm:p-6 shadow-border print:hidden">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                        <div className="flex items-center gap-2.5">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#143823] text-[#82F5C1]">
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth="1.9" stroke="currentColor">
                                    <rect x="3.5" y="4.5" width="17" height="16" rx="2" />
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M8 3v3m8-3v3M3.5 9.5h17" />
                                </svg>
                            </span>
                            <div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <h2 className="text-base font-bold text-[#111C2D]">
                                        Jadwal Sesi Mengajar Hari Ini
                                    </h2>
                                    {sesiCounts.berlangsung > 0 && (
                                        <span className="inline-flex items-center gap-1 rounded-full bg-[#82F5C1] px-2.5 py-0.5 text-[10px] font-bold text-[#002114]">
                                            <span className="h-1.5 w-1.5 rounded-full bg-[#006C4A] motion-safe:animate-pulse" />
                                            {sesiCounts.berlangsung} Bisa Absen
                                        </span>
                                    )}
                                    {sesiCounts.belum > 0 && (
                                        <span className="inline-flex items-center gap-1 rounded-full border border-[#C5CEE3] bg-[#F5F8FF] px-2.5 py-0.5 text-[10px] font-bold text-[#111C2D]">
                                            {sesiCounts.belum} Belum Jamnya
                                        </span>
                                    )}
                                    {sesiCounts.selesai > 0 && (
                                        <span className="inline-flex items-center gap-1 rounded-full border border-[#C5CEE3] bg-[#DFE6F7] px-2.5 py-0.5 text-[10px] font-bold text-[#3F463F]">
                                            {sesiCounts.selesai} Selesai
                                        </span>
                                    )}
                                    {hasPendingReplacement && (
                                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#82F5C1]/50 px-2.5 py-0.5 text-[10px] font-bold text-[#002114]">
                                            <span className="h-1.5 w-1.5 rounded-full bg-[#006C4A] motion-safe:animate-ping" />
                                            Polling Status Pengganti
                                        </span>
                                    )}
                                </div>
                                <p className="text-[11px] font-medium text-[#3F463F]">
                                    {formattedShortDate} |{' '}
                                    <span className="font-bold text-[#006C4A] tabular-nums">
                                        Total: {sesiHariIni.length} Sesi Terjadwal
                                    </span>
                                </p>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={() => setShowPrintModal(true)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#C5CEE3] bg-[#F5F8FF] px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-[#143823] hover:bg-white transition shrink-0"
                        >
                            <Printer className="w-4 h-4 shrink-0 text-[#006C4A]" />
                            <span>Cetak Jadwal</span>
                        </button>
                    </div>

                    {flash?.error && (
                        <div className="mb-4 rounded-xl border border-rose-200 bg-[#FFF5F5] p-3 text-xs font-semibold text-[#DC2626]">
                            {flash.error}
                        </div>
                    )}
                    {flash?.success && (
                        <div className="mb-4 rounded-xl border border-[#CBE9DA] bg-[#EDF6F1] p-3 text-xs font-semibold text-[#0F382A]">
                            {flash.success}
                        </div>
                    )}

                    <div className="space-y-3">
                        {orderedSesiHariIni.length === 0 ? (
                            <div className="rounded-xl border border-dashed border-[#DCE5E1] bg-[#F8FAF9] p-6 text-center text-xs text-slate-500">
                                Tidak ada jadwal sesi mengajar aktif untuk Anda pada hari ini.
                            </div>
                        ) : (
                            orderedSesiHariIni.map((sesi) => {
                                const jamMulai = sesi.jam_pelajaran?.mulai ? sesi.jam_pelajaran.mulai.slice(0, 5) : '-';
                                const jamSelesai = sesi.jam_pelajaran?.selesai ? sesi.jam_pelajaran.selesai.slice(0, 5) : '-';
                                const isReplaced = sesi.guru_pengganti !== null || sesi.status === 'digantikan';
                                const statusWaktu = sesi.status_waktu ?? 'belum_mulai';
                                const isOngoing = statusWaktu === 'sedang_berlangsung';
                                const isUpcoming = statusWaktu === 'belum_mulai';
                                const isEnded = statusWaktu === 'selesai' || ['selesai', 'dibatalkan', 'libur'].includes(sesi.status);
                                const sudahDiabsen = Boolean(sesi.sudah_diabsen);

                                const cardStyle = isOngoing
                                    ? 'border-2 border-[#006C4A] bg-white shadow-sm'
                                    : isUpcoming
                                        ? 'border border-[#C5CEE3] bg-[#F5F8FF] hover:border-[#006C4A]'
                                        : 'border border-[#C5CEE3]/80 bg-[#E8EEFF]/70 opacity-85';

                                const jamBadgeStyle = isOngoing
                                    ? 'bg-[#006C4A] text-white'
                                    : isUpcoming
                                        ? 'bg-[#0D3124] text-white'
                                        : 'bg-[#263147]/80 text-[#E8EEFF]';

                                return (
                                    <div
                                        key={sesi.id}
                                        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl p-3.5 transition-colors duration-150 ${cardStyle}`}
                                    >
                                        <div className="flex items-center gap-3.5 min-w-0">
                                            <div className={`flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl leading-none ${jamBadgeStyle}`}>
                                                <span className="text-[8.5px] font-bold uppercase tracking-wider text-[#9BF6C8]">
                                                    JAM
                                                </span>
                                                <span className="mt-0.5 text-xs font-extrabold">
                                                    {sesi.jumlah_jam > 1 ? `${sesi.jam_ke_mulai}–${sesi.jam_ke_selesai}` : (sesi.jam_pelajaran?.jam_ke ?? '-')}
                                                </span>
                                            </div>
                                            <div className="min-w-0">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="text-xs sm:text-[13.5px] font-bold text-[#111C2D]">
                                                        {sesi.mapel?.nama ?? 'Mata Pelajaran'} | Kelas {sesi.kelas?.nama ?? '-'}
                                                    </span>
                                                    {sesi.jumlah_jam > 1 && (
                                                        <span className="rounded-md bg-[#E8EEFF] border border-[#C5CEE3] px-2 py-0.5 text-[10px] font-bold text-[#143823]">
                                                            {sesi.jumlah_jam} JP
                                                        </span>
                                                    )}
                                                    {isOngoing && sudahDiabsen ? (
                                                        <span className="inline-flex items-center gap-1 rounded-full bg-[#E5F6ED] border border-[#006C4A]/30 px-2.5 py-0.5 text-[10px] font-bold text-[#006C4A]">
                                                            <CheckCircle2 className="w-3 h-3 shrink-0" />
                                                            Sudah Diabsen • Bisa Edit
                                                        </span>
                                                    ) : isOngoing ? (
                                                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#82F5C1] border border-[#006C4A]/30 px-2.5 py-0.5 text-[10px] font-bold text-[#002114]">
                                                            <span className="h-1.5 w-1.5 rounded-full bg-[#006C4A] motion-safe:animate-pulse" />
                                                            Sedang Berlangsung • Bisa Absen
                                                        </span>
                                                    ) : isUpcoming ? (
                                                        <span className="inline-flex items-center gap-1 rounded-full bg-[#E8EEFF] border border-[#C5CEE3] px-2.5 py-0.5 text-[10px] font-bold text-[#111C2D]">
                                                            <Lock className="w-3 h-3 shrink-0 text-[#263147]" />
                                                            Terkunci • Belum Jamnya
                                                        </span>
                                                    ) : sudahDiabsen ? (
                                                        <span className="inline-flex items-center gap-1 rounded-full bg-[#E5F6ED] border border-[#006C4A]/20 px-2.5 py-0.5 text-[10px] font-bold text-[#0E7452]">
                                                            <CheckCircle2 className="w-3 h-3 shrink-0" />
                                                            Sudah Diabsen • Selesai
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center gap-1 rounded-full bg-[#DFE6F7] border border-[#C5CEE3] px-2.5 py-0.5 text-[10px] font-bold text-[#3F463F]">
                                                            <Lock className="w-3 h-3 shrink-0" />
                                                            Terkunci • Jam Selesai
                                                        </span>
                                                    )}
                                                    {isReplaced && (
                                                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#82F5C1]/30 border border-[#006C4A]/30 px-2.5 py-0.5 text-[10px] font-bold text-[#002114]">
                                                            <svg className="w-3 h-3 shrink-0 text-[#006C4A]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                                                            </svg>
                                                            Sudah Digantikan oleh: {sesi.guru_pengganti?.nama || 'Guru Piket'}
                                                        </span>
                                                    )}
                                                    {!isReplaced && sesi.active_kode && !isEnded && (
                                                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF3E2] border border-[#B45309]/30 px-2.5 py-0.5 text-[10px] font-bold text-[#B45309]">
                                                            <span className="h-1.5 w-1.5 rounded-full bg-[#B45309] motion-safe:animate-pulse" />
                                                            Kode: {sesi.active_kode.kode} (Sisa: {getRemainingTime(sesi.active_kode.berlaku_sampai)})
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px] text-[#3F463F]">
                                                    <span className="inline-flex items-center gap-1">
                                                        <Clock className="w-3.5 h-3.5 text-[#006C4A] shrink-0" />
                                                        {jamMulai} - {jamSelesai} WIB
                                                    </span>
                                                    <span className="inline-flex items-center gap-1">
                                                        <Users className="w-3.5 h-3.5 text-[#006C4A] shrink-0" />
                                                        {sesi.kelas?.siswa_count ?? 0} Siswa Terdaftar
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-2 shrink-0 sm:self-auto">
                                            {isOngoing ? (
                                                <Link
                                                    href={route('guru.absen-sesi.show', sesi.id)}
                                                    className="rounded-lg bg-[#006C4A] hover:bg-[#002114] text-white px-3.5 py-2 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition shadow-xs whitespace-nowrap"
                                                >
                                                    <ClipboardCheck className="w-4 h-4 shrink-0 text-[#82F5C1]" />
                                                    <span>{sudahDiabsen ? 'Edit Absen' : 'Absen Kelas'}</span>
                                                </Link>
                                            ) : isUpcoming ? (
                                                <Link
                                                    href={route('guru.absen-sesi.show', sesi.id)}
                                                    className="rounded-lg border border-[#C5CEE3] bg-white hover:bg-[#F5F8FF] text-[#111C2D] px-3.5 py-2 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition whitespace-nowrap"
                                                >
                                                    <Lock className="w-3.5 h-3.5 shrink-0 text-[#263147]" />
                                                    <span>Lihat Siswa</span>
                                                </Link>
                                            ) : (
                                                <Link
                                                    href={route('guru.absen-sesi.show', sesi.id)}
                                                    className="rounded-lg border border-[#C5CEE3] bg-white/80 hover:bg-white text-[#3F463F] px-3.5 py-2 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition whitespace-nowrap"
                                                >
                                                    <Eye className="w-3.5 h-3.5 shrink-0 text-[#3F463F]" />
                                                    <span>Lihat Rekap</span>
                                                </Link>
                                            )}

                                            {isReplaced ? (
                                                <span className="rounded-lg bg-[#E6F5EE] px-3 py-1.5 text-xs font-bold text-[#0E7452]">
                                                    ✓ Sudah Digantikan
                                                </span>
                                            ) : isEnded ? null : sesi.active_kode ? (
                                                <div className="flex flex-wrap items-center gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleOpenExistingKode(sesi)}
                                                        className="rounded-lg border border-[#0E7452] bg-[#E6F5EE] hover:bg-[#D5EFE4] text-[#0E7452] px-3 py-1.5 text-xs font-bold transition whitespace-nowrap"
                                                    >
                                                        Lihat Kode
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleGenerateKode(sesi)}
                                                        disabled={generatingSesi === sesi.id}
                                                        className="rounded-lg bg-[#0F382A] hover:bg-[#164B38] text-white px-3 py-1.5 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition shadow-xs disabled:opacity-50 whitespace-nowrap"
                                                    >
                                                        <svg className="w-3.5 h-3.5 shrink-0 text-[#8CE9BE]" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
                                                            <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
                                                        </svg>
                                                        <span>{generatingSesi === sesi.id ? 'Membuat...' : 'Buat Ulang'}</span>
                                                    </button>
                                                </div>
                                            ) : (
                                                <button
                                                    type="button"
                                                    onClick={() => handleGenerateKode(sesi)}
                                                    disabled={generatingSesi === sesi.id}
                                                    className="rounded-lg bg-[#0F382A] hover:bg-[#164B38] text-white px-3.5 py-2 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition shadow-xs disabled:opacity-50 whitespace-nowrap"
                                                >
                                                    <KeyRound className="w-4 h-4 shrink-0 text-[#8CE9BE]" />
                                                    <span>{generatingSesi === sesi.id ? 'Membuat...' : 'Generate Kode Pengganti'}</span>
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>

                {/* 3. Menu Cepat */}
                <div className="rounded-[24px] border border-[#C5CEE3] bg-[#E8EEFF] p-5 sm:p-6 shadow-border print:hidden">
                    <div className="mb-4">
                        <h2 className="text-base font-bold text-[#111C2D]">Menu Cepat</h2>
                        <p className="text-xs text-[#3F463F] mt-0.5">
                            Akses cepat modul utama presensi dan jadwal mengajar Anda.
                        </p>
                    </div>
                    <div className={`grid grid-cols-1 ${jadwalPiketSaya.length > 0 ? 'md:grid-cols-2 lg:grid-cols-4' : 'md:grid-cols-3'} gap-4`}>
                        <Link
                            href={route('absen-harian.index')}
                            className="group rounded-2xl border border-[#C5CEE3] bg-[#F5F8FF] p-4 hover:border-[#006C4A] hover:bg-white transition flex items-center gap-3.5"
                        >
                            <div className="w-11 h-11 rounded-xl bg-[#143823] text-[#82F5C1] flex items-center justify-center shrink-0">
                                <UserCheck className="w-5 h-5" />
                            </div>
                            <div className="min-w-0">
                                <div className="text-sm font-bold text-[#111C2D] group-hover:text-[#006C4A] transition-colors">
                                    Presensi Mandiri
                                </div>
                                <div className="text-xs text-[#3F463F]">
                                    Absen harian live camera &amp; riwayat
                                </div>
                            </div>
                        </Link>

                        <Link
                            href={route('guru.absen-sesi.index')}
                            className="group rounded-2xl border border-[#C5CEE3] bg-[#F5F8FF] p-4 hover:border-[#006C4A] hover:bg-white transition flex items-center gap-3.5"
                        >
                            <div className="w-11 h-11 rounded-xl bg-[#006C4A] text-white flex items-center justify-center shrink-0">
                                <ClipboardCheck className="w-5 h-5 text-[#82F5C1]" />
                            </div>
                            <div className="min-w-0">
                                <div className="text-sm font-bold text-[#111C2D] group-hover:text-[#006C4A] transition-colors">
                                    Presensi Siswa / KBM
                                </div>
                                <div className="text-xs text-[#3F463F]">
                                    Catat kehadiran H/S/I/A siswa per sesi
                                </div>
                            </div>
                        </Link>

                        <Link
                            href={route('guru.jadwal.index')}
                            className="group rounded-2xl border border-[#C5CEE3] bg-[#F5F8FF] p-4 hover:border-[#006C4A] hover:bg-white transition flex items-center gap-3.5"
                        >
                            <div className="w-11 h-11 rounded-xl bg-[#263147] text-white flex items-center justify-center shrink-0">
                                <CalendarDays className="w-5 h-5 text-[#82F5C1]" />
                            </div>
                            <div className="min-w-0">
                                <div className="text-sm font-bold text-[#111C2D] group-hover:text-[#006C4A] transition-colors">
                                    Jadwal Mengajar
                                </div>
                                <div className="text-xs text-[#3F463F]">
                                    Lihat jadwal mingguan &amp; kontak piket
                                </div>
                            </div>
                        </Link>

                        {waliKelasList.length > 0 && (
                            <Link
                                href={route('guru.wali-kelas.index')}
                                className="group rounded-2xl border border-[#006C4A]/40 bg-[#F5F8FF] p-4 hover:border-[#006C4A] hover:bg-white transition flex items-center gap-3.5"
                            >
                                <div className="w-11 h-11 rounded-xl bg-[#006C4A] text-[#82F5C1] flex items-center justify-center shrink-0">
                                    <Users className="w-5 h-5" />
                                </div>
                                <div className="min-w-0">
                                    <div className="text-sm font-bold text-[#111C2D] group-hover:text-[#006C4A] transition-colors">
                                        Monitoring Wali Kelas
                                    </div>
                                    <div className="text-xs text-[#3F463F]">
                                        Lihat absen kelas {waliKelasList.map((w) => w.nama).join(', ')} per mapel
                                    </div>
                                </div>
                            </Link>
                        )}

                        {jadwalPiketSaya.length > 0 && (
                            <Link
                                href={route('piket.dashboard')}
                                className="group rounded-2xl border border-[#006C4A]/40 bg-[#F5F8FF] p-4 hover:border-[#006C4A] hover:bg-white transition flex items-center gap-3.5"
                            >
                                <div className="w-11 h-11 rounded-xl bg-[#143823] text-[#82F5C1] flex items-center justify-center shrink-0">
                                    <ShieldCheck className="w-5 h-5" />
                                </div>
                                <div className="min-w-0">
                                    <div className="text-sm font-bold text-[#111C2D] group-hover:text-[#006C4A] transition-colors">
                                        Panel Guru Piket
                                    </div>
                                    <div className="text-xs text-[#3F463F]">
                                        Klaim kode &amp; bantu absen kelas
                                    </div>
                                </div>
                            </Link>
                        )}
                    </div>
                </div>
            </div>
            {/* Modal Koordinasi Guru Piket Hari Ini */}
            <Modal show={showPiketModal} onClose={() => setShowPiketModal(false)} maxWidth="md">
                <div className="p-6">
                    <div className="flex items-center justify-between pb-3 border-b border-[#EDF2F0]">
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E6F5EE] text-[#0E7452]">
                                    Hari Ini
                                </span>
                                <h3 className="font-serif text-lg font-bold text-slate-900">
                                    Daftar Guru Piket Bertugas
                                </h3>
                            </div>
                            <p className="text-xs text-slate-500 mt-1">
                                Jika berhalangan mengajar, koordinasikan via WhatsApp lalu buat kode unik 6 digit untuk sesi Anda.
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setShowPiketModal(false)}
                            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        >
                            ✕
                        </button>
                    </div>

                    {sesiHariIni.length > 0 && (
                        <div className="mt-4 rounded-xl border border-[#DCE5E1] bg-[#F8FAF9] p-3.5 space-y-2.5">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-[#0E7452]">
                                1. Buat Kode Unik 6-Digit untuk Sesi Anda
                            </p>
                            <div className="space-y-2">
                                {sesiHariIni.map((sesi) => {
                                    const isReplaced = sesi.guru_pengganti !== null || sesi.status === 'digantikan';
                                    return (
                                        <div
                                            key={sesi.id}
                                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E5ECE9] bg-white p-2.5"
                                        >
                                            <div>
                                                <p className="text-xs font-bold text-slate-900">
                                                    Jam ke-{sesi.jumlah_jam > 1 ? `${sesi.jam_ke_mulai}–${sesi.jam_ke_selesai} (${sesi.jumlah_jam} JP)` : (sesi.jam_pelajaran?.jam_ke ?? '-')} | {sesi.mapel?.nama} (Kelas {sesi.kelas?.nama})
                                                </p>
                                                {isReplaced ? (
                                                    <span className="text-[10.5px] font-bold text-[#0E7452]">
                                                        ✓ Sudah Digantikan oleh {sesi.guru_pengganti?.nama || 'Guru Piket'}
                                                    </span>
                                                ) : sesi.active_kode ? (
                                                    <span className="font-mono text-xs font-extrabold text-[#B45309]">
                                                        Kode Aktif: {sesi.active_kode.kode}
                                                    </span>
                                                ) : (
                                                    <span className="text-[10.5px] text-slate-500">
                                                        Belum ada kode pengganti
                                                    </span>
                                                )}
                                            </div>
                                            {!isReplaced && (
                                                <div className="flex items-center gap-1.5">
                                                    {sesi.active_kode && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleCopyKode(sesi.active_kode.kode)}
                                                            className="rounded-md bg-[#E6F5EE] px-2.5 py-1.5 text-[11px] font-bold text-[#0E7452] hover:bg-[#D5EFE4]"
                                                        >
                                                            Salin ({sesi.active_kode.kode})
                                                        </button>
                                                    )}
                                                    <button
                                                        type="button"
                                                        onClick={() => handleGenerateKode(sesi)}
                                                        disabled={generatingSesi === sesi.id}
                                                        className="rounded-md bg-[#0F382A] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#164B38] disabled:opacity-50"
                                                    >
                                                        {generatingSesi === sesi.id
                                                            ? 'Membuat...'
                                                            : sesi.active_kode
                                                              ? 'Buat Ulang'
                                                              : 'Generate Kode'}
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    <div className="mt-4 space-y-3">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                            2. Kirim Kode ke Guru Piket via WhatsApp
                        </p>
                        {piketHariIni.length === 0 ? (
                            <div className="rounded-xl bg-[#F6F9F8] border border-dashed border-[#DCE6E1] p-6 text-center">
                                <svg className="w-8 h-8 text-slate-400 mx-auto mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                <p className="text-xs font-semibold text-slate-700">
                                    Belum ada guru piket yang terjadwal untuk hari ini.
                                </p>
                                <p className="text-[11px] text-slate-500 mt-0.5">
                                    Silakan hubungi pihak Tata Usaha / Admin sekolah secara langsung.
                                </p>
                            </div>
                        ) : (
                            piketHariIni.map((piket) => {
                                const waNumber = piket.wa_phone || (piket.no_wa ? piket.no_wa.replace(/[^0-9]/g, '').replace(/^0/, '62') : '');
                                const messageTemplate = encodeURIComponent(
                                    `Halo Bapak/Ibu ${piket.nama}, mohon maaf mengganggu. Saya ${user.nama} (Guru SMPN Soreang) berhalangan hadir untuk sesi mengajar hari ini. Mohon bantuan koordinasi piket untuk pembagian sesi. Terima kasih.`
                                );
                                const waUrl = waNumber ? `https://wa.me/${waNumber}?text=${messageTemplate}` : null;

                                return (
                                    <div
                                        key={piket.id}
                                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[#E5ECE9] bg-[#F8FAF9] p-3.5 hover:border-[#34D399] transition"
                                    >
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className="w-9 h-9 rounded-full bg-[#143823] text-[#82F5C1] flex items-center justify-center text-xs font-bold shrink-0">
                                                {piket.nama ? piket.nama.slice(0, 2).toUpperCase() : 'GP'}
                                            </div>
                                            <div className="min-w-0">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <p className="truncate text-xs font-bold text-slate-900">
                                                        {piket.nama}
                                                    </p>
                                                    <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F5EE] px-2 py-0.5 text-[9px] font-bold text-[#0E7452] shrink-0">
                                                        <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                                                        Piket Aktif
                                                    </span>
                                                </div>
                                                <p className="mt-0.5 truncate font-mono text-[11px] text-slate-500 flex items-center gap-1.5">
                                                    <svg className="w-3.5 h-3.5 shrink-0 text-[#0E7452]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                                                    </svg>
                                                    <span>{piket.no_wa || 'No. WA belum terisi'}</span>
                                                </p>
                                            </div>
                                        </div>

                                        {waUrl ? (
                                            <a
                                                href={waUrl}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#046C4E] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#0D3124] transition shrink-0 w-full sm:w-auto shadow-xs whitespace-nowrap"
                                            >
                                                <MessageCircle className="w-4 h-4 shrink-0 text-[#82F5C1]" />
                                                <span>Hubungi via WA</span>
                                            </a>
                                        ) : (
                                            <span className="text-[11px] font-semibold text-slate-400 italic">
                                                WA tidak tersedia
                                            </span>
                                        )}
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            </Modal>

            {/* Modal Kode Pengganti Dibuat (6-Digit Numerik) */}
            <Modal show={!!activeKodeModal} onClose={() => setActiveKodeModal(null)} maxWidth="sm">
                <div className="p-6 text-center space-y-4">
                    <div className="flex justify-between items-center pb-2 border-b border-[#EDF2F0]">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#0E7452]">
                            KODE UNIK PENGGANTIAN
                        </span>
                        <button
                            type="button"
                            onClick={() => setActiveKodeModal(null)}
                            className="text-slate-400 hover:text-slate-600 text-sm"
                        >
                            ✕
                        </button>
                    </div>

                    <div>
                        <h3 className="text-base font-bold text-slate-900">
                            Kode Pengganti Berhasil Dibuat
                        </h3>
                        <p className="text-xs text-slate-500 mt-1">
                            Berikan 6-digit kode ini kepada Guru Piket untuk membuka sesi dan mengabsen siswa.
                        </p>
                    </div>

                    {/* Display Kode Besar */}
                    <div className="py-4 bg-[#F8FAF9] rounded-2xl border-2 border-dashed border-[#0E7452]/40">
                        <span className="font-mono text-4xl font-extrabold tracking-[0.35em] text-[#0D3124]">
                            {activeKodeModal?.kode}
                        </span>
                    </div>

                    <p className="text-[11px] text-slate-500 leading-snug">
                        Sisa masa berlaku:{' '}
                        <strong className="text-[#0E7452]">
                            {getRemainingTime(activeKodeModal?.berlaku_sampai)}
                        </strong>{' '}
                        (sampai jam pelajaran sesi selesai).
                    </p>

                    <div className="pt-2 flex flex-col sm:flex-row gap-2 justify-center">
                        <button
                            type="button"
                            onClick={() => handleCopyKode(activeKodeModal?.kode)}
                            className="rounded-xl bg-[#0F382A] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#164B38] transition flex items-center justify-center gap-1.5 shadow-xs"
                        >
                            <svg className="w-4 h-4 text-[#8CE9BE]" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 01-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 011.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 00-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 01-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 00-3.375-3.375h-1.5a1.125 1.125 0 01-1.125-1.125v-1.5a3.375 3.375 0 00-3.375-3.375H9.75" />
                            </svg>
                            {copied ? 'Tersalin ke Clipboard!' : 'Salin 6-Digit Kode'}
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setActiveKodeModal(null);
                                setShowPiketModal(true);
                            }}
                            className="rounded-xl border border-[#DCE5E1] bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-[#F6F9F8] transition"
                        >
                            Hubungi Piket via WA
                        </button>
                    </div>
                </div>
            </Modal>

            {/* Toast Notifikasi Berhasil Digantikan Guru Piket */}
            {replacementToast && (
                <div className="fixed bottom-6 right-6 z-50 max-w-sm bg-[#002114] border-2 border-[#82F5C1] text-white p-4 rounded-2xl shadow-border ui-stagger-item">
                    <div className="flex items-start gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#82F5C1] text-[#002114]">
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                            </svg>
                        </div>
                        <div className="min-w-0 flex-1">
                            <h4 className="text-xs font-bold text-[#82F5C1] uppercase tracking-wider">
                                Sesi Berhasil Digantikan!
                            </h4>
                            <p className="text-xs text-white mt-0.5 leading-snug">
                                Sesi <strong>{replacementToast.mapel}</strong> ({replacementToast.kelas}) telah dibuka & diambil alih oleh{' '}
                                <strong className="text-[#82F5C1]">{replacementToast.piketNama}</strong>.
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setReplacementToast(null)}
                            className="text-white/60 hover:text-white text-xs p-1"
                        >
                            ✕
                        </button>
                    </div>
                </div>
            )}
            <CetakJadwalModal
                show={showPrintModal}
                onClose={() => setShowPrintModal(false)}
                onSelectMode={(mode) => {
                    setPrintMode(mode);
                    setShowPrintModal(false);
                    setTimeout(() => window.print(), 120);
                }}
                namaHariIni={formattedFullDate.split(',')[0] || 'Hari Ini'}
            />
        </AuthenticatedLayout>
    );
}
