<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreJamPelajaranRequest;
use App\Http\Requests\UpdateJamPelajaranRequest;
use App\Models\JamPelajaran;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class JamPelajaranController extends Controller
{
    /**
     * Store a newly created time slot.
     */
    public function store(StoreJamPelajaranRequest $request): RedirectResponse
    {
        $validated = $request->validated();
        $cakupan = $validated['cakupan_hari'] ?? 'single';
        unset($validated['cakupan_hari']);

        $targetDays = match ($cakupan) {
            'senin-kamis' => [1, 2, 3, 4],
            'seminggu' => [1, 2, 3, 4, 5],
            default => [(int) $validated['hari']],
        };

        DB::transaction(function () use ($targetDays, $validated): void {
            foreach ($targetDays as $targetHari) {
                JamPelajaran::create([
                    ...$validated,
                    'hari' => $targetHari,
                    'kelompok_hari' => $targetHari === 5 ? 'jumat' : 'senin-kamis',
                ]);
            }
        });

        $msg = count($targetDays) > 1
            ? 'Slot jam pelajaran berhasil diterapkan ke ' . count($targetDays) . ' hari.'
            : 'Slot jam pelajaran berhasil ditambahkan.';

        if ($request->input('redirect_to') === 'jadwal') {
            return back()->with('success', $msg);
        }

        return redirect()->route('mapel.index', ['tab' => 'jam'])
            ->with('message', $msg);
    }

    /**
     * Update the specified time slot.
     */
    public function update(UpdateJamPelajaranRequest $request, JamPelajaran $jamPelajaran): RedirectResponse
    {
        $validated = $request->validated();
        $cakupan = $validated['cakupan_hari'] ?? 'single';
        unset($validated['cakupan_hari']);

        $targetDays = match ($cakupan) {
            'senin-kamis' => [1, 2, 3, 4],
            'seminggu' => [1, 2, 3, 4, 5],
            default => [(int) $validated['hari']],
        };

        DB::transaction(function () use ($jamPelajaran, $targetDays, $validated): void {
            $jamPelajaran->update($validated);

            foreach ($targetDays as $targetHari) {
                if ((int) $targetHari === (int) $jamPelajaran->hari) {
                    continue;
                }
                JamPelajaran::create([
                    ...$validated,
                    'hari' => $targetHari,
                    'kelompok_hari' => $targetHari === 5 ? 'jumat' : 'senin-kamis',
                ]);
            }
        });

        $msg = count($targetDays) > 1
            ? 'Slot jam pelajaran berhasil diperbarui dan diterapkan ke ' . count($targetDays) . ' hari.'
            : 'Slot jam pelajaran berhasil diperbarui.';

        if ($request->input('redirect_to') === 'jadwal') {
            return back()->with('success', $msg);
        }

        return redirect()->route('mapel.index', ['tab' => 'jam'])
            ->with('message', $msg);
    }

    /**
     * Apply an existing time slot to all weekdays (Senin - Jumat) with per-day conflict validation.
     */
    public function applyWeek(Request $request, JamPelajaran $jamPelajaran): RedirectResponse
    {
        $hariNames = [1 => 'Senin', 2 => 'Selasa', 3 => 'Rabu', 4 => 'Kamis', 5 => 'Jumat'];
        $mulai = substr((string) $jamPelajaran->mulai, 0, 5);
        $selesai = substr((string) $jamPelajaran->selesai, 0, 5);
        $remainingDays = array_values(array_filter([1, 2, 3, 4, 5], fn ($d) => $d !== (int) $jamPelajaran->hari));

        foreach ($remainingDays as $targetHari) {
            $namaHari = $hariNames[$targetHari] ?? "Hari {$targetHari}";

            $jamKeExists = JamPelajaran::query()
                ->where('sesi', $jamPelajaran->sesi)
                ->where('hari', $targetHari)
                ->where('jam_ke', $jamPelajaran->jam_ke)
                ->exists();

            if ($jamKeExists) {
                $errMsg = "Gagal menerapkan ke 1 minggu. Bentrok pada hari {$namaHari}: Jam Ke-{$jamPelajaran->jam_ke} sudah ada pada sesi {$jamPelajaran->sesi}.";
                if ($request->input('redirect_to') === 'jadwal') {
                    return back()->with('error', $errMsg);
                }
                throw ValidationException::withMessages(['jam_pelajaran' => $errMsg]);
            }

            $overlap = JamPelajaran::query()
                ->where('sesi', $jamPelajaran->sesi)
                ->where('hari', $targetHari)
                ->where(function ($q) use ($mulai, $selesai) {
                    $q->where('mulai', '<', $selesai)
                      ->where('selesai', '>', $mulai);
                })
                ->first();

            if ($overlap) {
                $ovMulai = substr((string) $overlap->mulai, 0, 5);
                $ovSelesai = substr((string) $overlap->selesai, 0, 5);
                $errMsg = "Gagal menerapkan ke 1 minggu. Bentrok pada hari {$namaHari}: waktu {$mulai}–{$selesai} tumpang tindih dengan Jam Ke-{$overlap->jam_ke} ({$ovMulai}–{$ovSelesai}).";
                if ($request->input('redirect_to') === 'jadwal') {
                    return back()->with('error', $errMsg);
                }
                throw ValidationException::withMessages(['jam_pelajaran' => $errMsg]);
            }
        }

        DB::transaction(function () use ($remainingDays, $jamPelajaran): void {
            foreach ($remainingDays as $targetHari) {
                JamPelajaran::create([
                    'sesi' => $jamPelajaran->sesi,
                    'hari' => $targetHari,
                    'kelompok_hari' => $targetHari === 5 ? 'jumat' : 'senin-kamis',
                    'jam_ke' => $jamPelajaran->jam_ke,
                    'mulai' => $jamPelajaran->mulai,
                    'selesai' => $jamPelajaran->selesai,
                    'jenis_kegiatan' => $jamPelajaran->jenis_kegiatan,
                ]);
            }
        });

        $msg = "Slot Jam Ke-{$jamPelajaran->jam_ke} ({$mulai}–{$selesai}) berhasil diterapkan ke 1 minggu (Senin–Jumat).";

        if ($request->input('redirect_to') === 'jadwal') {
            return back()->with('success', $msg);
        }

        return redirect()->route('mapel.index', ['tab' => 'jam'])
            ->with('message', $msg);
    }

    /**
     * Remove the specified time slot.
     */
    public function destroy(JamPelajaran $jamPelajaran): RedirectResponse
    {
        if ($jamPelajaran->jadwalSlot()->exists() || $jamPelajaran->sesi()->exists()) {
            throw ValidationException::withMessages([
                'jam_pelajaran' => 'Slot jam pelajaran tidak dapat dihapus karena masih digunakan dalam jadwal atau sesi.',
            ]);
        }

        $jamPelajaran->delete();

        if (request()->input('redirect_to') === 'jadwal') {
            return back()->with('success', 'Slot jam pelajaran berhasil dihapus.');
        }

        return redirect()->route('mapel.index', ['tab' => 'jam'])
            ->with('message', 'Slot jam pelajaran berhasil dihapus.');
    }

    /**
     * Generate multiple non-overlapping time slots automatically for a day group.
     */
    public function generate(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'kelompok_hari' => ['required', 'string', Rule::in(['senin-kamis', 'jumat'])],
            'sesi' => ['required', 'string', Rule::in(['pagi', 'siang'])],
            'jam_mulai_awal' => ['required', 'date_format:H:i'],
            'jumlah_jam' => ['required', 'integer', 'min:1', 'max:15'],
            'durasi_menit' => ['required', 'integer', 'min:15', 'max:90'],
            'sisip_istirahat' => ['sometimes', 'boolean'],
            'istirahat_setelah_jam' => ['nullable', 'integer', 'min:1', 'max:14'],
            'durasi_istirahat' => ['nullable', 'integer', 'min:5', 'max:60'],
        ], [
            'jam_mulai_awal.required' => 'Jam mulai awal wajib diisi.',
            'jam_mulai_awal.date_format' => 'Format jam mulai awal harus JJ:MM.',
            'jumlah_jam.required' => 'Jumlah jam pelajaran wajib diisi.',
            'durasi_menit.required' => 'Durasi per jam wajib diisi.',
        ]);

        $kelompokHari = $validated['kelompok_hari'];
        $sesi = $validated['sesi'];
        $targetDays = $kelompokHari === 'jumat' ? [5] : [1, 2, 3, 4];
        $jumlahJam = (int) $validated['jumlah_jam'];
        $durasiMenit = (int) $validated['durasi_menit'];
        $sisipIstirahat = $request->boolean('sisip_istirahat');
        $istirahatSetelah = (int) ($validated['istirahat_setelah_jam'] ?? 0);
        $durasiIstirahat = (int) ($validated['durasi_istirahat'] ?? 15);

        $cursor = Carbon::createFromFormat('H:i', $validated['jam_mulai_awal']);
        $slotsToCreate = [];

        for ($i = 1; $i <= $jumlahJam; $i++) {
            $mulaiStr = $cursor->format('H:i');
            $endCursor = $cursor->copy()->addMinutes($durasiMenit);
            $selesaiStr = $endCursor->format('H:i');

            if ($endCursor->day !== $cursor->day) {
                throw ValidationException::withMessages([
                    'jumlah_jam' => 'Rentang waktu melewati tengah malam (00:00). Kurangi jumlah jam atau durasi.',
                ]);
            }

            $slotsToCreate[] = [
                'jam_ke' => $i,
                'mulai' => $mulaiStr,
                'selesai' => $selesaiStr,
            ];

            $cursor = $endCursor;
            if ($sisipIstirahat && $istirahatSetelah > 0 && $i === $istirahatSetelah && $i < $jumlahJam) {
                $cursor->addMinutes($durasiIstirahat);
            }
        }

        // Validasi anti-overlapping dan keunikan jam_ke untuk semua hari pada kelompok hari terpilih
        foreach ($targetDays as $hari) {
            foreach ($slotsToCreate as $slotData) {
                $jamKeExists = JamPelajaran::query()
                    ->where('sesi', $sesi)
                    ->where('hari', $hari)
                    ->where('jam_ke', $slotData['jam_ke'])
                    ->exists();

                if ($jamKeExists) {
                    throw ValidationException::withMessages([
                        'jumlah_jam' => "Jam Ke-{$slotData['jam_ke']} sudah ada pada hari ke-{$hari} sesi {$sesi}. Hapus slot lama terlebih dahulu sebelum generate.",
                    ]);
                }

                $overlap = JamPelajaran::query()
                    ->where('sesi', $sesi)
                    ->where('hari', $hari)
                    ->where('mulai', '<', $slotData['selesai'])
                    ->where('selesai', '>', $slotData['mulai'])
                    ->first();

                if ($overlap) {
                    throw ValidationException::withMessages([
                        'jam_mulai_awal' => "Slot {$slotData['mulai']}–{$slotData['selesai']} tumpang tindih dengan Jam Ke-{$overlap->jam_ke} ({$overlap->mulai}–{$overlap->selesai}) pada hari ke-{$hari}.",
                    ]);
                }
            }
        }

        DB::transaction(function () use ($targetDays, $slotsToCreate, $sesi, $kelompokHari): void {
            foreach ($targetDays as $hari) {
                foreach ($slotsToCreate as $slotData) {
                    JamPelajaran::create([
                        'sesi' => $sesi,
                        'hari' => $hari,
                        'kelompok_hari' => $kelompokHari,
                        'jam_ke' => $slotData['jam_ke'],
                        'mulai' => $slotData['mulai'],
                        'selesai' => $slotData['selesai'],
                        'jenis_kegiatan' => 'kbm',
                    ]);
                }
            }
        });

        $totalCreated = count($targetDays) * count($slotsToCreate);

        if ($request->input('redirect_to') === 'jadwal') {
            return back()->with('success', "Berhasil men-generate {$totalCreated} slot jam pelajaran ({$jumlahJam} jam × ".count($targetDays).' hari).');
        }

        return redirect()->route('mapel.index', ['tab' => 'jam', 'sesi' => $sesi, 'hari' => $targetDays[0]])
            ->with('message', "Berhasil men-generate {$totalCreated} slot jam pelajaran ({$jumlahJam} jam × ".count($targetDays).' hari).');
    }
}

