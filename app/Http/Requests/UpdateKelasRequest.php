<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateKelasRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $kelas = $this->route('kelas');

        $this->merge([
            'sesi' => $this->input('sesi') ?: ($kelas?->sesi ?? 'pagi'),
        ]);
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $kelas = $this->route('kelas');

        return [
            'nama' => [
                'required',
                'string',
                'max:255',
                Rule::unique('kelas')->where(fn ($query) => $query
                    ->where('tahun_ajaran_id', $this->input('tahun_ajaran_id')))
                    ->ignore($kelas?->id),
            ],
            'tingkat' => ['required', 'integer', 'min:1'],
            'sesi' => ['required', 'string', Rule::in(['pagi', 'siang'])],
            'tahun_ajaran_id' => ['required', 'integer', Rule::exists('tahun_ajaran', 'id')],
            'wali_kelas_id' => [
                'nullable',
                'integer',
                Rule::exists('users', 'id')->where(fn ($query) => $query
                    ->where('role', 'guru')
                    ->where('aktif', true)),
            ],
        ];
    }
}
