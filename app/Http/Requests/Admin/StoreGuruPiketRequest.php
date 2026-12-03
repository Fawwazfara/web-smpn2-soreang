<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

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
        $sesi = $this->input('sesi', 'pagi');

        return [
            'tahun_ajaran_id' => ['required', 'exists:tahun_ajaran,id'],
            'hari' => ['required', 'integer', 'between:1,5'],
            'sesi' => ['required', Rule::in(['pagi', 'siang'])],
            'user_id' => [
                'required',
                Rule::exists('users', 'id')->where(function ($query) {
                    $query->where('role', 'guru_piket')
                        ->where('aktif', true)
                        ->whereNotNull('no_wa')
                        ->where('no_wa', '!=', '');
                }),
                Rule::unique('guru_piket', 'user_id')->where(function ($query) use ($tahunAjaranId, $sesi) {
                    return $query->where('hari', $this->input('hari'))
                        ->where('tahun_ajaran_id', $tahunAjaranId)
                        ->where('sesi', $sesi);
                }),
            ],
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
            'user_id.exists' => 'Guru yang dipilih harus aktif, ber-role guru piket, dan memiliki nomor WhatsApp.',
            'user_id.unique' => 'Guru ini sudah ditugaskan piket pada hari dan shift tersebut.',
        ];
    }
}
