/**
 * Konfigurasi terpusat menu sidebar untuk 4 role SADA SMPN 2 Soreang.
 *
 * Catatan Tim:
 * Setiap fitur baru cukup menambah 1 baris item menu atau mengisi `route: 'nama.route'`
 * pada file ini tanpa perlu mengubah `AuthenticatedLayout.jsx` (menghindari konflik merge).
 *
 * Properti item menu:
 * - label          : Teks menu yang ditampilkan di sidebar
 * - route          : Nama route Laravel/Ziggy (`null` bila fitur belum diaktifkan)
 * - icon           : Kunci ikon SVG (`grid-4`, `layout-split`, `broadcast`, `users-group`, `id-card`, `door-room`, `open-book`, `map-pin`, `checklist`, `doc-fold`, `calendar-grid`, `portrait-badge`, `star`, `key`, `lock`)
 * - routeParams    : (Opsional) Parameter route/query untuk `route(name, params)`
 * - activePattern  : (Opsional) Pola `route().current(...)` khusus penanda menu aktif
 * - exactRoleMatch : (Opsional) Cegah double-highlight jika berbagi route dasar yang sama
 * - liveDot        : (Opsional) Tampilkan indikator titik hijau live di sisi kanan menu
 */
export const SIDEBAR_NAV = {
    admin: [
        {
            title: 'MAIN',
            items: [
                { label: 'Dashboard', route: 'dashboard', icon: 'grid-4' },
            ],
        },
        {
            title: 'MASTER DATA',
            items: [
                { label: 'Data Siswa', route: 'admin.siswa.index', icon: 'users-group' },
                { label: 'Data Guru & Staff', route: 'users.index', icon: 'id-card' },
                { label: 'Kelas & Rombel', route: 'kelas.index', icon: 'door-room' },
                { label: 'Mata Pelajaran', route: 'mapel.index', icon: 'open-book' },
            ],
        },
        {
            title: 'INFORMASI',
            items: [
                { label: 'Berita & Warta', route: 'admin.berita.index', icon: 'doc-fold' },
                { label: 'Landing Page & Guru', route: 'admin.landing-page.index', icon: 'doc-fold', activePattern: 'admin.landing-page.*' },
            ],
        },
        {
            title: 'ATTENDANCE',
            items: [
                { label: 'Rekap Presensi Pegawai', route: 'absen-harian.rekap', icon: 'map-pin' },
                { label: 'Rekap & Kegiatan Tendik', route: 'tendik.rekap.index', icon: 'doc-fold', activePattern: 'tendik.rekap.*' },
                { label: 'Rekap Presensi Siswa', route: 'admin.rekap-absensi.siswa', icon: 'checklist', activePattern: 'admin.rekap-absensi.*' },
                { label: 'Log Notifikasi WA', route: 'admin.notifikasi-wa.index', icon: 'broadcast', activePattern: 'admin.notifikasi-wa.*' },
            ],
        },
        {
            title: 'JADWAL & SESI',
            items: [
                { label: 'Matriks Jadwal KBM', route: 'jadwal.index', icon: 'calendar-grid' },
                { label: 'Jadwal Guru Piket', route: 'admin.guru-piket.index', icon: 'portrait-badge' },
            ],
        },
    ],
    guru: [
        {
            title: null,
            items: [
                { label: 'Dashboard Guru', route: 'dashboard', icon: 'layout-split' },
                { label: 'Presensi Mandiri', route: 'absen-harian.index', icon: 'portrait-badge' },
                { label: 'Presensi Siswa / KBM', route: 'guru.absen-sesi.index', icon: 'checklist' },
                { label: 'Jadwal Mengajar', route: 'guru.jadwal.index', icon: 'calendar-grid' },
            ],
        },
    ],
    tendik: [
        {
            title: 'PORTAL TENDIK',
            items: [
                { label: 'Dashboard Tendik', route: 'dashboard', icon: 'layout-split' },
                { label: 'Presensi Mandiri', route: 'absen-harian.index', icon: 'portrait-badge' },
                { label: 'Kegiatan Harian', route: 'tendik.kegiatan.index', icon: 'doc-fold', activePattern: 'tendik.kegiatan.*' },
                { label: 'Rekap Tendik', route: 'tendik.rekap.index', icon: 'checklist', activePattern: 'tendik.rekap.*' },
            ],
        },
    ],
    guru_piket: [
        {
            title: null,
            items: [
                { label: 'Dashboard Piket', route: 'dashboard', icon: 'layout-split' },
                { label: 'Presensi Mandiri', route: 'absen-harian.index', icon: 'portrait-badge' },
                { label: 'Presensi Siswa / KBM', route: 'guru.absen-sesi.index', icon: 'checklist' },
                { label: 'Jadwal Mengajar Pribadi', route: 'guru.jadwal.index', icon: 'calendar-grid' },
            ],
        },
    ],
    kepsek: [
        {
            title: 'MONITORING EKSEKUTIF',
            items: [
                { label: 'Dashboard Monitoring', route: 'dashboard', icon: 'grid-4' },
                { label: 'Rekap Presensi Pegawai', route: 'absen-harian.rekap', icon: 'map-pin' },
                { label: 'Rekap & Kegiatan Tendik', route: 'tendik.rekap.index', icon: 'doc-fold', activePattern: 'tendik.rekap.*' },
                { label: 'Rekap Presensi Siswa', route: 'kepsek.rekap-absensi.siswa', icon: 'checklist', activePattern: 'kepsek.rekap-absensi.*' },
            ],
        },
    ],
};

export function getSidebarNavByRole(role) {
    return SIDEBAR_NAV[role] ?? SIDEBAR_NAV.guru;
}
