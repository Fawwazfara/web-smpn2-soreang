<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreGuruPiketRequest;
use App\Models\GuruPiket;
use App\Models\JadwalSlot;
use App\Models\TahunAjaran;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class GuruPiketController extends Controller
{
    /**
     * Display the list of picket assignments for the active academic year.
     */
    public function index(Request $request): Response
    {
        $tahunAjaranAktif = TahunAjaran::query()->where('aktif', true)->first();

        // Selected academic year can be active by default, or filtered if specified
        $selectedTahunAjaranId = $request->query('tahun_ajaran_id', $tahunAjaranAktif?->id);

        $selectedTahunAjaran = $selectedTahunAjaranId
            ? TahunAjaran::query()->find($selectedTahunAjaranId)
            : $tahunAjaranAktif;

        $semuaTahunAjaran = TahunAjaran::query()
            ->orderByDesc('aktif')
            ->orderByDesc('id')
            ->get(['id', 'nama', 'semester', 'aktif']);

        $jadwalPiket = [];
        $jadwalMengajarMap = [];
        if ($selectedTahunAjaran) {
            $jadwalPiket = GuruPiket::query()
                ->with(['user:id,nama,username,no_wa,role,aktif'])
                ->where('tahun_ajaran_id', $selectedTahunAjaran->id)
                ->orderBy('hari')
                ->orderBy('sesi')
                ->orderBy('id')
                ->get();

            $slotsAktif = JadwalSlot::query()
                ->whereHas('versi', fn ($v) => $v->where('status', 'aktif'))
                ->whereHas('kelas', fn ($k) => $k->where('tahun_ajaran_id', $selectedTahunAjaran->id))
                ->whereNotNull('guru_id')
                ->with('jamPelajaran:id,sesi')
                ->get(['id', 'guru_id', 'hari', 'jam_pelajaran_id']);

            foreach ($slotsAktif as $slot) {
                $sesiSlot = $slot->jamPelajaran?->sesi ?? 'pagi';
                $key = "{$slot->hari}_{$sesiSlot}";
                $jadwalMengajarMap[$slot->guru_id] ??= [];
                if (! in_array($key, $jadwalMengajarMap[$slot->guru_id], true)) {
                    $jadwalMengajarMap[$slot->guru_id][] = $key;
                }
            }
        }

        // Available teachers (role 'guru' or 'guru_piket'), aktif=true, and valid no_wa
        $daftarGuruPiket = User::query()
            ->whereIn('role', ['guru', 'guru_piket'])
            ->where('aktif', true)
            ->whereNotNull('no_wa')
            ->where('no_wa', '!=', '')
            ->orderBy('nama')
            ->get(['id', 'nama', 'username', 'no_wa', 'role', 'aktif']);

        $guruBelumAdaWaCount = User::query()
            ->whereIn('role', ['guru', 'guru_piket'])
            ->where('aktif', true)
            ->where(function ($q) {
                $q->whereNull('no_wa')->orWhere('no_wa', '');
            })
            ->count();

        return Inertia::render('Admin/GuruPiket/Index', [
            'tahunAjaranAktif' => $tahunAjaranAktif,
            'selectedTahunAjaran' => $selectedTahunAjaran,
            'semuaTahunAjaran' => $semuaTahunAjaran,
            'jadwalPiket' => $jadwalPiket,
            'daftarGuruPiket' => $daftarGuruPiket,
            'jadwalMengajarMap' => $jadwalMengajarMap,
            'guruBelumAdaWaCount' => $guruBelumAdaWaCount,
        ]);
    }

    /**
     * Store a new picket assignment.
     */
    public function store(StoreGuruPiketRequest $request): RedirectResponse
    {
        GuruPiket::create($request->validated());

        return redirect()
            ->route('admin.guru-piket.index', ['tahun_ajaran_id' => $request->input('tahun_ajaran_id')])
            ->with('success', 'Penugasan guru piket berhasil ditambahkan.');
    }

    /**
     * Remove the specified picket assignment.
     */
    public function destroy(GuruPiket $guruPiket): RedirectResponse
    {
        $tahunAjaranId = $guruPiket->tahun_ajaran_id;
        $guruPiket->delete();

        return redirect()
            ->route('admin.guru-piket.index', ['tahun_ajaran_id' => $tahunAjaranId])
            ->with('success', 'Penugasan guru piket berhasil dihapus.');
    }
}

