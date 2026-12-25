import { router } from '@inertiajs/react';
import axios from 'axios';
import React, { useMemo, useState } from 'react';
import {
    AlertTriangle,
    CheckCircle2,
    ChevronDown,
    ChevronUp,
    Download,
    FileSpreadsheet,
    MessageCircle,
    Upload,
    X,
    XCircle,
} from 'lucide-react';

function csvSafe(val) {
    const str = String(val ?? '');
    const escaped = str.replace(/"/g, '""');
    const guarded = /^[=+\-@\t\r]/.test(escaped) ? `'${escaped}` : escaped;
    return `"${guarded}"`;
}

export default function ImportWaWaliModal({ isOpen, onClose, onSuccess }) {
    const [file, setFile] = useState(null);
    const [analyzing, setAnalyzing] = useState(false);
    const [applying, setApplying] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [preview, setPreview] = useState(null);
    const [activeTab, setActiveTab] = useState('matched');
    const [overwriteExisting, setOverwriteExisting] = useState(false);
    const [showCoverage, setShowCoverage] = useState(false);
    const [matchedSelected, setMatchedSelected] = useState({});
    const [reviewSelected, setReviewSelected] = useState({});
    const [reviewTarget, setReviewTarget] = useState({});

    const resetState = () => {
        setFile(null);
        setAnalyzing(false);
        setApplying(false);
        setErrorMsg('');
        setPreview(null);
        setActiveTab('matched');
        setOverwriteExisting(false);
        setShowCoverage(false);
        setMatchedSelected({});
        setReviewSelected({});
        setReviewTarget({});
    };

    const handleClose = () => {
        if (analyzing || applying) return;
        resetState();
        onClose();
    };

    const handleAnalyze = async (e) => {
        e.preventDefault();
        if (!file) {
            setErrorMsg('Pilih file Excel (.xlsx, .xls, atau .csv) terlebih dahulu.');
            return;
        }

        const formData = new FormData();
        formData.append('file', file);

        setAnalyzing(true);
        setErrorMsg('');

        try {
            const { data } = await axios.post(route('admin.siswa.import-wa.preview'), formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });

            const initMatched = {};
            (data.matched || []).forEach((item) => {
                initMatched[item.row] = !item.is_same_phone;
            });

            const initReviewTarget = {};
            const initReviewSelected = {};
            (data.review || []).forEach((item) => {
                initReviewTarget[item.row] = item.siswa_id || '';
                initReviewSelected[item.row] = false;
            });

            setMatchedSelected(initMatched);
            setReviewTarget(initReviewTarget);
            setReviewSelected(initReviewSelected);
            setPreview(data);

            if ((data.matched || []).length > 0) setActiveTab('matched');
            else if ((data.review || []).length > 0) setActiveTab('review');
            else if ((data.already_saved || []).length > 0) setActiveTab('saved');
            else setActiveTab('unmatched');
        } catch (err) {
            const msg =
                err.response?.data?.errors?.file?.[0] ||
                err.response?.data?.message ||
                'Gagal membaca file Excel. Pastikan format file benar.';
            setErrorMsg(msg);
        } finally {
            setAnalyzing(false);
        }
    };

    const optionsById = useMemo(() => {
        return new Map((preview?.student_options || []).map((s) => [Number(s.id), s]));
    }, [preview]);

    const selectedItems = useMemo(() => {
        if (!preview) return [];
        const items = [];

        (preview.matched || []).forEach((row) => {
            if (!matchedSelected[row.row]) return;
            if (row.is_same_phone) return;
            if (row.already_has_phone && !overwriteExisting) return;
            items.push({ siswa_id: Number(row.siswa_id), no_hp_ortu: row.no_hp_ortu });
        });

        (preview.review || []).forEach((row) => {
            if (!reviewSelected[row.row]) return;
            const targetId = Number(reviewTarget[row.row]);
            if (!targetId) return;
            const student = optionsById.get(targetId);
            const existing = (student?.no_hp_ortu || '').trim();
            if (existing === row.no_hp_ortu) return;
            if (existing !== '' && !overwriteExisting) return;
            items.push({ siswa_id: targetId, no_hp_ortu: row.no_hp_ortu });
        });

        return items;
    }, [preview, optionsById, matchedSelected, reviewSelected, reviewTarget, overwriteExisting]);

    const footerHint = useMemo(() => {
        if (!preview) return '';
        if (selectedItems.length > 0) {
            return `${selectedItems.length} siswa siap diperbarui`;
        }
        const savedCount = preview.summary?.already_saved || 0;
        const matchedCount = preview.summary?.matched || 0;
        const reviewCount = preview.summary?.review || 0;

        if (matchedCount === 0 && reviewCount === 0 && savedCount > 0) {
            return 'Semua nomor valid di file sudah ada di database';
        }
        if (matchedCount > 0 && !overwriteExisting && (preview.matched || []).every((r) => r.already_has_phone)) {
            return 'Centang "Timpa nomor WA" untuk mengganti nomor lama';
        }
        if (reviewCount > 0) {
            return 'Centang baris di tab Perlu Konfirmasi untuk menyimpan';
        }
        return 'Tidak ada perubahan untuk disimpan';
    }, [preview, selectedItems.length, overwriteExisting]);

    const groupedStudentOptions = useMemo(() => {
        if (!preview?.student_options) return [];
        const groups = new Map();
        preview.student_options.forEach((s) => {
            const key = s.kelas || 'Tanpa Kelas';
            if (!groups.has(key)) groups.set(key, []);
            groups.get(key).push(s);
        });
        return Array.from(groups.entries());
    }, [preview]);

    const toggleAllMatched = (checked) => {
        if (!preview) return;
        const next = {};
        preview.matched.forEach((row) => {
            next[row.row] = checked && !row.is_same_phone;
        });
        setMatchedSelected(next);
    };

    const toggleAllReview = (checked) => {
        if (!preview) return;
        const next = {};
        preview.review.forEach((row) => {
            next[row.row] = checked && Boolean(reviewTarget[row.row]);
        });
        setReviewSelected(next);
    };

    const handleApply = () => {
        if (selectedItems.length === 0) {
            setErrorMsg('Belum ada siswa terpilih yang dapat diperbarui.');
            return;
        }

        setApplying(true);
        setErrorMsg('');

        router.post(
            route('admin.siswa.import-wa.apply'),
            {
                overwrite_existing: overwriteExisting,
                items: selectedItems,
            },
            {
                preserveScroll: true,
                onSuccess: (page) => {
                    const msg = page.props.flash?.success || `${selectedItems.length} nomor WA berhasil diperbarui.`;
                    resetState();
                    onSuccess?.(msg);
                    onClose();
                },
                onError: (errors) => {
                    setApplying(false);
                    const firstErr = Object.values(errors)[0] || 'Gagal menyimpan pembaruan nomor WA.';
                    setErrorMsg(String(firstErr));
                },
            }
        );
    };

    const handleDownloadSkipped = () => {
        if (!preview?.unmatched?.length) return;
        const header = ['Baris', 'Nama di Excel', 'Kelas di Excel', 'Isi Kolom WA', 'Alasan'];
        const lines = [header.map(csvSafe).join(',')];
        preview.unmatched.forEach((row) => {
            lines.push(
                [row.row, row.nama_raw, row.kelas_raw, row.phone_raw, row.reason].map(csvSafe).join(',')
            );
        });
        const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'daftar-wa-wali-dilewati.csv';
        a.click();
        URL.revokeObjectURL(url);
    };

    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 bg-[#111C2D]/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto overscroll-contain"
            onClick={handleClose}
        >
            <div
                className="bg-[#E8EEFF] rounded-[24px] w-full max-w-4xl shadow-2xl overflow-hidden flex flex-col my-auto max-h-[92vh] border border-[#C5CEE3]"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="px-6 py-5 bg-[#F5F8FF] border-b border-[#C5CEE3] flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-xl bg-[#143823] text-[#82F5C1] flex items-center justify-center shrink-0">
                            <MessageCircle className="w-5 h-5" />
                        </div>
                        <div>
                            <h3 className="text-[20px] font-bold text-[#111C2D]">Update Nomor WA Wali Murid</h3>
                            <p className="text-[13px] text-[#3F463F] mt-0.5">
                                Upload file Google Form atau Excel bertahap untuk mencocokkan dan memperbarui nomor WhatsApp orang tua.
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={handleClose}
                        className="p-1.5 rounded-full hover:bg-[#CFD9F0] text-[#3F463F] hover:text-[#111C2D] transition-colors cursor-pointer"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {!preview ? (
                    <form onSubmit={handleAnalyze} className="p-6 flex flex-col gap-4 overflow-y-auto">
                        <div className="bg-[#F5F8FF] border border-[#C5CEE3] rounded-[20px] p-4 flex flex-col gap-2 text-[13px] text-[#3F463F]">
                            <div className="flex items-center gap-2 font-bold text-[#143823]">
                                <FileSpreadsheet className="w-4 h-4 text-[#006C4A]" />
                                <span>Format File yang Didukung</span>
                            </div>
                            <ul className="list-disc pl-5 space-y-1">
                                <li>Export Google Form (kolom <strong className="text-[#111C2D]">Nama Lengkap Murid</strong>, <strong className="text-[#111C2D]">Kelas</strong>, <strong className="text-[#111C2D]">Nomor WA Orang Tua / Wali</strong>) — tanpa NIS tetap didukung.</li>
                                <li>Otomatis merapikan format <code className="bg-[#E8EEFF] px-1 rounded">8.95E+11</code>, <code className="bg-[#E8EEFF] px-1 rounded">+62</code>, <code className="bg-[#E8EEFF] px-1 rounded">8xxx</code>, spasi/strip, dan multi-nomor dipisah <code className="bg-[#E8EEFF] px-1 rounded">/</code>.</li>
                                <li>Tahap pertama hanya menampilkan <strong className="text-[#111C2D]">preview pencocokan</strong> — database tidak berubah sampai Anda klik Simpan.</li>
                            </ul>
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <label className="text-[14px] font-semibold text-[#111C2D]">
                                Pilih File Excel / CSV <span className="text-[#C41E1E]">*</span>
                            </label>
                            <input
                                type="file"
                                accept=".xlsx,.xls,.csv"
                                onChange={(e) => {
                                    setFile(e.target.files?.[0] || null);
                                    setErrorMsg('');
                                }}
                                className="w-full bg-[#F5F8FF] border border-[#C5CEE3] px-3.5 py-2.5 rounded-lg text-[13px] text-[#111C2D] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#006C4A] cursor-pointer"
                            />
                            <span className="text-[11px] text-[#3F463F]">Maksimal 5 MB (.xlsx, .xls, .csv).</span>
                        </div>

                        {errorMsg && (
                            <div className="bg-[#C41E1E]/10 border border-[#C41E1E]/30 rounded-xl p-3 text-[13px] text-[#C41E1E] font-medium">
                                {errorMsg}
                            </div>
                        )}

                        <div className="flex items-center justify-end gap-3 pt-2">
                            <button
                                type="button"
                                onClick={handleClose}
                                className="px-5 py-2.5 rounded-lg bg-[#F5F8FF] border border-[#C5CEE3] hover:bg-[#CFD9F0]/60 text-[#111C2D] font-semibold text-[14px] cursor-pointer"
                            >
                                Batal
                            </button>
                            <button
                                type="submit"
                                disabled={analyzing || !file}
                                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#002114] hover:bg-[#143823] text-white font-semibold text-[14px] disabled:opacity-50 cursor-pointer"
                            >
                                <Upload className="w-4 h-4" />
                                <span>{analyzing ? 'Menganalisis...' : 'Analisis & Preview'}</span>
                            </button>
                        </div>
                    </form>
                ) : (
                    <div className="flex flex-col flex-1 min-h-0">
                        <div className="p-5 pb-3 flex flex-col gap-3 border-b border-[#C5CEE3]">
                            {(preview.summary.already_saved || 0) > 0 && (
                                <div className="bg-[#E8F5E9] border border-[#006C4A]/30 rounded-2xl px-4 py-2.5 flex items-center gap-2.5 text-[13px] text-[#002114]">
                                    <CheckCircle2 className="w-4 h-4 shrink-0 text-[#006C4A]" />
                                    {preview.summary.matched === 0 && preview.summary.review === 0 ? (
                                        <span>
                                            <strong>Semua {preview.summary.already_saved} nomor valid di file ini sudah tersimpan di database.</strong> Tidak ada data baru yang perlu diupdate.
                                        </span>
                                    ) : (
                                        <span>
                                            <strong>{preview.summary.already_saved} nomor sudah tersimpan</strong> dan otomatis dipindahkan ke tab <em>Sudah Ada</em> (termasuk baris yang sebelumnya sudah Anda konfirmasi).
                                        </span>
                                    )}
                                </div>
                            )}

                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('matched')}
                                    className={`p-3 rounded-2xl border text-left transition-colors cursor-pointer ${
                                        activeTab === 'matched'
                                            ? 'bg-[#143823] border-[#143823] text-white'
                                            : 'bg-[#F5F8FF] border-[#C5CEE3] text-[#111C2D] hover:bg-white'
                                    }`}
                                >
                                    <div className="flex items-center justify-between gap-1">
                                        <span className="text-[11px] uppercase font-bold opacity-80">Baru / Beda</span>
                                        <CheckCircle2 className={`w-4 h-4 shrink-0 ${activeTab === 'matched' ? 'text-[#82F5C1]' : 'text-[#006C4A]'}`} />
                                    </div>
                                    <div className="text-[24px] font-extrabold tabular-nums mt-1">{preview.summary.matched}</div>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setActiveTab('review')}
                                    className={`p-3 rounded-2xl border text-left transition-colors cursor-pointer ${
                                        activeTab === 'review'
                                            ? 'bg-[#263147] border-[#263147] text-white'
                                            : 'bg-[#F5F8FF] border-[#C5CEE3] text-[#111C2D] hover:bg-white'
                                    }`}
                                >
                                    <div className="flex items-center justify-between gap-1">
                                        <span className="text-[11px] uppercase font-bold opacity-80">Konfirmasi</span>
                                        <AlertTriangle className={`w-4 h-4 shrink-0 ${activeTab === 'review' ? 'text-[#82F5C1]' : 'text-amber-600'}`} />
                                    </div>
                                    <div className="text-[24px] font-extrabold tabular-nums mt-1">{preview.summary.review}</div>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setActiveTab('saved')}
                                    className={`p-3 rounded-2xl border text-left transition-colors cursor-pointer ${
                                        activeTab === 'saved'
                                            ? 'bg-[#006C4A] border-[#006C4A] text-white'
                                            : 'bg-[#F5F8FF] border-[#C5CEE3] text-[#111C2D] hover:bg-white'
                                    }`}
                                >
                                    <div className="flex items-center justify-between gap-1">
                                        <span className="text-[11px] uppercase font-bold opacity-80">Sudah Ada</span>
                                        <CheckCircle2 className={`w-4 h-4 shrink-0 ${activeTab === 'saved' ? 'text-[#82F5C1]' : 'text-[#006C4A]'}`} />
                                    </div>
                                    <div className="text-[24px] font-extrabold tabular-nums mt-1">{preview.summary.already_saved || 0}</div>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setActiveTab('unmatched')}
                                    className={`p-3 rounded-2xl border text-left transition-colors cursor-pointer ${
                                        activeTab === 'unmatched'
                                            ? 'bg-[#C41E1E] border-[#C41E1E] text-white'
                                            : 'bg-[#F5F8FF] border-[#C5CEE3] text-[#111C2D] hover:bg-white'
                                    }`}
                                >
                                    <div className="flex items-center justify-between gap-1">
                                        <span className="text-[11px] uppercase font-bold opacity-80">Invalid</span>
                                        <XCircle className={`w-4 h-4 shrink-0 ${activeTab === 'unmatched' ? 'text-white' : 'text-[#C41E1E]'}`} />
                                    </div>
                                    <div className="text-[24px] font-extrabold tabular-nums mt-1">{preview.summary.unmatched}</div>
                                </button>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <label className="inline-flex items-center gap-2 text-[13px] font-medium text-[#111C2D] cursor-pointer select-none">
                                    <input
                                        type="checkbox"
                                        checked={overwriteExisting}
                                        onChange={(e) => setOverwriteExisting(e.target.checked)}
                                        className="rounded border-[#C5CEE3] text-[#006C4A] focus:ring-[#006C4A]"
                                    />
                                    <span>Timpa nomor WA yang sudah ada di database</span>
                                </label>

                                <button
                                    type="button"
                                    onClick={() => setShowCoverage((prev) => !prev)}
                                    className="inline-flex items-center gap-1.5 text-[12px] font-bold text-[#006C4A] hover:text-[#143823] cursor-pointer"
                                >
                                    <span>Kelengkapan WA per Kelas</span>
                                    {showCoverage ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                                </button>
                            </div>

                            {showCoverage && preview.class_coverage?.length > 0 && (
                                <div className="bg-[#F5F8FF] border border-[#C5CEE3] rounded-2xl p-3 grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2.5 max-h-40 overflow-y-auto">
                                    {preview.class_coverage.map((k) => {
                                        const pct = k.total > 0 ? Math.round((k.sudah_wa / k.total) * 100) : 0;
                                        return (
                                            <div key={k.id} className="bg-white border border-[#C5CEE3] rounded-xl p-2 flex flex-col gap-1">
                                                <div className="flex items-center justify-between text-[11px] font-bold text-[#111C2D]">
                                                    <span>{k.nama}</span>
                                                    <span className="tabular-nums text-[#3F463F]">
                                                        {k.sudah_wa}/{k.total}
                                                    </span>
                                                </div>
                                                <div className="h-1.5 w-full rounded-full bg-[#E8EEFF] overflow-hidden">
                                                    <div
                                                        className="h-full rounded-full bg-[#006C4A]"
                                                        style={{ width: `${pct}%` }}
                                                    />
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}

                            {errorMsg && (
                                <div className="bg-[#C41E1E]/10 border border-[#C41E1E]/30 rounded-xl px-3 py-2 text-[12px] text-[#C41E1E] font-medium">
                                    {errorMsg}
                                </div>
                            )}
                        </div>

                        <div className="flex-1 overflow-y-auto bg-[#F5F8FF]">
                            {activeTab === 'matched' && (
                                <table className="w-full text-left border-collapse text-[13px]">
                                    <thead className="sticky top-0 bg-[#E8EEFF] border-b border-[#C5CEE3] text-[11px] uppercase font-bold text-[#3F463F] z-10">
                                        <tr>
                                            <th className="py-2.5 px-4 w-10">
                                                <input
                                                    type="checkbox"
                                                    checked={
                                                        preview.matched.length > 0 &&
                                                        preview.matched.every((r) => r.is_same_phone || matchedSelected[r.row])
                                                    }
                                                    onChange={(e) => toggleAllMatched(e.target.checked)}
                                                    className="rounded border-[#C5CEE3] text-[#006C4A] focus:ring-[#006C4A]"
                                                />
                                            </th>
                                            <th className="py-2.5 px-3">Data di File</th>
                                            <th className="py-2.5 px-3">Siswa di Database</th>
                                            <th className="py-2.5 px-3">Nomor WA</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#C5CEE3]/60 text-[#111C2D]">
                                        {preview.matched.length > 0 ? (
                                            preview.matched.map((row) => (
                                                <tr key={row.row} className="hover:bg-white/70">
                                                    <td className="py-2.5 px-4">
                                                        <input
                                                            type="checkbox"
                                                            disabled={row.is_same_phone || (row.already_has_phone && !overwriteExisting)}
                                                            checked={Boolean(matchedSelected[row.row]) && !row.is_same_phone}
                                                            onChange={(e) =>
                                                                setMatchedSelected((prev) => ({
                                                                    ...prev,
                                                                    [row.row]: e.target.checked,
                                                                }))
                                                            }
                                                            className="rounded border-[#C5CEE3] text-[#006C4A] focus:ring-[#006C4A] disabled:opacity-40"
                                                        />
                                                    </td>
                                                    <td className="py-2.5 px-3">
                                                        <div className="font-semibold">{row.nama_raw}</div>
                                                        <div className="text-[11px] text-[#3F463F]">
                                                            Baris {row.row} · Kelas {row.kelas_raw || '-'}
                                                        </div>
                                                    </td>
                                                    <td className="py-2.5 px-3">
                                                        <div className="font-semibold text-[#143823]">{row.siswa_nama}</div>
                                                        <div className="text-[11px] text-[#3F463F]">
                                                            NIS {row.siswa_nis} · Kelas {row.siswa_kelas} · {row.reason}
                                                        </div>
                                                    </td>
                                                    <td className="py-2.5 px-3">
                                                        <div className="font-mono font-semibold text-[#002114]">{row.no_hp_ortu}</div>
                                                        {row.is_same_phone && (
                                                            <span className="text-[11px] text-[#3F463F]">Sudah sama</span>
                                                        )}
                                                        {!row.is_same_phone && row.already_has_phone && (
                                                            <div className="text-[11px] text-amber-700">
                                                                Lama: <span className="font-mono">{row.existing_no_hp_ortu}</span>
                                                                {!overwriteExisting ? ' (dilewati)' : ' (akan ditimpa)'}
                                                            </div>
                                                        )}
                                                        {row.catatan_nomor && (
                                                            <div className="text-[11px] text-[#006C4A] mt-0.5">{row.catatan_nomor}</div>
                                                        )}
                                                    </td>
                                                </tr>
                                            ))
                                        ) : (
                                            <tr>
                                                <td colSpan="4" className="py-10 text-center text-[#3F463F]">
                                                    Tidak ada baris yang cocok persis.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            )}

                            {activeTab === 'review' && (
                                <table className="w-full text-left border-collapse text-[13px]">
                                    <thead className="sticky top-0 bg-[#E8EEFF] border-b border-[#C5CEE3] text-[11px] uppercase font-bold text-[#3F463F] z-10">
                                        <tr>
                                            <th className="py-2.5 px-4 w-10">
                                                <input
                                                    type="checkbox"
                                                    checked={
                                                        preview.review.length > 0 &&
                                                        preview.review.every((r) => reviewSelected[r.row])
                                                    }
                                                    onChange={(e) => toggleAllReview(e.target.checked)}
                                                    className="rounded border-[#C5CEE3] text-[#006C4A] focus:ring-[#006C4A]"
                                                />
                                            </th>
                                            <th className="py-2.5 px-3">Data di File</th>
                                            <th className="py-2.5 px-3">Pilih Siswa Tujuan</th>
                                            <th className="py-2.5 px-3">Nomor WA</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#C5CEE3]/60 text-[#111C2D]">
                                        {preview.review.length > 0 ? (
                                            preview.review.map((row) => (
                                                <tr key={row.row} className="hover:bg-white/70">
                                                    <td className="py-2.5 px-4">
                                                        <input
                                                            type="checkbox"
                                                            checked={Boolean(reviewSelected[row.row])}
                                                            onChange={(e) =>
                                                                setReviewSelected((prev) => ({
                                                                    ...prev,
                                                                    [row.row]: e.target.checked,
                                                                }))
                                                            }
                                                            className="rounded border-[#C5CEE3] text-[#006C4A] focus:ring-[#006C4A]"
                                                        />
                                                    </td>
                                                    <td className="py-2.5 px-3 align-top">
                                                        <div className="font-semibold">{row.nama_raw}</div>
                                                        <div className="text-[11px] text-[#3F463F]">
                                                            Baris {row.row} · Kelas {row.kelas_raw || '-'}
                                                        </div>
                                                        <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                                                            {row.reason}
                                                        </span>
                                                    </td>
                                                    <td className="py-2.5 px-3 align-top">
                                                        <select
                                                            value={reviewTarget[row.row] || ''}
                                                            onChange={(e) => {
                                                                const val = e.target.value;
                                                                setReviewTarget((prev) => ({ ...prev, [row.row]: val }));
                                                                if (val) {
                                                                    setReviewSelected((prev) => ({ ...prev, [row.row]: true }));
                                                                }
                                                            }}
                                                            className="w-full max-w-xs bg-white border border-[#C5CEE3] px-2.5 py-1.5 rounded-lg text-[12px] text-[#111C2D] focus:outline-none focus:ring-2 focus:ring-[#006C4A]"
                                                        >
                                                            <option value="">-- Abaikan --</option>
                                                            {row.candidates?.length > 0 && (
                                                                <optgroup label="Saran Terdekat">
                                                                    {row.candidates.map((c) => (
                                                                        <option key={`cand-${c.id}`} value={c.id}>
                                                                            {c.nama} ({c.kelas} · {Math.round(c.score)}%)
                                                                        </option>
                                                                    ))}
                                                                </optgroup>
                                                            )}
                                                            {groupedStudentOptions.map(([kelasNama, list]) => (
                                                                <optgroup key={kelasNama} label={`Kelas ${kelasNama}`}>
                                                                    {list.map((s) => (
                                                                        <option key={s.id} value={s.id}>
                                                                            {s.nama} ({s.nis})
                                                                        </option>
                                                                    ))}
                                                                </optgroup>
                                                            ))}
                                                        </select>
                                                    </td>
                                                    <td className="py-2.5 px-3 align-top">
                                                        <div className="font-mono font-semibold text-[#002114]">{row.no_hp_ortu}</div>
                                                        {(() => {
                                                            const targetStudent = optionsById.get(Number(reviewTarget[row.row]));
                                                            const existing = (targetStudent?.no_hp_ortu || '').trim();
                                                            if (existing && existing === row.no_hp_ortu) {
                                                                return <div className="text-[11px] text-[#006C4A] font-semibold mt-0.5">Sudah sama di database</div>;
                                                            }
                                                            if (existing && !overwriteExisting) {
                                                                return <div className="text-[11px] text-amber-700 mt-0.5">Lama: <span className="font-mono">{existing}</span> (dilewati)</div>;
                                                            }
                                                            if (existing && overwriteExisting) {
                                                                return <div className="text-[11px] text-amber-700 mt-0.5">Lama: <span className="font-mono">{existing}</span> (akan ditimpa)</div>;
                                                            }
                                                            return null;
                                                        })()}
                                                        {row.catatan_nomor && (
                                                            <div className="text-[11px] text-[#006C4A] mt-0.5">{row.catatan_nomor}</div>
                                                        )}
                                                    </td>
                                                </tr>
                                            ))
                                        ) : (
                                            <tr>
                                                <td colSpan="4" className="py-10 text-center text-[#3F463F]">
                                                    Tidak ada baris yang perlu konfirmasi manual.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            )}

                            {activeTab === 'saved' && (
                                <table className="w-full text-left border-collapse text-[13px]">
                                    <thead className="sticky top-0 bg-[#E8EEFF] border-b border-[#C5CEE3] text-[11px] uppercase font-bold text-[#3F463F] z-10">
                                        <tr>
                                            <th className="py-2.5 px-4 w-16">Baris</th>
                                            <th className="py-2.5 px-3">Data di File</th>
                                            <th className="py-2.5 px-3">Siswa di Database</th>
                                            <th className="py-2.5 px-3">Nomor WA Tersimpan</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#C5CEE3]/60 text-[#111C2D]">
                                        {(preview.already_saved || []).length > 0 ? (
                                            preview.already_saved.map((row, idx) => (
                                                <tr key={`${row.row}-${idx}`} className="hover:bg-white/70">
                                                    <td className="py-2.5 px-4 tabular-nums">{row.row}</td>
                                                    <td className="py-2.5 px-3">
                                                        <div className="font-medium">{row.nama_raw}</div>
                                                        <div className="text-[11px] text-[#3F463F]">Kelas {row.kelas_raw || '-'}</div>
                                                    </td>
                                                    <td className="py-2.5 px-3">
                                                        <div className="font-semibold text-[#143823]">{row.siswa_nama}</div>
                                                        <div className="text-[11px] text-[#3F463F]">
                                                            NIS {row.siswa_nis} · Kelas {row.siswa_kelas}
                                                        </div>
                                                    </td>
                                                    <td className="py-2.5 px-3">
                                                        <div className="font-mono font-semibold text-[#006C4A]">{row.no_hp_ortu}</div>
                                                        <div className="text-[11px] text-[#006C4A]">Sudah sama persis</div>
                                                    </td>
                                                </tr>
                                            ))
                                        ) : (
                                            <tr>
                                                <td colSpan="4" className="py-10 text-center text-[#3F463F]">
                                                    Belum ada nomor di file ini yang tersimpan sebelumnya.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            )}

                            {activeTab === 'unmatched' && (
                                <div className="flex flex-col">
                                    {preview.unmatched.length > 0 && (
                                        <div className="px-4 py-2.5 bg-white/70 border-b border-[#C5CEE3] flex items-center justify-between">
                                            <span className="text-[12px] text-[#3F463F]">
                                                Baris di bawah ini otomatis dilewati dan dapat dikirim ke wali kelas untuk dilengkapi.
                                            </span>
                                            <button
                                                type="button"
                                                onClick={handleDownloadSkipped}
                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E8EEFF] hover:bg-[#CFD9F0] border border-[#C5CEE3] text-[#111C2D] text-[12px] font-semibold cursor-pointer"
                                            >
                                                <Download className="w-3.5 h-3.5" />
                                                <span>Download CSV</span>
                                            </button>
                                        </div>
                                    )}
                                    <table className="w-full text-left border-collapse text-[13px]">
                                        <thead className="sticky top-0 bg-[#E8EEFF] border-b border-[#C5CEE3] text-[11px] uppercase font-bold text-[#3F463F]">
                                            <tr>
                                                <th className="py-2.5 px-4 w-16">Baris</th>
                                                <th className="py-2.5 px-3">Nama di File</th>
                                                <th className="py-2.5 px-3">Kelas</th>
                                                <th className="py-2.5 px-3">Isi Kolom WA</th>
                                                <th className="py-2.5 px-3">Alasan</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-[#C5CEE3]/60 text-[#111C2D]">
                                            {preview.unmatched.length > 0 ? (
                                                preview.unmatched.map((row, idx) => (
                                                    <tr key={`${row.row}-${idx}`}>
                                                        <td className="py-2.5 px-4 tabular-nums">{row.row}</td>
                                                        <td className="py-2.5 px-3 font-medium">{row.nama_raw || '-'}</td>
                                                        <td className="py-2.5 px-3">{row.kelas_raw || '-'}</td>
                                                        <td className="py-2.5 px-3 font-mono text-[12px]">{row.phone_raw || '-'}</td>
                                                        <td className="py-2.5 px-3 text-[12px] text-[#C41E1E]">{row.reason}</td>
                                                    </tr>
                                                ))
                                            ) : (
                                                <tr>
                                                    <td colSpan="5" className="py-10 text-center text-[#3F463F]">
                                                        Semua baris berhasil dikenali.
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>

                        <div className="px-6 py-4 bg-[#E8EEFF] border-t border-[#C5CEE3] flex flex-wrap items-center justify-between gap-3">
                            <button
                                type="button"
                                disabled={applying}
                                onClick={() => {
                                    setPreview(null);
                                    setErrorMsg('');
                                }}
                                className="px-4 py-2 rounded-lg bg-[#F5F8FF] border border-[#C5CEE3] hover:bg-white text-[#111C2D] text-[13px] font-semibold cursor-pointer"
                            >
                                Ganti File
                            </button>

                            <div className="flex items-center gap-3">
                                <span className="text-[13px] font-semibold text-[#3F463F] tabular-nums">
                                    {footerHint}
                                </span>
                                <button
                                    type="button"
                                    disabled={applying || selectedItems.length === 0}
                                    onClick={handleApply}
                                    className="px-5 py-2.5 rounded-lg bg-[#002114] hover:bg-[#143823] text-white text-[14px] font-semibold disabled:opacity-50 cursor-pointer"
                                >
                                    {applying
                                        ? 'Menyimpan...'
                                        : selectedItems.length === 0 && (preview.summary.already_saved || 0) > 0 && preview.summary.matched === 0 && preview.summary.review === 0
                                            ? 'Sudah Tersimpan'
                                            : `Simpan ${selectedItems.length} Nomor WA`}
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

