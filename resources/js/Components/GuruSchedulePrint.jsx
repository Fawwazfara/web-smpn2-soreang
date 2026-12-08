import Modal from '@/Components/Modal';
import { CalendarDays, CalendarRange, Printer, X } from 'lucide-react';

const NAMA_HARI = {
    1: 'SENIN',
    2: 'SELASA',
    3: 'RABU',
    4: 'KAMIS',
    5: 'JUMAT',
    6: 'SABTU',
    7: 'MINGGU',
};

function formatWaktu(waktu) {
    if (!waktu) return '—';
    return String(waktu).slice(0, 5);
}

function formatJamKeRange(item) {
    const jam = item?.jam_pelajaran;
    const jumlahJam = item?.jumlah_jam ?? 1;
    const mulai = item?.jam_ke_mulai ?? jam?.jam_ke;
    const selesai = item?.jam_ke_selesai ?? jam?.jam_ke;

    if (jumlahJam > 1 && mulai != null && selesai != null) {
        return `${mulai}–${selesai} (${jumlahJam} JP)`;
    }

    return jam?.jam_ke ?? '—';
}

/**
 * Modal ringkas pilihan mode cetak jadwal guru (Hari Ini vs Mingguan).
 */
export function CetakJadwalModal({ show, onClose, onSelectMode, namaHariIni = 'Hari Ini' }) {
    return (
        <Modal show={show} onClose={onClose} maxWidth="sm">
            <div className="p-6 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-[#C5CEE3]">
                    <div className="flex items-center gap-2.5">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#143823] text-[#82F5C1]">
                            <Printer className="w-4 h-4 shrink-0" />
                        </span>
                        <div>
                            <h3 className="text-base font-bold text-[#111C2D]">Cetak Jadwal Mengajar</h3>
                            <p className="text-[11px] text-[#3F463F]">Pilih cakupan jadwal yang ingin dicetak</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                <div className="space-y-2.5">
                    <button
                        type="button"
                        onClick={() => onSelectMode('hariIni')}
                        className="w-full flex items-start gap-3 rounded-xl border border-[#C5CEE3] bg-[#F5F8FF] p-3.5 text-left hover:border-[#006C4A] hover:bg-[#E8EEFF] transition"
                    >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#E3F5EC] text-[#006C4A]">
                            <CalendarDays className="w-4 h-4 shrink-0" />
                        </span>
                        <div className="min-w-0">
                            <p className="text-xs font-bold text-[#111C2D]">
                                Cetak Jadwal Hari Ini ({namaHariIni})
                            </p>
                            <p className="text-[11px] text-[#3F463F] mt-0.5 leading-snug">
                                Hanya mencetak agenda mengajar pada hari aktif saat ini beserta tanggalnya.
                            </p>
                        </div>
                    </button>

                    <button
                        type="button"
                        onClick={() => onSelectMode('mingguan')}
                        className="w-full flex items-start gap-3 rounded-xl border border-[#C5CEE3] bg-[#F5F8FF] p-3.5 text-left hover:border-[#006C4A] hover:bg-[#E8EEFF] transition"
                    >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#143823] text-[#82F5C1]">
                            <CalendarRange className="w-4 h-4 shrink-0" />
                        </span>
                        <div className="min-w-0">
                            <p className="text-xs font-bold text-[#111C2D]">
                                Cetak Jadwal Mingguan (Senin – Jumat)
                            </p>
                            <p className="text-[11px] text-[#3F463F] mt-0.5 leading-snug">
                                Mencetak jadwal lengkap Senin sampai Jumat, terpisah rapi dalam blok tabel per hari.
                            </p>
                        </div>
                    </button>
                </div>
            </div>
        </Modal>
    );
}

/**
 * Tampilan khusus Print Preview (@media print) untuk jadwal mengajar guru.
 */
export function PrintJadwalSection({
    mode = 'hariIni',
    user,
    tahunAjaranAktif,
    jadwalHariIni = [],
    jadwalMingguan = {},
    hariIniIso = 1,
    tanggalLabel = '',
}) {
    const namaHariAktif = NAMA_HARI[hariIniIso] ?? 'HARI INI';

    return (
        <div className="hidden print:block space-y-6 text-[#111C2D]">
            {/* Kop & Identitas Guru */}
            <div className="border-b-2 border-[#111C2D] pb-4">
                <p className="text-[11px] font-bold uppercase tracking-widest text-[#3F463F]">
                    SMP Negeri 2 Soreang
                </p>
                <h1 className="text-xl font-extrabold text-[#111C2D] mt-0.5">
                    {mode === 'mingguan'
                        ? 'Jadwal Mengajar Mingguan Guru (Senin – Jumat)'
                        : `Jadwal Mengajar Guru — ${namaHariAktif}`}
                </h1>
                <div className="mt-2.5 grid grid-cols-2 gap-x-6 gap-y-1 text-xs">
                    <div>
                        <span className="text-[#3F463F]">Nama Guru: </span>
                        <span className="font-bold">{user?.nama ?? '—'}</span>
                    </div>
                    <div>
                        <span className="text-[#3F463F]">NIP / NUPTK: </span>
                        <span className="font-bold font-mono">{user?.username ?? '—'}</span>
                    </div>
                    <div>
                        <span className="text-[#3F463F]">Tahun Ajaran: </span>
                        <span className="font-bold">
                            {tahunAjaranAktif ? `${tahunAjaranAktif.nama} (${tahunAjaranAktif.semester})` : '—'}
                        </span>
                    </div>
                    <div>
                        <span className="text-[#3F463F]">{mode === 'mingguan' ? 'Cakupan: ' : 'Tanggal: '}</span>
                        <span className="font-bold">
                            {mode === 'mingguan' ? 'Senin – Jumat' : tanggalLabel || namaHariAktif}
                        </span>
                    </div>
                </div>
            </div>

            {mode === 'hariIni' ? (
                <div className="break-inside-avoid">
                    <div className="bg-slate-100 border border-slate-300 border-b-0 px-3.5 py-2 flex items-center justify-between">
                        <span className="text-xs font-extrabold tracking-wider uppercase text-[#111C2D]">
                            {namaHariAktif} {tanggalLabel ? `| ${tanggalLabel}` : ''}
                        </span>
                        <span className="text-[11px] font-semibold text-[#3F463F]">
                            {jadwalHariIni.reduce((sum, item) => sum + (item.jumlah_jam ?? item.durasi ?? 1), 0)} Jam Pelajaran
                        </span>
                    </div>
                    <table className="w-full border-collapse border border-slate-300 text-xs">
                        <thead>
                            <tr className="bg-slate-50">
                                <th className="border border-slate-300 px-3 py-2 text-center font-bold w-20">Jam Ke</th>
                                <th className="border border-slate-300 px-3 py-2 text-center font-bold w-32">Waktu</th>
                                <th className="border border-slate-300 px-3 py-2 text-left font-bold">Mata Pelajaran</th>
                                <th className="border border-slate-300 px-3 py-2 text-left font-bold w-28">Kelas</th>
                            </tr>
                        </thead>
                        <tbody>
                            {jadwalHariIni.length === 0 ? (
                                <tr>
                                    <td colSpan={4} className="border border-slate-300 px-3 py-5 text-center text-slate-500 italic">
                                        Tidak ada jadwal mengajar pada hari ini.
                                    </td>
                                </tr>
                            ) : (
                                jadwalHariIni.map((item) => {
                                    const jam = item.jam_pelajaran;
                                    const mapel = item.mapel;
                                    const kelas = item.kelas;
                                    return (
                                        <tr key={item.id}>
                                            <td className="border border-slate-300 px-3 py-2 text-center font-bold">
                                                {formatJamKeRange(item)}
                                            </td>
                                            <td className="border border-slate-300 px-3 py-2 text-center font-mono">
                                                {formatWaktu(jam?.mulai)} – {formatWaktu(jam?.selesai)}
                                            </td>
                                            <td className="border border-slate-300 px-3 py-2 font-semibold">
                                                {mapel?.nama ?? 'Mata Pelajaran'}
                                                {mapel?.kode ? ` (${mapel.kode})` : ''}
                                            </td>
                                            <td className="border border-slate-300 px-3 py-2 font-semibold">
                                                {kelas?.nama ? `Kelas ${kelas.nama}` : '—'}
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            ) : (
                <div className="space-y-6">
                    {[1, 2, 3, 4, 5].map((hari) => {
                        const slots = jadwalMingguan[hari] ?? [];
                        return (
                            <section key={hari} className="break-inside-avoid">
                                <div className="bg-slate-200 border border-slate-300 border-b-0 px-3.5 py-2 flex items-center justify-between">
                                    <h2 className="text-xs font-extrabold tracking-widest uppercase text-[#111C2D]">
                                        {NAMA_HARI[hari]}
                                    </h2>
                                    <span className="text-[11px] font-semibold text-[#3F463F]">
                                        {slots.reduce((sum, s) => sum + (s.jumlah_jam ?? s.durasi ?? 1), 0)} JP
                                    </span>
                                </div>
                                <table className="w-full border-collapse border border-slate-300 text-xs">
                                    <thead>
                                        <tr className="bg-slate-50">
                                            <th className="border border-slate-300 px-3 py-1.5 text-center font-bold w-20">Jam Ke</th>
                                            <th className="border border-slate-300 px-3 py-1.5 text-center font-bold w-32">Waktu</th>
                                            <th className="border border-slate-300 px-3 py-1.5 text-left font-bold">Mata Pelajaran</th>
                                            <th className="border border-slate-300 px-3 py-1.5 text-left font-bold w-28">Kelas</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {slots.length === 0 ? (
                                            <tr>
                                                <td colSpan={4} className="border border-slate-300 px-3 py-3 text-center text-slate-500 italic">
                                                    Tidak ada jadwal mengajar
                                                </td>
                                            </tr>
                                        ) : (
                                            slots.map((slot) => {
                                                const jam = slot.jam_pelajaran;
                                                const mapel = slot.mapel;
                                                const kelas = slot.kelas;
                                                return (
                                                    <tr key={slot.id}>
                                                        <td className="border border-slate-300 px-3 py-1.5 text-center font-bold">
                                                            {formatJamKeRange(slot)}
                                                        </td>
                                                        <td className="border border-slate-300 px-3 py-1.5 text-center font-mono">
                                                            {formatWaktu(jam?.mulai)} – {formatWaktu(jam?.selesai)}
                                                        </td>
                                                        <td className="border border-slate-300 px-3 py-1.5 font-semibold">
                                                            {mapel?.nama ?? 'Mata Pelajaran'}
                                                            {mapel?.kode ? ` (${mapel.kode})` : ''}
                                                        </td>
                                                        <td className="border border-slate-300 px-3 py-1.5 font-semibold">
                                                            {kelas?.nama ? `Kelas ${kelas.nama}` : '—'}
                                                        </td>
                                                    </tr>
                                                );
                                            })
                                        )}
                                    </tbody>
                                </table>
                            </section>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
