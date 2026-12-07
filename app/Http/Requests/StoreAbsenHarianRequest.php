<?php

namespace App\Http\Requests;

use Carbon\Carbon;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class StoreAbsenHarianRequest extends FormRequest
{
    /**
     * @var array{binary: string, extension: string, mime: string}|null
     */
    protected ?array $decodedImage = null;

    /**
     * @var array<int, float>|null
     */
    protected ?array $cleanDescriptor = null;

    public function authorize(): bool
    {
        $user = $this->user();

        return $user !== null && in_array($user->role, ['guru', 'guru_piket', 'tendik'], true);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $descriptorLength = (int) config('absensi.face_recognition.descriptor_length', 128);

        return [
            'foto_capture' => ['required', 'string'],
            'waktu_ambil' => ['required', 'date'],
            'sumber' => ['required', 'string', Rule::in(['live'])],
            'face_descriptor' => ['required', 'array', 'size:'.$descriptorLength],
            'face_descriptor.*' => ['required', 'numeric', 'between:-5,5'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'akurasi_meter' => ['nullable', 'numeric', 'min:0', 'max:100000'],
            'keterangan' => ['nullable', 'string', 'max:255'],
            'redirect_to' => ['nullable', 'string', Rule::in(['index', 'dashboard'])],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'foto_capture.required' => 'Tangkapan foto kamera live wajib disertakan.',
            'foto_capture.string' => 'Upload file dari galeri tidak diizinkan. Gunakan tangkapan kamera live.',
            'waktu_ambil.required' => 'Waktu pengambilan foto dari perangkat wajib disertakan.',
            'waktu_ambil.date' => 'Format waktu pengambilan foto tidak valid.',
            'sumber.required' => 'Sumber foto wajib berasal dari kamera live.',
            'sumber.in' => 'Sumber foto tidak valid. Upload galeri atau file eksternal ditolak.',
            'face_descriptor.required' => 'Wajah tidak terdeteksi oleh sensor Face Recognition. Pastikan wajah terlihat jelas menghadap kamera.',
            'face_descriptor.array' => 'Format data biometrik wajah tidak valid.',
            'face_descriptor.size' => 'Vektor biometrik wajah tidak lengkap (wajib 128 dimensi).',
        ];
    }

    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if (count($this->allFiles()) > 0) {
                    $validator->errors()->add(
                        'foto_capture',
                        'Upload file atau foto dari galeri tidak diizinkan. Gunakan tangkapan kamera live.'
                    );

                    return;
                }

                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                $rawDescriptor = $this->input('face_descriptor', []);
                $vector = [];
                $sumSquares = 0.0;

                foreach ($rawDescriptor as $val) {
                    $f = (float) $val;
                    if (! is_finite($f)) {
                        $validator->errors()->add('face_descriptor', 'Nilai vektor biometrik wajah tidak valid.');

                        return;
                    }
                    $vector[] = round($f, 6);
                    $sumSquares += $f * $f;
                }

                if (sqrt($sumSquares) < 0.05) {
                    $validator->errors()->add(
                        'face_descriptor',
                        'Data biometrik wajah kosong atau tidak terbaca dengan jelas.'
                    );

                    return;
                }

                $rawCapture = (string) $this->input('foto_capture', '');

                if (! preg_match('/^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+\/\r\n=]+)$/', $rawCapture, $matches)) {
                    $validator->errors()->add(
                        'foto_capture',
                        'Format tangkapan kamera live tidak valid.'
                    );

                    return;
                }

                $headerType = strtolower($matches[1]);
                $base64Payload = preg_replace('/\s+/', '', $matches[2]) ?? '';
                $binary = base64_decode($base64Payload, true);

                if ($binary === false || strlen($binary) < 32 || strlen($binary) > 5 * 1024 * 1024) {
                    $validator->errors()->add(
                        'foto_capture',
                        'Ukuran atau isi tangkapan foto kamera tidak valid.'
                    );

                    return;
                }

                $detectedFormat = $this->detectImageFormatFromBinary($binary, $headerType);

                if ($detectedFormat === null) {
                    $validator->errors()->add(
                        'foto_capture',
                        'Data gambar kamera rusak atau bukan gambar hasil tangkapan kamera yang sah.'
                    );

                    return;
                }

                try {
                    $waktuAmbilUtc = Carbon::parse((string) $this->input('waktu_ambil'))->utc();
                    $nowUtc = Carbon::now('UTC');
                    $ageSeconds = $nowUtc->getTimestamp() - $waktuAmbilUtc->getTimestamp();
                    $maxAge = (int) config('absensi.max_capture_age_seconds', 300);

                    if ($ageSeconds > $maxAge || $ageSeconds < -120) {
                        $validator->errors()->add(
                            'waktu_ambil',
                            'Tangkapan kamera sudah kedaluwarsa. Silakan ambil ulang foto langsung dari kamera.'
                        );

                        return;
                    }
                } catch (\Throwable) {
                    $validator->errors()->add('waktu_ambil', 'Format waktu pengambilan foto tidak valid.');

                    return;
                }

                $this->cleanDescriptor = $vector;
                $this->decodedImage = [
                    'binary' => $binary,
                    'extension' => $detectedFormat['extension'],
                    'mime' => $detectedFormat['mime'],
                ];
            },
        ];
    }

    /**
     * Deteksi format gambar dari binary magic bytes tanpa bergantung pada ekstensi fileinfo.
     *
     * @return array{extension: string, mime: string}|null
     */
    protected function detectImageFormatFromBinary(string $binary, string $headerType): ?array
    {
        if (str_starts_with($binary, "\xFF\xD8\xFF")) {
            return ['extension' => 'jpg', 'mime' => 'image/jpeg'];
        }

        if (str_starts_with($binary, "\x89PNG\r\n\x1A\n")) {
            return ['extension' => 'png', 'mime' => 'image/png'];
        }

        if (strlen($binary) >= 12 && substr($binary, 0, 4) === 'RIFF' && substr($binary, 8, 4) === 'WEBP') {
            return ['extension' => 'webp', 'mime' => 'image/webp'];
        }

        if (function_exists('getimagesizefromstring')) {
            $imageInfo = @getimagesizefromstring($binary);
            $allowedMimes = [
                'image/jpeg' => 'jpg',
                'image/png' => 'png',
                'image/webp' => 'webp',
            ];

            if (
                $imageInfo !== false
                && isset($imageInfo['mime'], $allowedMimes[$imageInfo['mime']])
                && $imageInfo[0] >= 1
                && $imageInfo[1] >= 1
            ) {
                return [
                    'extension' => $allowedMimes[$imageInfo['mime']],
                    'mime' => $imageInfo['mime'],
                ];
            }
        }

        return null;
    }

    /**
     * @return array{binary: string, extension: string, mime: string}
     */
    public function decodedCapture(): array
    {
        return $this->decodedImage ?? [
            'binary' => '',
            'extension' => 'jpg',
            'mime' => 'image/jpeg',
        ];
    }

    /**
     * @return array<int, float>
     */
    public function validatedFaceDescriptor(): array
    {
        return $this->cleanDescriptor ?? [];
    }
}
