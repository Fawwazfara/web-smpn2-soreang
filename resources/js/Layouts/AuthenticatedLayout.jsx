import Dropdown from '@/Components/Dropdown';
import { getSidebarNavByRole } from '@/Config/sidebarNav';
import { Link, router, usePage } from '@inertiajs/react';
import { useEffect, useMemo, useRef, useState } from 'react';

function IconSchoolColumns({ className = 'w-5 h-5' }) {
    return (
        <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth="1.8" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 9.5L12 4l9 5.5M5 10.5v7.5m4.5-7.5v7.5m5-7.5v7.5m4.5-7.5v7.5M3.5 18.5h17M2.5 20.5h19" />
        </svg>
    );
}

function IconGrid4({ className = 'w-4 h-4' }) {
    return (
        <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth="1.8" stroke="currentColor" aria-hidden="true">
            <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
            <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
            <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
            <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
        </svg>
    );
}

function IconLayoutSplit({ className = 'w-4 h-4' }) {
    return (
        <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth="1.8" stroke="currentColor" aria-hidden="true">
            <rect x="3.5" y="4" width="17" height="16" rx="2" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.5 4v16M9.5 12h11" />
        </svg>
    );
}

function IconBroadcast({ className = 'w-4 h-4' }) {
    return (
        <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth="1.8" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M8.5 14.5a3.5 3.5 0 010-5m7 0a3.5 3.5 0 010 5M5.5 17.5a7.5 7.5 0 010-11m13 0a7.5 7.5 0 010 11M12 12h.01" />
            <circle cx="12" cy="12" r="1.25" fill="currentColor" />
        </svg>
    );
}

function IconUsersGroup({ className = 'w-4 h-4' }) {
    return (
        <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth="1.8" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M16 19v-1.25A3.75 3.75 0 0012.25 14h-4.5A3.75 3.75 0 004 17.75V19m16 0v-1.25a3.75 3.75 0 00-2.75-3.61M13.5 6.25a3.25 3.25 0 11-6.5 0 3.25 3.25 0 016.5 0zm5.5 1.5a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
        </svg>
    );
}

function IconIdCard({ className = 'w-4 h-4' }) {
    return (
        <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth="1.8" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5.5V4a1 1 0 011-1h4a1 1 0 011 1v1.5M4 6.5h16a1.5 1.5 0 011.5 1.5v10.5A1.5 1.5 0 0120 20H4a1.5 1.5 0 01-1.5-1.5V8A1.5 1.5 0 014 6.5zm4.5 5a1.75 1.75 0 100-3.5 1.75 1.75 0 000 3.5zm-2.75 4.25a2.75 2.75 0 015.5 0m3.25-4.75h4m-4 3h3" />
        </svg>
    );
}

function IconDoorRoom({ className = 'w-4 h-4' }) {
    return (
        <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth="1.8" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 20h16M6 20V5a1 1 0 011-1h7a1 1 0 011 1v15m0-11h2a1 1 0 011 1v10m-6-7.5h.01" />
        </svg>
    );
}

function IconOpenBook({ className = 'w-4 h-4' }) {
    return (
        <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth="1.8" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
        </svg>
    );
}

function IconMapPinBase({ className = 'w-4 h-4' }) {
    return (
        <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth="1.8" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 10.5a2.25 2.25 0 100-4.5 2.25 2.25 0 000 4.5z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 17.5s5.5-4.75 5.5-9.25a5.5 5.5 0 10-11 0C6.5 12.75 12 17.5 12 17.5zM6 20.5h12" />
        </svg>
    );
}

function IconCheckListRect({ className = 'w-4 h-4' }) {
    return (
        <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth="1.8" stroke="currentColor" aria-hidden="true">
            <rect x="3.5" y="4.5" width="17" height="15" rx="2" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M7 9.5h2m-2 5h2m3.5-2.5l1.75 1.75L17.5 10.5" />
        </svg>
    );
}

function IconDocFold({ className = 'w-4 h-4' }) {
    return (
        <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth="1.8" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 3.5h8.5L19 8v11.5a1.5 1.5 0 01-1.5 1.5H6a1.5 1.5 0 01-1.5-1.5V5A1.5 1.5 0 016 3.5z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M14 3.5V8h4.5M8.5 11.5h1m-1 3.5h1" />
        </svg>
    );
}

function IconCalendarGrid({ className = 'w-4 h-4' }) {
    return (
        <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth="1.8" stroke="currentColor" aria-hidden="true">
            <rect x="3.5" y="4.5" width="17" height="16" rx="2" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M8 3v3m8-3v3M3.5 9.5h17M8 13.5h.01M12 13.5h.01M16 13.5h.01M8 17h.01M12 17h.01M16 17h.01" />
        </svg>
    );
}

function IconPortraitBadge({ className = 'w-4 h-4' }) {
    return (
        <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth="1.8" stroke="currentColor" aria-hidden="true">
            <rect x="5" y="4" width="14" height="16.5" rx="2" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M10 4V2.75h4V4m-2 8.25a2 2 0 100-4 2 2 0 000 4zm-3.25 4.75a3.25 3.25 0 016.5 0" />
        </svg>
    );
}

function IconStarOutline({ className = 'w-4 h-4' }) {
    return (
        <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth="1.8" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z" />
        </svg>
    );
}

function IconKey({ className = 'w-4 h-4' }) {
    return (
        <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth="1.8" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 5.25a3 3 0 013 3m3 0a6 6 0 01-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1121.75 8.25z" />
        </svg>
    );
}

function IconLock({ className = 'w-4 h-4' }) {
    return (
        <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth="1.8" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
        </svg>
    );
}

function IconUser({ className = 'w-4 h-4' }) {
    return (
        <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth="1.8" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
        </svg>
    );
}

function IconShieldBadge({ className = 'w-4 h-4' }) {
    return (
        <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth="1.8" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 3l7 3v5.5c0 4.5-3 8.25-7 9.5-4-1.25-7-5-7-9.5V6l7-3z" />
            <circle cx="14.5" cy="14.5" r="2.25" fill="currentColor" stroke="none" />
        </svg>
    );
}

function IconLogout({ className = 'w-4 h-4' }) {
    return (
        <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth="1.8" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" />
        </svg>
    );
}

function IconAcademicCap({ className = 'w-4 h-4' }) {
    return (
        <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth="1.8" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4.26 10.147a60.438 60.438 0 00-.491 6.347A48.62 48.62 0 0112 20.904a48.62 48.62 0 018.232-4.41 60.46 60.46 0 00-.491-6.347m-15.482 0a50.636 50.636 0 00-2.658-.813A59.906 59.906 0 0112 3.493a59.903 59.903 0 0110.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.717 50.717 0 0112 13.489a50.702 50.702 0 017.74-3.342" />
        </svg>
    );
}

const SIDEBAR_ICONS = {
    'grid-4': IconGrid4,
    'layout-split': IconLayoutSplit,
    broadcast: IconBroadcast,
    'users-group': IconUsersGroup,
    'id-card': IconIdCard,
    'door-room': IconDoorRoom,
    'open-book': IconOpenBook,
    'map-pin': IconMapPinBase,
    checklist: IconCheckListRect,
    'doc-fold': IconDocFold,
    'calendar-grid': IconCalendarGrid,
    'portrait-badge': IconPortraitBadge,
    star: IconStarOutline,
    key: IconKey,
    lock: IconLock,
};

export default function AuthenticatedLayout({ header, children }) {
    const { auth, tahunAjaranAktif, flash } = usePage().props;
    const user = auth.user;
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [topSearch, setTopSearch] = useState('');
    const [now, setNow] = useState(() => new Date());
    const [navigatingRoute, setNavigatingRoute] = useState(null);
    const [globalToast, setGlobalToast] = useState(null);
    const searchInputRef = useRef(null);

    const isOperationalRole = user.role === 'guru' || user.role === 'tendik';

    useEffect(() => {
        const removeFinish = router.on('finish', () => setNavigatingRoute(null));
        const removeException = router.on('exception', () => setNavigatingRoute(null));
        return () => {
            removeFinish();
            removeException();
        };
    }, []);

    useEffect(() => {
        const successMsg = flash?.success || flash?.message || flash?.status;
        const errorMsg = flash?.error;

        if (errorMsg) {
            setGlobalToast({ id: Date.now(), type: 'error', message: errorMsg });
        } else if (successMsg) {
            setGlobalToast({ id: Date.now(), type: 'success', message: successMsg });
        }
    }, [flash?.success, flash?.message, flash?.status, flash?.error]);

    useEffect(() => {
        if (!globalToast) return;
        const timer = setTimeout(() => setGlobalToast(null), 4000);
        return () => clearTimeout(timer);
    }, [globalToast]);

    useEffect(() => {
        const timer = setInterval(() => setNow(new Date()), 30000);
        return () => clearInterval(timer);
    }, []);

    useEffect(() => {
        const onKeyDown = (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                if (searchInputRef.current) {
                    e.preventDefault();
                    searchInputRef.current.focus();
                }
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);

    const formattedDayMonth = now.toLocaleDateString('id-ID', {
        weekday: 'short',
        day: '2-digit',
        month: 'short',
    });

    const formattedTimeWIB = now
        .toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
        })
        .replace('.', ':');

    const handleTopSearchSubmit = (e) => {
        e.preventDefault();
        if (user.role === 'admin') {
            router.get(route('users.index'), { search: topSearch }, { preserveState: false });
        }
    };

    const baseNavGroups = getSidebarNavByRole(user.role);
    const navGroups = useMemo(() => {
        if (user.role !== 'guru') {
            return baseNavGroups;
        }

        const extraItems = [];
        if (auth?.wali_kelas?.is_wali_kelas) {
            extraItems.push({
                label: 'Monitoring Wali Kelas',
                route: 'guru.wali-kelas.index',
                icon: 'users-group',
                activePattern: 'guru.wali-kelas.*',
            });
        }
        if (auth?.piket_duty?.has_schedule) {
            extraItems.push({
                label: 'Panel Guru Piket',
                route: 'piket.dashboard',
                icon: 'lock',
                activePattern: 'piket.dashboard',
                liveDot: Boolean(auth?.piket_duty?.is_today),
            });
        }

        if (extraItems.length === 0) {
            return baseNavGroups;
        }

        return baseNavGroups.map((group, idx) =>
            idx === 0
                ? {
                      ...group,
                      items: [...group.items, ...extraItems],
                  }
                : group
        );
    }, [
        baseNavGroups,
        user.role,
        auth?.piket_duty?.has_schedule,
        auth?.piket_duty?.is_today,
        auth?.wali_kelas?.is_wali_kelas,
    ]);

    const isRouteActive = (item) => {
        if (!item.route) return false;
        if (item.exactRoleMatch) {
            return false;
        }
        if (item.activePattern) {
            return route().current(item.activePattern);
        }
        if (item.route === 'dashboard') {
            return route().current('dashboard');
        }
        const parts = item.route.split('.');
        if (parts.length >= 3) {
            return route().current(`${parts[0]}.${parts[1]}.*`);
        }
        return route().current(`${parts[0]}.*`);
    };

    const mobileQuickLinks = useMemo(() => {
        return navGroups
            .flatMap((group) => group.items)
            .filter((item) => Boolean(item.route))
            .slice(0, 4);
    }, [navGroups]);

    const roleSubtitle =
        {
            admin: 'Kepala Tata Usaha',
            kepsek: 'Kepala Sekolah',
            guru: 'Guru Pengajar',
            tendik: 'Tenaga Kependidikan',
        }[user.role] ?? user.role;

    const renderNavItems = () => (
        <nav
            aria-label="Navigasi Workspace"
            className="px-3 py-3 space-y-4 flex-1 overflow-y-auto overscroll-contain"
        >
            {navGroups.map((group, gIdx) => (
                <div key={gIdx}>
                    {group.title && (
                        <div className="px-3 mb-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[#82F5C1]/75">
                            {group.title}
                        </div>
                    )}
                    <div className="space-y-1">
                        {group.items.map((item, iIdx) => {
                            const active = isRouteActive(item);
                            const Icon =
                                (typeof item.icon === 'string'
                                    ? SIDEBAR_ICONS[item.icon]
                                    : item.icon) ?? IconGrid4;

                            if (!item.route) {
                                return (
                                    <div
                                        key={iIdx}
                                        className="flex items-center justify-between px-3 py-2 text-[13px] font-medium text-[#E8EEFF]/45 rounded-xl cursor-default select-none"
                                        title="Dalam pengembangan"
                                    >
                                        <div className="flex items-center gap-3 min-w-0">
                                            <Icon className="w-[17px] h-[17px] shrink-0 text-[#E8EEFF]/45" />
                                            <span className="truncate">{item.label}</span>
                                        </div>
                                        {item.liveDot ? (
                                            <span className="h-2 w-2 rounded-full bg-[#82F5C1]/60 shrink-0" />
                                        ) : (
                                            <span className="text-[11px] font-semibold text-[#82F5C1]/50 shrink-0">
                                                Segera
                                            </span>
                                        )}
                                    </div>
                                );
                            }

                            return (
                                <Link
                                    key={iIdx}
                                    href={route(item.route, item.routeParams ?? {})}
                                    prefetch="hover"
                                    onClick={() => {
                                        setNavigatingRoute(item.route);
                                        setSidebarOpen(false);
                                    }}
                                    aria-current={active ? 'page' : undefined}
                                    className={`group flex items-center justify-between px-3 py-2.5 text-[13px] rounded-xl transition-[transform,background-color,color] duration-150 ease-out motion-safe:active:scale-[0.98] ${
                                        active
                                            ? 'bg-[#82F5C1] text-[#002114] font-extrabold shadow-border'
                                            : 'text-[#E8EEFF]/85 font-medium hover:bg-white/10 hover:text-white'
                                    }`}
                                >
                                    <div className="flex items-center gap-3 min-w-0">
                                        <Icon
                                            className={`w-[17px] h-[17px] shrink-0 transition-colors duration-150 ${
                                                active ? 'text-[#002114]' : 'text-[#82F5C1]/80 group-hover:text-[#82F5C1]'
                                            }`}
                                        />
                                        <span className="truncate">{item.label}</span>
                                    </div>
                                    {active && (
                                        <span className="h-1.5 w-1.5 rounded-full bg-[#002114] shrink-0" />
                                    )}
                                </Link>
                            );
                        })}
                    </div>
                </div>
            ))}
        </nav>
    );

    const renderSidebarContent = () => (
        <div className="flex h-full flex-col justify-between bg-[#143823] text-white">
            <div className="flex flex-col flex-1 min-h-0">
                {/* Brand Header */}
                <div className="px-4 pt-4 pb-3">
                    <Link
                        href={route('dashboard')}
                        className="flex items-center gap-3 rounded-2xl bg-[#002114]/75 border border-white/10 px-3 py-2.5 hover:bg-[#002114] transition-colors duration-150"
                    >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F5F8FF] p-1 border border-white/20">
                            <img
                                src="/images/logo-smpn2-soreang.png"
                                alt="Logo SMPN 2 Soreang"
                                className="h-full w-full object-contain"
                            />
                        </div>
                        <div className="min-w-0">
                            <div className="text-[15px] font-extrabold tracking-tight text-white leading-none">
                                SiSADA
                            </div>
                            <div className="text-[11px] font-bold uppercase tracking-wider text-[#82F5C1] mt-1 truncate">
                                {isOperationalRole
                                    ? `SMPN 2 | ${user.role === 'tendik' ? 'TENDIK' : 'GURU'}`
                                    : user.role === 'admin'
                                      ? 'ADMIN & TU'
                                      : 'KEPSEK VIEW'}
                            </div>
                        </div>
                    </Link>
                </div>

                {/* Operational Identity Pill */}
                {isOperationalRole && (
                    <div className="mx-4 mb-1 rounded-2xl border border-white/10 bg-[#002114]/45 px-3 py-2.5 flex items-center gap-2.5">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#006C4A] text-[#82F5C1] overflow-hidden">
                            {user.foto_profil_url ? (
                                <img
                                    src={user.foto_profil_url}
                                    alt={user.nama}
                                    className="h-full w-full object-cover"
                                />
                            ) : (
                                <IconUser className="w-4 h-4" />
                            )}
                        </div>
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-bold text-white leading-tight">
                                {user.nama}
                            </p>
                            <p className="truncate text-[11px] font-semibold text-[#82F5C1] mt-0.5 tabular-nums">
                                NIP. {user.username}
                            </p>
                        </div>
                    </div>
                )}

                {renderNavItems()}
            </div>

            {/* Bottom Account / Status Card */}
            <div className="p-3.5 pt-2">
                {isOperationalRole ? (
                    <div className="rounded-2xl border border-[#82F5C1]/15 bg-[#002114] p-3.5 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[#E8EEFF]/75">
                                Presensi Live
                            </span>
                            <span className="inline-flex items-center rounded-full bg-[#82F5C1] px-2.5 py-0.5 text-[11px] font-bold text-[#002114]">
                                Aktif
                            </span>
                        </div>
                        <p className="text-xs text-[#E8EEFF]/80 leading-snug">
                            Kamera selfie &amp; lokasi GPS sekolah siap digunakan.
                        </p>
                        <div className="pt-1.5 border-t border-white/10 flex items-center justify-between text-[11px] font-bold text-[#82F5C1]">
                            <span className="truncate">
                                {tahunAjaranAktif
                                    ? `TA ${tahunAjaranAktif.nama} ${tahunAjaranAktif.semester}`
                                    : 'TA Aktif'}
                            </span>
                            <Link
                                href={route('logout')}
                                method="post"
                                as="button"
                                className="rounded-md px-2 py-0.5 text-white/80 hover:bg-[#C41E1E] hover:text-white transition-colors"
                                title="Keluar"
                            >
                                Keluar
                            </Link>
                        </div>
                    </div>
                ) : (
                    <div className="rounded-2xl border border-white/10 bg-[#002114] p-3 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#006C4A] text-[#82F5C1] overflow-hidden">
                                {user.foto_profil_url ? (
                                    <img
                                        src={user.foto_profil_url}
                                        alt={user.nama}
                                        className="h-full w-full object-cover"
                                    />
                                ) : (
                                    <IconShieldBadge className="w-4 h-4" />
                                )}
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-xs font-bold text-white">
                                    {user.role === 'admin' ? 'Admin Tata Usaha' : 'Kepala Sekolah'}
                                </p>
                                <p className="truncate text-[11px] text-[#E8EEFF]/70">
                                    {user.email || user.username}
                                </p>
                            </div>
                        </div>
                        <Link
                            href={route('logout')}
                            method="post"
                            as="button"
                            className="rounded-lg p-2 text-[#E8EEFF]/80 hover:bg-[#C41E1E] hover:text-white transition-[transform,background-color,color] duration-150 ease-out motion-safe:enabled:active:scale-[0.96] shrink-0"
                            title="Keluar"
                            aria-label="Keluar dari sistem"
                        >
                            <IconLogout className="w-4 h-4" />
                        </Link>
                    </div>
                )}
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-[#CFD9F0] text-[#111C2D] flex print:bg-white print:block">
            {/* Desktop Floating Forest Command Rail */}
            <aside className="hidden lg:flex lg:flex-col lg:w-[260px] lg:fixed lg:inset-y-3.5 lg:left-3.5 lg:z-30 rounded-[26px] bg-[#143823] border border-[#002114] overflow-hidden shadow-border print:hidden">
                {renderSidebarContent()}
            </aside>

            {/* Mobile Sidebar Drawer */}
            {sidebarOpen && (
                <div className="fixed inset-0 z-50 lg:hidden print:hidden">
                    <div
                        className="fixed inset-0 bg-[#111C2D]/50 backdrop-blur-[2px] transition-opacity duration-150 ease-out"
                        onClick={() => setSidebarOpen(false)}
                    />
                    <div className="fixed inset-y-3 left-3 z-50 w-[272px] rounded-[24px] bg-[#143823] shadow-border border border-[#002114] flex flex-col overflow-hidden overscroll-contain">
                        <div className="absolute right-3 top-3.5 z-10">
                            <button
                                type="button"
                                onClick={() => setSidebarOpen(false)}
                                className="rounded-lg p-1.5 text-[#E8EEFF]/80 hover:bg-white/10 hover:text-white transition-[transform,background-color,color] duration-150 ease-out motion-safe:enabled:active:scale-[0.96]"
                                aria-label="Tutup Menu"
                            >
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>
                        {renderSidebarContent()}
                    </div>
                </div>
            )}

            {/* Main Workspace Canvas */}
            <div className="flex-1 lg:pl-[274px] flex flex-col min-h-screen min-w-0 print:pl-0 print:m-0">
                {/* Fixed Opaque Bento Topbar */}
                <div
                    data-app-topbar="true"
                    className="fixed top-0 left-0 right-0 lg:left-[274px] z-40 bg-[#CFD9F0] px-4 sm:px-6 lg:px-7 pt-3.5 pb-2.5 print:hidden"
                >
                    <header className="flex h-[60px] shrink-0 items-center justify-between rounded-[20px] border border-[#C5CEE3] bg-[#E8EEFF] px-3.5 sm:px-5 shadow-sm">
                        {/* Left Area */}
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                            <button
                                type="button"
                                onClick={() => setSidebarOpen(true)}
                                className="rounded-xl bg-[#143823] p-2 text-[#82F5C1] hover:bg-[#002114] transition-[transform,background-color] duration-150 ease-out motion-safe:enabled:active:scale-[0.96] lg:hidden"
                                aria-label="Buka Menu"
                            >
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
                                </svg>
                            </button>

                            {isOperationalRole ? (
                                <div className="flex items-center gap-2.5 text-[#111C2D] min-w-0">
                                    <div className="hidden sm:flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#143823] text-[#82F5C1]">
                                        <IconAcademicCap className="w-4 h-4" />
                                    </div>
                                    <div className="min-w-0">
                                        <span className="block truncate text-xs sm:text-[13px] font-extrabold tracking-tight text-[#111C2D]">
                                            {user.role === 'tendik'
                                                ? 'Portal Tenaga Kependidikan'
                                                : 'Portal Pendidik'}
                                        </span>
                                    </div>
                                </div>
                            ) : (
                                <form onSubmit={handleTopSearchSubmit} className="hidden sm:block w-full max-w-[340px]">
                                    <div className="relative flex items-center">
                                        <svg
                                            className="w-4 h-4 text-[#3F463F] absolute left-3 pointer-events-none"
                                            fill="none"
                                            viewBox="0 0 24 24"
                                            stroke="currentColor"
                                            aria-hidden="true"
                                        >
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
                                        </svg>
                                        <input
                                            ref={searchInputRef}
                                            type="text"
                                            value={topSearch}
                                            onChange={(e) => setTopSearch(e.target.value)}
                                            placeholder="Search pegawai atau NIP..."
                                            className="w-full rounded-lg border border-[#C5CEE3] bg-[#F5F8FF] py-1.5 pl-9 pr-14 text-xs text-[#111C2D] placeholder:text-[#3F463F]/65 transition-[border-color,background-color] duration-150 focus:border-[#006C4A] focus:bg-white focus:ring-[#006C4A]"
                                        />
                                        <span className="absolute right-2 rounded-md border border-[#C5CEE3] bg-[#E8EEFF] px-1.5 py-0.5 text-[11px] font-bold text-[#111C2D]">
                                            Ctrl K
                                        </span>
                                    </div>
                                </form>
                            )}
                        </div>

                        {/* Right Area */}
                        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
                            {tahunAjaranAktif && (
                                user.role === 'admin' ? (
                                    <Link
                                        href={route('tahun-ajaran.index')}
                                        className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-[#C5CEE3] bg-[#F5F8FF] px-3 py-1 text-[11px] font-bold text-[#111C2D] hover:bg-white transition-colors"
                                        title="Kelola Tahun Ajaran"
                                    >
                                        <IconCalendarGrid className="w-3.5 h-3.5 text-[#006C4A]" />
                                        <span>
                                            TA {tahunAjaranAktif.nama} | {tahunAjaranAktif.semester}
                                        </span>
                                    </Link>
                                ) : (
                                    <div className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-[#C5CEE3] bg-[#F5F8FF] px-3 py-1 text-[11px] font-bold text-[#111C2D]">
                                        <IconCalendarGrid className="w-3.5 h-3.5 text-[#006C4A]" />
                                        <span>
                                            TA {tahunAjaranAktif.nama} | {tahunAjaranAktif.semester}
                                        </span>
                                    </div>
                                )
                            )}

                            <div className="hidden xl:flex items-center gap-2 rounded-full bg-[#143823] px-3 py-1 text-[11px] font-bold text-[#82F5C1] tabular-nums">
                                <span>{formattedDayMonth}</span>
                                <span className="text-white/30">|</span>
                                <span className="text-white font-extrabold">{formattedTimeWIB} WIB</span>
                            </div>

                            {/* User Profile Dropdown */}
                            <Dropdown>
                                <Dropdown.Trigger>
                                    <button
                                        type="button"
                                        className="flex items-center gap-2 rounded-full border border-[#C5CEE3] bg-[#F5F8FF] py-1 pl-1.5 pr-3 hover:bg-white transition-[transform,background-color] duration-150 ease-out motion-safe:enabled:active:scale-[0.96] text-left"
                                    >
                                        <div className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#002114] text-[#82F5C1]">
                                            {user.foto_profil_url ? (
                                                <img
                                                    src={user.foto_profil_url}
                                                    alt={user.nama}
                                                    className="h-full w-full rounded-full object-cover"
                                                />
                                            ) : (
                                                <IconUser className="w-3.5 h-3.5" />
                                            )}
                                            <span className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full bg-[#82F5C1] ring-2 ring-[#F5F8FF]" />
                                        </div>
                                        <div className="hidden sm:block leading-tight">
                                            <div className="text-xs font-bold text-[#111C2D] max-w-[135px] truncate">
                                                {user.nama}
                                            </div>
                                            <div className="text-[11px] font-semibold text-[#006C4A]">
                                                {roleSubtitle}
                                            </div>
                                        </div>
                                    </button>
                                </Dropdown.Trigger>
                                <Dropdown.Content>
                                    <div className="px-3 py-2 border-b border-[#C5CEE3] text-xs">
                                        <p className="font-bold text-[#111C2D]">{user.nama}</p>
                                        <p className="text-[11px] font-medium text-[#006C4A]">{roleSubtitle}</p>
                                        <p className="text-[11px] text-[#3F463F] font-mono mt-0.5">{user.username}</p>
                                    </div>
                                    {user.role === 'admin' && (
                                        <>
                                            <Dropdown.Link href={route('tahun-ajaran.index')}>
                                                Pengaturan Tahun Ajaran
                                            </Dropdown.Link>
                                            <Dropdown.Link href={route('admin.berita.index')}>
                                                Berita &amp; Pengumuman
                                            </Dropdown.Link>
                                            <Dropdown.Link href={route('admin.landing-page.index')}>
                                                Landing Page &amp; Guru
                                            </Dropdown.Link>
                                        </>
                                    )}
                                    <Dropdown.Link href={route('profile.edit')}>
                                        Profil &amp; Password
                                    </Dropdown.Link>
                                    <Dropdown.Link
                                        href={route('logout')}
                                        method="post"
                                        as="button"
                                        className="text-[#C41E1E] font-semibold hover:bg-[#C41E1E]/10"
                                    >
                                        Keluar dari Sistem
                                    </Dropdown.Link>
                                </Dropdown.Content>
                            </Dropdown>
                        </div>
                    </header>
                </div>

                {/* Topbar Clearance Spacer */}
                <div className="h-[84px] shrink-0 print:hidden" aria-hidden="true" />

                {/* Optional Header */}
                {header && (
                    <div className="px-4 sm:px-6 lg:px-7 pt-6 print:hidden">
                        {header}
                    </div>
                )}

                {/* Warning Banner: Wajib Ganti Password */}
                {user?.wajib_ganti_password && (
                    <div className="px-4 sm:px-6 lg:px-7 pt-4 print:hidden">
                        <div className="rounded-[20px] border border-[#F59E0B]/50 bg-[#FEF3C7] px-5 py-3.5 shadow-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="flex items-start sm:items-center gap-3">
                                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F59E0B]/20 text-[#92400E]">
                                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M12 9v4" />
                                        <path d="M12 17h.01" />
                                        <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
                                    </svg>
                                </span>
                                <div>
                                    <p className="text-[13px] font-bold text-[#78350F]">
                                        Peringatan Keamanan: Password Masih Menggunakan Password Awal
                                    </p>
                                    <p className="text-[12px] text-[#92400E] leading-relaxed">
                                        Segera ganti password Anda menggunakan minimal 8 karakter yang terdiri dari huruf besar, huruf kecil, dan angka.
                                    </p>
                                </div>
                            </div>
                            {!route().current('profile.edit') && (
                                <Link
                                    href={`${route('profile.edit')}#ubah-password`}
                                    className="inline-flex shrink-0 items-center justify-center rounded-lg bg-[#002114] px-4 py-2 text-[12px] font-bold text-white hover:bg-[#143823] transition-colors"
                                >
                                    Ganti Password
                                </Link>
                            )}
                        </div>
                    </div>
                )}

                {/* Global Animated Toast Alert */}
                {globalToast && (
                    <div
                        key={globalToast.id}
                        role="status"
                        aria-live="polite"
                        className={`ui-toast-enter fixed top-[90px] right-4 sm:right-6 z-50 max-w-sm w-[calc(100vw-2rem)] sm:w-auto overflow-hidden rounded-2xl border shadow-lg print:hidden ${
                            globalToast.type === 'error'
                                ? 'bg-[#FFF5F5] border-[#C41E1E]/35 text-[#93000a]'
                                : 'bg-[#F5F8FF] border-[#006C4A]/35 text-[#002114]'
                        }`}
                    >
                        <div className="flex items-start gap-3 px-4 py-3">
                            <span
                                className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                                    globalToast.type === 'error'
                                        ? 'bg-[#C41E1E] text-white'
                                        : 'bg-[#006C4A] text-[#82F5C1]'
                                }`}
                            >
                                {globalToast.type === 'error' ? (
                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth="2.4" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9.303 3.376a9 9 0 11-18.606 0 9 9 0 0118.606 0zM12 15.75h.007v.008H12v-.008z" />
                                    </svg>
                                ) : (
                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth="2.4" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                                    </svg>
                                )}
                            </span>
                            <div className="min-w-0 flex-1">
                                <p className="text-[11px] font-extrabold uppercase tracking-wider opacity-75">
                                    {globalToast.type === 'error' ? 'Perhatian' : 'Berhasil'}
                                </p>
                                <p className="text-xs font-bold leading-snug mt-0.5">
                                    {globalToast.message}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setGlobalToast(null)}
                                className="rounded-lg p-1 opacity-60 hover:opacity-100 transition cursor-pointer"
                                aria-label="Tutup notifikasi"
                            >
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>
                        <div className="h-1 w-full bg-black/5">
                            <div
                                className={`ui-toast-bar h-full ${
                                    globalToast.type === 'error' ? 'bg-[#C41E1E]' : 'bg-[#006C4A]'
                                }`}
                            />
                        </div>
                    </div>
                )}

                {/* Main Canvas */}
                <main className="flex-1 px-4 pt-3 pb-24 sm:px-6 lg:px-7 lg:pb-8 print:p-0">
                    {children}
                </main>

                {/* Mobile Floating Pill Bottom Nav (AGENTS.md Bottom Nav spec) */}
                {mobileQuickLinks.length > 0 && (
                    <nav
                        aria-label="Navigasi Cepat Mobile"
                        className="lg:hidden fixed bottom-3 inset-x-4 z-40 flex items-center justify-around rounded-full border border-[#C5CEE3] bg-[#E8EEFF] px-2 py-1.5 shadow-border print:hidden"
                    >
                        {mobileQuickLinks.map((item, idx) => {
                            const active = navigatingRoute
                                ? navigatingRoute === item.route
                                : isRouteActive(item);
                            const Icon =
                                (typeof item.icon === 'string'
                                    ? SIDEBAR_ICONS[item.icon]
                                    : item.icon) ?? IconGrid4;

                            return (
                                <Link
                                    key={idx}
                                    href={route(item.route, item.routeParams ?? {})}
                                    prefetch="hover"
                                    onClick={() => setNavigatingRoute(item.route)}
                                    aria-label={item.label}
                                    title={item.label}
                                    aria-current={active ? 'page' : undefined}
                                    className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors duration-100 ease-out active:scale-95 ${
                                        active
                                            ? 'bg-[#002114] text-white'
                                            : 'text-[#111C2D] hover:bg-[#CFD9F0]/60'
                                    }`}
                                >
                                    <Icon className="w-5 h-5" />
                                </Link>
                            );
                        })}
                    </nav>
                )}
            </div>
        </div>
    );
}
