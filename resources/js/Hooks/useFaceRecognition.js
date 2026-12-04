import * as faceapi from '@vladmandic/face-api';
import { useCallback, useEffect, useRef, useState } from 'react';

let modelsLoadedPromise = null;
let preferredBackend = null;
let frameScratchCanvas = null;

function getFrameScratchCanvas() {
    if (typeof document === 'undefined') return null;
    if (!frameScratchCanvas) {
        frameScratchCanvas = document.createElement('canvas');
    }
    return frameScratchCanvas;
}

function captureVideoFrameForDetection(video, maxWidth = 640) {
    const vw = video?.videoWidth || 0;
    const vh = video?.videoHeight || 0;
    if (!vw || !vh) return null;

    const canvas = getFrameScratchCanvas();
    if (!canvas) {
        return { input: video, scaleBackX: 1, scaleBackY: 1 };
    }

    const scale = Math.min(1, maxWidth / vw);
    const tw = Math.max(1, Math.round(vw * scale));
    const th = Math.max(1, Math.round(vh * scale));

    if (canvas.width !== tw || canvas.height !== th) {
        canvas.width = tw;
        canvas.height = th;
    }

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) {
        return { input: video, scaleBackX: 1, scaleBackY: 1 };
    }

    ctx.drawImage(video, 0, 0, tw, th);
    return {
        input: canvas,
        scaleBackX: vw / tw,
        scaleBackY: vh / th,
    };
}

async function ensureTfBackendReady(forceBackend = null) {
    const tf = faceapi.tf;
    if (!tf) return;

    const targetList = forceBackend
        ? [forceBackend]
        : preferredBackend
          ? [preferredBackend, 'cpu']
          : ['webgl', 'cpu'];

    if (!forceBackend) {
        try {
            await tf.ready();
            const currentBackend = typeof tf.getBackend === 'function' ? tf.getBackend() : null;
            if (currentBackend && (!preferredBackend || currentBackend === preferredBackend)) {
                preferredBackend = currentBackend;
                return;
            }
        } catch {
            // Fall through to explicit backend selection
        }
    }

    for (const backend of targetList) {
        try {
            if (typeof tf.setBackend === 'function') {
                const ok = await tf.setBackend(backend);
                await tf.ready();
                if (ok !== false) {
                    preferredBackend = backend;
                    return;
                }
            }
        } catch {
            // Try next backend
        }
    }
}

async function loadFaceApiAndModels(forceBackend = null) {
    if (forceBackend && preferredBackend !== forceBackend) {
        modelsLoadedPromise = null;
    }

    if (!modelsLoadedPromise) {
        modelsLoadedPromise = (async () => {
            await ensureTfBackendReady(forceBackend);
            await Promise.all([
                faceapi.nets.tinyFaceDetector.loadFromUri('/models/face-api'),
                faceapi.nets.faceLandmark68TinyNet.loadFromUri('/models/face-api'),
                faceapi.nets.faceRecognitionNet.loadFromUri('/models/face-api'),
            ]);
        })().catch(async (err) => {
            modelsLoadedPromise = null;
            if (forceBackend !== 'cpu' && preferredBackend !== 'cpu') {
                preferredBackend = 'cpu';
                return loadFaceApiAndModels('cpu');
            }
            throw err;
        });
    }

    await modelsLoadedPromise;
    return faceapi;
}

async function runDetectionWithCpuFallback(api, input, optionsList) {
    const attempt = async (currentApi) => {
        for (const opt of optionsList) {
            const detections = await currentApi
                .detectAllFaces(input, new currentApi.TinyFaceDetectorOptions(opt))
                .withFaceLandmarks(true)
                .withFaceDescriptors();
            if (detections.length > 0) {
                return detections;
            }
        }
        return [];
    };

    try {
        return await attempt(api);
    } catch (err) {
        if (preferredBackend !== 'cpu') {
            console.warn('[FaceRecognition] Fallback ke backend CPU setelah kendala WebGL:', err);
            const cpuApi = await loadFaceApiAndModels('cpu');
            return await attempt(cpuApi);
        }
        throw err;
    }
}

function drawTrackingBracketBox(ctx, x, y, w, h, color, badgeText) {
    const cornerLen = Math.max(14, Math.min(26, Math.min(w, h) * 0.22));
    const radius = 8;

    ctx.save();

    ctx.strokeStyle = `${color}44`;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(x, y, w, h, radius);
    } else {
        ctx.rect(x, y, w, h);
    }
    ctx.stroke();

    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.beginPath();
    ctx.moveTo(x, y + cornerLen);
    ctx.lineTo(x, y);
    ctx.lineTo(x + cornerLen, y);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x + w - cornerLen, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w, y + cornerLen);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x, y + h - cornerLen);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x + cornerLen, y + h);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x + w - cornerLen, y + h);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x + w, y + h - cornerLen);
    ctx.stroke();

    if (badgeText) {
        ctx.font = '700 11px "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif';
        const textWidth = ctx.measureText(badgeText).width;
        const padX = 9;
        const pillH = 22;
        const pillW = textWidth + padX * 2;
        const pillX = Math.max(8, x + (w - pillW) / 2);
        const pillY = y > pillH + 10 ? y - pillH - 6 : y + h + 6;

        ctx.fillStyle = 'rgba(8, 28, 21, 0.86)';
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
            ctx.roundRect(pillX, pillY, pillW, pillH, 6);
        } else {
            ctx.rect(pillX, pillY, pillW, pillH);
        }
        ctx.fill();

        ctx.strokeStyle = color;
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.fillStyle = color;
        ctx.textBaseline = 'middle';
        ctx.fillText(badgeText, pillX + padX, pillY + pillH / 2 + 0.5);
    }

    ctx.restore();
}

export function useFaceRecognition({
    videoRef,
    overlayCanvasRef,
    active,
    faceProfile,
    userName = '',
}) {
    const [modelsReady, setModelsReady] = useState(false);
    const [modelsLoading, setModelsLoading] = useState(false);
    const [modelError, setModelError] = useState(null);
    const [faceState, setFaceState] = useState({
        status: 'idle',
        canSubmit: false,
        matched: false,
        descriptor: null,
        similarity: null,
        distance: null,
        faceCount: 0,
        label: 'Menyiapkan sensor wajah...',
    });

    const latestDescriptorRef = useRef(null);
    const lastDetectedAtRef = useRef(0);
    const inFlightRef = useRef(null);
    const faceProfileRef = useRef(faceProfile);
    faceProfileRef.current = faceProfile;
    const shortName = (userName || 'Pegawai').trim().split(/\s+/).slice(0, 2).join(' ');

    const isRegisteredProfile = Boolean(
        faceProfile?.registered &&
            Array.isArray(faceProfile?.descriptor) &&
            faceProfile.descriptor.length === 128
    );

    const clearOverlay = useCallback(() => {
        const canvas = overlayCanvasRef?.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (ctx) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
    }, [overlayCanvasRef]);

    const detectDescriptorNow = useCallback(
        async ({ skipMatchCheck = false } = {}) => {
            const video = videoRef?.current;
            if (!video || video.paused || video.ended || video.readyState < 2 || video.videoWidth === 0) {
                return { ok: false, reason: 'video_not_ready' };
            }

            if (inFlightRef.current) {
                await inFlightRef.current.catch(() => {});
            }

            const runTask = async () => {
                const api = await loadFaceApiAndModels();
                setModelsReady(true);
                setModelsLoading(false);
                setModelError(null);

                const frame = captureVideoFrameForDetection(video, 640);
                if (!frame) {
                    return { ok: false, reason: 'video_not_ready' };
                }

                const detections = await runDetectionWithCpuFallback(api, frame.input, [
                    { inputSize: 320, scoreThreshold: 0.3 },
                    { inputSize: 416, scoreThreshold: 0.2 },
                    { inputSize: 224, scoreThreshold: 0.18 },
                ]);

                if (detections.length === 0) {
                    return { ok: false, reason: 'no_face' };
                }
                if (detections.length > 1) {
                    return { ok: false, reason: 'multiple_faces' };
                }

                const primary = detections[0];
                const descriptorArr = Array.from(primary.descriptor).map((v) =>
                    Number(v.toFixed(6))
                );

                if (descriptorArr.length !== 128 || descriptorArr.some((n) => !Number.isFinite(n))) {
                    return { ok: false, reason: 'no_face' };
                }

                const profile = faceProfileRef.current;
                const hasRegistered =
                    !skipMatchCheck &&
                    profile?.registered &&
                    Array.isArray(profile?.descriptor) &&
                    profile.descriptor.length === 128;

                if (hasRegistered) {
                    const threshold = Number(profile.threshold ?? 0.55);
                    const dist = api.euclideanDistance(primary.descriptor, profile.descriptor);
                    if (dist > threshold) {
                        return { ok: false, reason: 'mismatch' };
                    }
                }

                latestDescriptorRef.current = descriptorArr;
                lastDetectedAtRef.current = Date.now();
                return { ok: true, descriptor: descriptorArr };
            };

            const promise = runTask();
            inFlightRef.current = promise;

            try {
                return await promise;
            } catch (err) {
                console.error('[FaceRecognition] detectDescriptorNow gagal:', err);
                return { ok: false, reason: 'model_error' };
            } finally {
                if (inFlightRef.current === promise) {
                    inFlightRef.current = null;
                }
            }
        },
        [videoRef]
    );

    useEffect(() => {
        if (!active) {
            latestDescriptorRef.current = null;
            lastDetectedAtRef.current = 0;
            clearOverlay();
            return;
        }

        let cancelled = false;
        let timerId = null;

        const bootAndLoop = async () => {
            if (!modelsLoadedPromise) {
                setModelsLoading(true);
            }
            setModelError(null);

            let api;
            try {
                api = await loadFaceApiAndModels();
                if (cancelled) return;
                setModelsReady(true);
                setModelsLoading(false);
            } catch (err) {
                console.error('[FaceRecognition] Gagal memuat model:', err);
                if (cancelled) return;
                setModelsLoading(false);
                setModelError('Gagal memuat model Face Recognition. Muat ulang halaman lalu coba kembali.');
                return;
            }

            const tick = async () => {
                if (cancelled) return;

                if (inFlightRef.current) {
                    timerId = setTimeout(tick, 180);
                    return;
                }

                const video = videoRef?.current;
                const overlay = overlayCanvasRef?.current;

                if (
                    !video ||
                    video.paused ||
                    video.ended ||
                    video.readyState < 2 ||
                    video.videoWidth === 0 ||
                    video.videoHeight === 0
                ) {
                    timerId = setTimeout(tick, 180);
                    return;
                }

                const frame = captureVideoFrameForDetection(video, 512);
                if (!frame) {
                    timerId = setTimeout(tick, 180);
                    return;
                }

                const runTick = async () => {
                    const detections = await runDetectionWithCpuFallback(api, frame.input, [
                        { inputSize: 320, scoreThreshold: 0.32 },
                    ]);

                    if (cancelled) return;

                    const cw = video.clientWidth || video.videoWidth;
                    const ch = video.clientHeight || video.videoHeight;
                    const vw = video.videoWidth;
                    const vh = video.videoHeight;
                    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;

                    let ctx = null;
                    if (overlay && cw > 0 && ch > 0) {
                        const targetW = Math.round(cw * dpr);
                        const targetH = Math.round(ch * dpr);
                        if (overlay.width !== targetW || overlay.height !== targetH) {
                            overlay.width = targetW;
                            overlay.height = targetH;
                        }
                        ctx = overlay.getContext('2d');
                        if (ctx) {
                            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
                            ctx.clearRect(0, 0, cw, ch);
                        }
                    }

                    const mapBoxToOverlay = (box) => {
                        const origX = box.x * frame.scaleBackX;
                        const origY = box.y * frame.scaleBackY;
                        const origW = box.width * frame.scaleBackX;
                        const origH = box.height * frame.scaleBackY;

                        const scale = Math.max(cw / vw, ch / vh);
                        const offsetX = (vw * scale - cw) / 2;
                        const offsetY = (vh * scale - ch) / 2;
                        const rawX = origX * scale - offsetX;
                        const rawY = origY * scale - offsetY;
                        const boxW = origW * scale;
                        const boxH = origH * scale;
                        const mirroredX = cw - (rawX + boxW);

                        return { x: mirroredX, y: rawY, w: boxW, h: boxH };
                    };

                    if (detections.length === 0) {
                        if (Date.now() - lastDetectedAtRef.current > 3500) {
                            latestDescriptorRef.current = null;
                        }
                        setFaceState({
                            status: 'no_face',
                            canSubmit: false,
                            matched: false,
                            descriptor: null,
                            similarity: null,
                            distance: null,
                            faceCount: 0,
                            label: 'Arahkan wajah menghadap kamera',
                        });
                    } else if (detections.length > 1) {
                        latestDescriptorRef.current = null;
                        lastDetectedAtRef.current = 0;
                        if (ctx) {
                            detections.forEach((d, idx) => {
                                const mapped = mapBoxToOverlay(d.detection.box);
                                drawTrackingBracketBox(
                                    ctx,
                                    mapped.x,
                                    mapped.y,
                                    mapped.w,
                                    mapped.h,
                                    '#FBBF24',
                                    idx === 0 ? `${detections.length} Wajah Terdeteksi` : ''
                                );
                            });
                        }
                        setFaceState({
                            status: 'multiple_faces',
                            canSubmit: false,
                            matched: false,
                            descriptor: null,
                            similarity: null,
                            distance: null,
                            faceCount: detections.length,
                            label: 'Pastikan hanya 1 wajah berada di depan kamera',
                        });
                    } else {
                        const primary = detections[0];
                        const mapped = mapBoxToOverlay(primary.detection.box);
                        const descriptorArr = Array.from(primary.descriptor).map((v) =>
                            Number(v.toFixed(6))
                        );

                        const currentProfile = faceProfileRef.current;
                        const hasRegistered =
                            currentProfile?.registered &&
                            Array.isArray(currentProfile?.descriptor) &&
                            currentProfile.descriptor.length === 128;

                        if (hasRegistered) {
                            const threshold = Number(currentProfile.threshold ?? 0.55);
                            const dist = api.euclideanDistance(
                                primary.descriptor,
                                currentProfile.descriptor
                            );
                            const isMatch = dist <= threshold;
                            const similarity = Number(
                                Math.max(50, Math.min(99.9, (1 - dist / 1.15) * 100)).toFixed(1)
                            );

                            if (isMatch) {
                                latestDescriptorRef.current = descriptorArr;
                                lastDetectedAtRef.current = Date.now();
                                if (ctx) {
                                    drawTrackingBracketBox(
                                        ctx,
                                        mapped.x,
                                        mapped.y,
                                        mapped.w,
                                        mapped.h,
                                        '#34D399',
                                        `✓ ${shortName} (${similarity}%)`
                                    );
                                }
                                setFaceState({
                                    status: 'matched',
                                    canSubmit: true,
                                    matched: true,
                                    descriptor: descriptorArr,
                                    similarity,
                                    distance: Number(dist.toFixed(3)),
                                    faceCount: 1,
                                    label: `Wajah Cocok (${similarity}%)`,
                                });
                            } else {
                                latestDescriptorRef.current = null;
                                lastDetectedAtRef.current = 0;
                                if (ctx) {
                                    drawTrackingBracketBox(
                                        ctx,
                                        mapped.x,
                                        mapped.y,
                                        mapped.w,
                                        mapped.h,
                                        '#F87171',
                                        '✕ Wajah Tidak Cocok'
                                    );
                                }
                                setFaceState({
                                    status: 'mismatch',
                                    canSubmit: false,
                                    matched: false,
                                    descriptor: null,
                                    similarity: null,
                                    distance: Number(dist.toFixed(3)),
                                    faceCount: 1,
                                    label: 'Wajah tidak cocok dengan pemilik akun!',
                                });
                            }
                        } else {
                            latestDescriptorRef.current = descriptorArr;
                            lastDetectedAtRef.current = Date.now();
                            if (ctx) {
                                drawTrackingBracketBox(
                                    ctx,
                                    mapped.x,
                                    mapped.y,
                                    mapped.w,
                                    mapped.h,
                                    '#6EE7B7',
                                    '◉ Wajah Siap Didaftarkan'
                                );
                            }
                            setFaceState({
                                status: 'ready_enroll',
                                canSubmit: true,
                                matched: false,
                                descriptor: descriptorArr,
                                similarity: null,
                                distance: null,
                                faceCount: 1,
                                label: 'Wajah terdeteksi • Siap didaftarkan ke akun Anda',
                            });
                        }
                    }
                };

                const tickPromise = runTick();
                inFlightRef.current = tickPromise;

                try {
                    await tickPromise;
                } catch (err) {
                    console.warn('[FaceRecognition] Lewati frame deteksi:', err);
                } finally {
                    if (inFlightRef.current === tickPromise) {
                        inFlightRef.current = null;
                    }
                }

                if (!cancelled) {
                    timerId = setTimeout(tick, 180);
                }
            };

            tick();
        };

        bootAndLoop();

        return () => {
            cancelled = true;
            if (timerId) clearTimeout(timerId);
            clearOverlay();
        };
    }, [active, videoRef, overlayCanvasRef, isRegisteredProfile, shortName, clearOverlay]);

    return {
        modelsReady,
        modelsLoading,
        modelError,
        faceState,
        latestDescriptorRef,
        detectDescriptorNow,
        clearOverlay,
    };
}
