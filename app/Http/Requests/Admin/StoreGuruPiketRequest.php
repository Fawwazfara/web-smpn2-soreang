<?php

namespace App\Http\Requests\Admin;

use App\Models\JadwalSlot;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class StoreGuruPiketRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->role === 'admin';
    }

    protected function prepareForValidation(): void
    {
        if (! $this->filled('sesi')) {
            $this->merge(['sesi' => 'pagi']);
        }
    }

    /**
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $tahunAjaranId = $this->input('tahun_ajaran_id');

        return [
            'tahun_ajaran_id' => ['required', 'exists:tahun_ajaran,id'],
            'hari' => ['required', 'integer', 'between:1,5'],
            'sesi' => ['required', Rule::in(['pagi', 'siang'])],
            'user_id' => [
                'required',
                Rule::exists('users', 'id')->where(function ($query) {
                    $query->whereIn('role', ['guru', 'guru_piket'])
                        ->where('aktif', true)
                        ->whereNotNull('no_wa')
                        ->where('no_wa', '!=', '');
                }),
                Rule::unique('guru_piket', 'user_id')->where(function ($query) use ($tahunAjaranId) {
                    return $query->where('tahun_ajaran_id', $tahunAjaranId);
                }),
            ],
        ];
    }

    public function after(): array
    {
        return [
            function (Validator $validator) {
                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                $tahunAjaranId = $this->input('tahun_ajaran_id');
                $hari = (int) $this->input('hari');
                $sesi = (string) $this->input('sesi', 'pagi');
                $userId = (int) $this->input('user_id');

                $hasTeachingConflict = JadwalSlot::query()
                    ->where('guru_id', $userId)
                    ->where('hari', $hari)
                    ->whereHas('versi', fn ($v) => $v->where('status', 'aktif'))
                    ->whereHas('jamPelajaran', fn ($j) => $j->where('sesi', $sesi))
                    ->when($tahunAjaranId, fn ($q) => $q->whereHas('kelas', fn ($k) => $k->where('tahun_ajaran_id', $tahunAjaranId)))
                    ->exists();

                if ($hasTeachingConflict) {
                    $shiftLabel = $sesi === 'siang' ? 'Siang' : 'Pagi';
                    $validator->errors()->add(
                        'user_id',
                        "Guru ini masih memiliki jadwal mengajar pada hari dan shift {$shiftLabel} tersebut. Pilih guru atau waktu piket lain."
                    );
                }
            },
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'tahun_ajaran_id.required' => 'Tahun ajaran wajib dipilih.',
            'tahun_ajaran_id.exists' => 'Tahun ajaran tidak valid.',
            'hari.required' => 'Hari piket wajib dipilih.',
            'hari.between' => 'Hari piket harus di antara Senin (1) sampai Jumat (5).',
            'sesi.in' => 'Shift piket harus Pagi atau Siang.',
            'user_id.required' => 'Guru piket wajib dipilih.',
            'user_id.exists' => 'Guru yang dipilih harus aktif (role Guru atau Guru Piket) dan memiliki nomor WhatsApp.',
            'user_id.unique' => 'Guru ini sudah memiliki jadwal piket minggu ini (maksimal 1 kali piket per minggu).',
        ];
    }
}
