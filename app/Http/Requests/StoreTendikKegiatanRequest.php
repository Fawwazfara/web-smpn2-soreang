<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreTendikKegiatanRequest extends FormRequest
{
    public function authorize(): bool
    {
        $user = $this->user();

        return $user !== null && $user->role === 'tendik';
    }

    protected function prepareForValidation(): void
    {
        $normalize = static function ($val): ?string {
            if ($val === null) {
                return null;
            }
            $trimmed = trim((string) $val);
            if ($trimmed === '') {
                return null;
            }
            if (preg_match('/^(\d{1,2})[:.,-](\d{1,2})$/', $trimmed, $m)) {
                return sprintf('%02d:%02d', (int) $m[1], (int) $m[2]);
            }
            if (preg_match('/^(\d{2})(\d{2})$/', $trimmed, $m)) {
                return "{$m[1]}:{$m[2]}";
            }

            return str_replace('.', ':', $trimmed);
        };

        $this->merge([
            'waktu_mulai' => $normalize($this->input('waktu_mulai')),
            'waktu_selesai' => $normalize($this->input('waktu_selesai')),
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'tanggal' => ['required', 'date_format:Y-m-d'],
            'waktu_mulai' => ['nullable', 'date_format:H:i'],
            'waktu_selesai' => array_filter([
                'nullable',
                'date_format:H:i',
                $this->filled('waktu_mulai') ? 'after_or_equal:waktu_mulai' : null,
            ]),
            'judul' => ['required', 'string', 'max:180'],
            'keterangan' => ['required', 'string', 'max:2000'],
            'lampiran' => ['nullable', 'file', 'mimes:jpg,jpeg,png,webp,pdf,doc,docx', 'max:5120'],
            'hapus_lampiran' => ['nullable', 'boolean'],
            'redirect_to' => ['nullable', 'string', Rule::in(['index', 'dashboard'])],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'tanggal.required' => 'Tanggal kegiatan wajib diisi.',
            'tanggal.date_format' => 'Format tanggal kegiatan tidak valid (YYYY-MM-DD).',
            'waktu_mulai.date_format' => 'Format jam mulai tidak valid (JJ:MM).',
            'waktu_selesai.date_format' => 'Format jam selesai tidak valid (JJ:MM).',
            'waktu_selesai.after_or_equal' => 'Jam selesai tidak boleh lebih awal dari jam mulai.',
            'judul.required' => 'Judul kegiatan wajib diisi.',
            'judul.max' => 'Judul kegiatan maksimal 180 karakter.',
            'keterangan.required' => 'Keterangan kegiatan wajib diisi.',
            'keterangan.max' => 'Keterangan kegiatan maksimal 2000 karakter.',
            'lampiran.file' => 'Lampiran harus berupa berkas yang valid.',
            'lampiran.mimes' => 'Format lampiran yang didukung: JPG, PNG, WEBP, PDF, DOC, atau DOCX.',
            'lampiran.max' => 'Ukuran berkas lampiran maksimal 5 MB.',
        ];
    }
}
