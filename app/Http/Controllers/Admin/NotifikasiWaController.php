<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\NotifikasiWa;
use App\Services\FonnteService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class NotifikasiWaController extends Controller
{
    public function index(Request $request): Response
    {
        $status = (string) $request->input('status', 'all');
        $tanggal = (string) $request->input('tanggal', '');
        $search = trim((string) $request->input('search', ''));

        $stats = [
            'total' => NotifikasiWa::count(),
            'terkirim' => NotifikasiWa::where('status', 'terkirim')->count(),
            'pending' => NotifikasiWa::where('status', 'antrian')->count(),
            'gagal' => NotifikasiWa::where('status', 'gagal')->count(),
        ];

        $query = NotifikasiWa::query()
            ->with(['siswa.kelas:id,nama,tingkat'])
            ->orderByDesc('waktu')
            ->orderByDesc('id');

        if (in_array($status, ['terkirim', 'antrian', 'gagal'], true)) {
            $query->where('status', $status);
        }

        if ($tanggal !== '' && preg_match('/^\d{4}-\d{2}-\d{2}$/', $tanggal)) {
            $query->whereDate('waktu', $tanggal);
        }

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('no_wa', 'like', "%{$search}%")
                    ->orWhere('tujuan', 'like', "%{$search}%")
                    ->orWhereHas('siswa', function ($sq) use ($search) {
                        $sq->where('nama', 'like', "%{$search}%")
                            ->orWhere('nis', 'like', "%{$search}%");
                    });
            });
        }

        $logs = $query->paginate(15)->withQueryString()->through(function (NotifikasiWa $log) {
            $rawMessage = (string) ($log->isi_pesan ?? $log->pesan ?? '');
            $hasConfirmationLink = str_contains($rawMessage, '/konfirmasi/');
            $maskedMessage = preg_replace(
                '/(\/konfirmasi\/)[A-Za-z0-9_-]+/',
                '$1[TOKEN]',
                $rawMessage
            ) ?? $rawMessage;

            return [
                'id' => $log->id,
                'siswa_id' => $log->siswa_id,
                'siswa_nama' => $log->siswa?->nama ?? '—',
                'siswa_nis' => $log->siswa?->nis ?? '—',
                'kelas_nama' => $log->siswa?->kelas?->nama ?? '—',
                'no_wa' => $log->no_wa ?? $log->tujuan ?? '-',
                'jenis_pesan' => $log->jenis_pesan ?? $log->tipe ?? '-',
                'ringkasan_pesan' => $maskedMessage,
                'has_konfirmasi_link' => $hasConfirmationLink,
                'status_delivery' => $log->status_delivery ?? $log->status ?? 'gagal',
                'provider' => $log->provider ?? 'fonnte',
                'provider_message_id' => $log->provider_message_id,
                'error_detail' => is_array($log->response_payload)
                    ? ($log->response_payload['error'] ?? $log->response_payload['reason'] ?? null)
                    : null,
                'waktu' => $log->waktu ? $log->waktu->format('d/m/Y H:i') : '-',
            ];
        });

        return Inertia::render('Admin/NotifikasiWa/Index', [
            'logs' => $logs,
            'stats' => $stats,
            'filters' => [
                'status' => $status,
                'tanggal' => $tanggal,
                'search' => $search,
            ],
            'waEnabled' => (bool) config('services.fonnte.enabled', false),
        ]);
    }

    public function retry(NotifikasiWa $notifikasiWa, FonnteService $fonnteService): RedirectResponse
    {
        if (! config('services.fonnte.enabled', false)) {
            return back()->with('error', 'Fitur notifikasi WhatsApp sedang dinonaktifkan sementara menunggu persetujuan Kepala Sekolah.');
        }

        $currentStatus = $notifikasiWa->status_delivery ?? $notifikasiWa->status;
        if ($currentStatus !== 'gagal') {
            return back()->with('error', 'Hanya notifikasi berstatus gagal yang dapat dikirim ulang.');
        }

        $rawTarget = (string) ($notifikasiWa->siswa?->no_hp_ortu ?: $notifikasiWa->no_wa ?: $notifikasiWa->tujuan);
        $target = FonnteService::normalizePhoneNumber($rawTarget);

        if ($target === '') {
            return back()->with('error', 'Nomor WhatsApp orang tua/wali tidak tersedia atau tidak valid.');
        }

        $pesan = (string) ($notifikasiWa->isi_pesan ?? $notifikasiWa->pesan ?? '');
        $result = $fonnteService->sendMessage($target, $pesan);
        $newStatus = $result['success'] ? 'terkirim' : 'gagal';

        $notifikasiWa->update([
            'tujuan' => $target,
            'no_wa' => $target,
            'status' => $newStatus,
            'status_delivery' => $newStatus,
            'provider_message_id' => $result['message_id'],
            'response_payload' => $result['response_payload'],
            'waktu' => now(),
        ]);

        if (! $result['success']) {
            return back()->with('error', 'Pengiriman ulang WhatsApp masih gagal. Periksa koneksi atau status perangkat Fonnte.');
        }

        return back()->with('success', "Pesan WhatsApp ke {$target} berhasil dikirim ulang.");
    }
}
