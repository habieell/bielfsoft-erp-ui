// src/components/attendance/PhotoCheckDialog.tsx
'use client';

import type React from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { format } from 'date-fns';
import { id as localeID } from 'date-fns/locale';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

import { Camera, Loader2, MapPin as MapPinIcon, Repeat, ShieldCheck, X } from 'lucide-react';

type Props = {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  mode: 'in' | 'out';
  onSubmit: (payload: {
    photoDataUrl: string;
    takenAt: Date;
    coords?: { lat: number; lng: number };
  }) => void;
};

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

export default function PhotoCheckDialog({ open, onOpenChange, mode, onSubmit }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const startedRef = useRef(false);
  const streamRef = useRef<MediaStream | null>(null);
  const captureSizeRef = useRef<{ w: number; h: number } | null>(null);

  // native camera open flag (important: cancel/back may not trigger onChange)
  const awaitingNativeRef = useRef(false);

  const [stream, setStream] = useState<MediaStream | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);

  const [coords, setCoords] = useState<{ lat: number; lng: number }>();
  const [geoOk, setGeoOk] = useState(false);

  const [error, setError] = useState<string | null>(null);

  // always use front (mirror) preview
  const useFront = true;

  const [starting, setStarting] = useState(false);
  const [videoReady, setVideoReady] = useState(false);

  // only for mobile native fallback UI
  const [nativeOpening, setNativeOpening] = useState(false);

  const cn = (...v: Array<string | false | null | undefined>) => v.filter(Boolean).join(' ');

  const isMobile = useMemo(() => {
    if (typeof window === 'undefined') return false;
    const ua = navigator.userAgent || '';
    return /Android|iPhone|iPad|iPod/i.test(ua);
  }, []);

  const canPreviewCamera = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return !!navigator?.mediaDevices?.getUserMedia;
  }, []);

  const stopCamera = useCallback(() => {
    startedRef.current = false;
    setVideoReady(false);
    captureSizeRef.current = null;

    try {
      const v = videoRef.current;
      if (v) {
        v.pause();
        (v as any).srcObject = null;
      }
    } catch {}

    const s = streamRef.current;
    if (s) {
      try {
        s.getTracks().forEach((t) => t.stop());
      } catch {}
    }

    streamRef.current = null;
    setStream(null);
  }, []);

  const requestGeo = useCallback(() => {
    if (!navigator.geolocation) return;

    navigator.geolocation.getCurrentPosition(
      (p) => {
        setCoords({ lat: p.coords.latitude, lng: p.coords.longitude });
        setGeoOk(true);
      },
      () => setGeoOk(false),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }, []);

  const attachAndPlay = useCallback(async (s: MediaStream) => {
    const v = videoRef.current;
    if (!v) return;

    try {
      setVideoReady(false);

      v.pause();
      (v as any).srcObject = null;

      v.setAttribute('playsinline', 'true');
      v.muted = true;

      (v as any).srcObject = s;

      await new Promise<void>((resolve) => {
        if (v.readyState >= 2) return resolve();
        const onMeta = () => {
          v.removeEventListener('loadedmetadata', onMeta);
          resolve();
        };
        v.addEventListener('loadedmetadata', onMeta);
      });

      if (v.videoWidth > 0 && v.videoHeight > 0) setVideoReady(true);

      const onCanPlay = () => {
        if (v.videoWidth > 0 && v.videoHeight > 0) setVideoReady(true);
      };
      v.addEventListener('canplay', onCanPlay, { once: true });

      await v.play();
    } catch {
      // try again shortly (some mobile browsers are picky)
      setTimeout(() => {
        videoRef.current?.play().catch(() => {});
      }, 120);
    }
  }, []);

  const openSystemCamera = useCallback(() => {
    setError(null);

    awaitingNativeRef.current = true;
    setNativeOpening(true);

    fileRef.current?.click();
  }, []);

  /**
   * Force FRONT camera stream as much as possible.
   * - try facingMode exact:user
   * - fallback facingMode ideal/user
   * - (optional) fallback enumerateDevices by label (after permission)
   */
  const getFrontCameraStream = useCallback(async (): Promise<MediaStream> => {
    const md = navigator.mediaDevices;

    const baseVideo: MediaTrackConstraints = {
      width: { ideal: 1280 },
      height: { ideal: 720 },
    };

    // 1) strict front
    try {
      return await md.getUserMedia({
        video: { ...baseVideo, facingMode: { exact: 'user' } as any },
        audio: false,
      });
    } catch {}

    // 2) soft front
    try {
      return await md.getUserMedia({
        video: { ...baseVideo, facingMode: 'user' as any },
        audio: false,
      });
    } catch {}

    // 3) try by deviceId (labels usually appear after a successful permission grant)
    try {
      const devices = await md.enumerateDevices();
      const front = devices.find(
        (d) => d.kind === 'videoinput' && /front|user|facetime/i.test(d.label || '')
      );

      if (front?.deviceId) {
        return await md.getUserMedia({
          video: { ...baseVideo, deviceId: { exact: front.deviceId } },
          audio: false,
        });
      }
    } catch {}

    // 4) last resort
    return await md.getUserMedia({ video: true, audio: false });
  }, []);

  // All platforms: start preview camera (front)
  const startCamera = useCallback(async () => {
    if (!open) return;
    if (photo) return;
    if (starting) return;
    if (startedRef.current) return;

    if (!canPreviewCamera) {
      // do not auto-open native camera; user triggers via button
      setError(isMobile ? null : 'Browser tidak mendukung kamera.');
      return;
    }

    setError(null);
    setStarting(true);
    setVideoReady(false);

    stopCamera();

    try {
      const s = await getFrontCameraStream();

      streamRef.current = s;
      setStream(s);
      startedRef.current = true;

      const track = s.getVideoTracks()?.[0];
      if (track) {
        const st = track.getSettings?.() || {};
        captureSizeRef.current = { w: Number(st.width) || 0, h: Number(st.height) || 0 };
        track.onended = () => (startedRef.current = false);

        // If browser still returns environment (some Android webviews), try hard re-request once.
        const fm = (st as any).facingMode;
        if (isMobile && fm === 'environment') {
          try {
            s.getTracks().forEach((t) => t.stop());
          } catch {}
          const s2 = await navigator.mediaDevices.getUserMedia({
            video: {
              width: { ideal: 1280 },
              height: { ideal: 720 },
              facingMode: { exact: 'user' } as any,
            },
            audio: false,
          });

          streamRef.current = s2;
          setStream(s2);
          startedRef.current = true;

          const track2 = s2.getVideoTracks()?.[0];
          if (track2) {
            const st2 = track2.getSettings?.() || {};
            captureSizeRef.current = { w: Number(st2.width) || 0, h: Number(st2.height) || 0 };
            track2.onended = () => (startedRef.current = false);
          }

          await attachAndPlay(s2);
          requestGeo();
          return;
        }
      }

      await attachAndPlay(s);
      requestGeo();
    } catch (e: any) {
      // On mobile, if preview camera fails, fallback to native camera input
      const msg =
        e?.name === 'NotAllowedError'
          ? 'Akses kamera ditolak. Izinkan kamera di browser.'
          : e?.name === 'NotFoundError'
            ? 'Kamera tidak ditemukan di perangkat ini.'
            : 'Kamera tidak tersedia di perangkat ini.';

      if (isMobile) {
        // don’t hard-error block; allow native fallback
        setError(null);
      } else {
        setError(msg);
      }
    } finally {
      setStarting(false);
    }
  }, [
    attachAndPlay,
    canPreviewCamera,
    getFrontCameraStream,
    isMobile,
    open,
    photo,
    requestGeo,
    starting,
    stopCamera,
  ]);

  const closeDialog = useCallback(() => {
    stopCamera();

    setPhoto(null);
    setError(null);
    setStarting(false);

    awaitingNativeRef.current = false;
    setNativeOpening(false);

    onOpenChange(false);
  }, [onOpenChange, stopCamera]);

  // When dialog opens
  useEffect(() => {
    if (!open) return;

    setError(null);
    setGeoOk(false);
    requestGeo();

    // start preview camera for all platforms (force front)
    if (!photo) startCamera();

    return () => stopCamera();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Mobile: handle cancel/back from native camera (no onChange fired)
  useEffect(() => {
    if (!isMobile) return;

    const clearIfAwaiting = () => {
      if (document.visibilityState === 'visible' && awaitingNativeRef.current) {
        awaitingNativeRef.current = false;
        setNativeOpening(false);
        setStarting(false);
      }
    };

    window.addEventListener('focus', clearIfAwaiting);
    document.addEventListener('visibilitychange', clearIfAwaiting);

    return () => {
      window.removeEventListener('focus', clearIfAwaiting);
      document.removeEventListener('visibilitychange', clearIfAwaiting);
    };
  }, [isMobile]);

  /**
   * Bigger watermark (responsive to image size)
   */
  const drawOverlayToCanvas = useCallback(
    (
      drawBase: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
      w: number,
      h: number
    ) => {
      const c = canvasRef.current;
      if (!c) return null;

      c.width = w;
      c.height = h;

      const ctx = c.getContext('2d');
      if (!ctx) return null;

      drawBase(ctx, w, h);

      const ts = format(new Date(), 'dd MMM yyyy HH:mm:ss', { locale: localeID });
      const modeText = mode === 'in' ? 'ABSEN MASUK' : 'ABSEN PULANG';

      // --- scale settings ---
      const scale = Math.min(w, h);
      const pad = clamp(Math.round(scale * 0.028), 18, 44);
      const bandH = clamp(Math.round(h * 0.16), 140, 220);
      const titleSize = clamp(Math.round(scale * 0.045), 22, 44);
      const metaSize = clamp(Math.round(scale * 0.034), 18, 34);
      const smallSize = clamp(Math.round(scale * 0.03), 16, 30);

      // band
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.62)';
      ctx.fillRect(0, h - bandH, w, bandH);

      // subtle top line
      ctx.fillStyle = 'rgba(255,255,255,0.20)';
      ctx.fillRect(0, h - bandH, w, 2);

      // line 1: brand + mode
      ctx.fillStyle = '#fff';
      ctx.font = `700 ${titleSize}px system-ui`;
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(`JKerp • ${modeText}`, pad, h - bandH + pad + titleSize);

      // line 2: timestamp
      ctx.font = `600 ${metaSize}px system-ui`;
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.fillText(ts, pad, h - bandH + pad + titleSize + Math.round(metaSize * 1.25));

      // line 3: coords
      if (coords) {
        ctx.font = `600 ${smallSize}px system-ui`;
        ctx.fillStyle = 'rgba(255,255,255,0.86)';
        ctx.fillText(`Lat ${coords.lat.toFixed(5)}, Lng ${coords.lng.toFixed(5)}`, pad, h - pad);
      }

      ctx.restore();

      return c.toDataURL('image/jpeg', 0.9);
    },
    [coords, mode]
  );

  // Capture from live preview (front camera)
  const captureFromVideo = useCallback(() => {
    if (!videoRef.current) return;

    const v = videoRef.current;

    const w = v.videoWidth || captureSizeRef.current?.w || 0;
    const h = v.videoHeight || captureSizeRef.current?.h || 0;

    if (!w || !h) {
      setError('Kamera belum siap. Tunggu sebentar lalu coba ambil foto lagi.');
      return;
    }

    const dataUrl = drawOverlayToCanvas(
      (ctx, W, H) => {
        ctx.save();
        if (useFront) {
          ctx.translate(W, 0);
          ctx.scale(-1, 1);
        }
        ctx.drawImage(v, 0, 0, W, H);
        ctx.restore();
      },
      w,
      h
    );

    if (!dataUrl) return;

    setPhoto(dataUrl);
    stopCamera();
  }, [drawOverlayToCanvas, stopCamera, useFront]);

  const onNativeFile = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];

      // allow reselect same file
      e.target.value = '';

      awaitingNativeRef.current = false;
      setNativeOpening(false);

      if (!file) {
        setStarting(false);
        return;
      }

      try {
        setStarting(true);

        let bmp: ImageBitmap;
        try {
          // @ts-ignore
          bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
        } catch {
          bmp = await createImageBitmap(file);
        }

        const w = bmp.width;
        const h = bmp.height;

        const dataUrl = drawOverlayToCanvas((ctx, W, H) => ctx.drawImage(bmp, 0, 0, W, H), w, h);

        if (!dataUrl) return;

        setPhoto(dataUrl);
      } catch {
        setError('Gagal memproses foto dari kamera.');
      } finally {
        setStarting(false);
      }
    },
    [drawOverlayToCanvas]
  );

  const retake = useCallback(() => {
    setPhoto(null);
    setError(null);
    setVideoReady(false);

    startedRef.current = false;

    // try front preview camera again
    if (canPreviewCamera) startCamera();
    else {
      requestGeo();
      openSystemCamera();
    }
  }, [canPreviewCamera, openSystemCamera, requestGeo, startCamera]);

  const submit = useCallback(() => {
    if (!photo) return;

    stopCamera();
    onSubmit({ photoDataUrl: photo, takenAt: new Date(), coords });

    setPhoto(null);
    onOpenChange(false);
  }, [coords, onOpenChange, onSubmit, photo, stopCamera]);

  const title = `Absen Foto — ${mode === 'in' ? 'Masuk' : 'Pulang'}`;

  const captureButtonDisabled =
    !!error || starting || nativeOpening || (canPreviewCamera ? !stream || !videoReady : false);

  return (
    <Dialog open={open} onOpenChange={(v) => (v ? onOpenChange(true) : closeDialog())}>
      <DialogContent
        className={cn(
          '[&>button.absolute]:hidden',
          'p-0',
          // Mobile fullscreen
          'fixed inset-0 h-[100dvh] w-screen overflow-hidden sm:relative sm:h-[min(680px,90dvh)] sm:w-[min(520px,calc(100vw-32px))] sm:rounded-2xl'
        )}
      >
        {/* native camera input */}
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          capture="user"
          className="hidden"
          onChange={onNativeFile}
        />

        <div className="flex h-full flex-col bg-white">
          {/* Header */}
          <div className="shrink-0 border-b border-black/5 bg-white">
            <DialogHeader className="px-4 pt-4 sm:px-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <DialogTitle className="text-base font-semibold text-black">{title}</DialogTitle>

                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white px-3 py-1 text-xs font-semibold text-black/70">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Verifikasi foto
                    </span>

                    <span
                      className={cn(
                        'inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold',
                        geoOk
                          ? 'border-black/10 bg-[var(--color-success-light)] text-[var(--color-success)]'
                          : 'border-black/10 bg-[var(--color-gray-200)] text-black/60'
                      )}
                    >
                      <MapPinIcon className="h-3.5 w-3.5" />
                      {geoOk ? 'Lokasi terdeteksi' : 'Lokasi belum terdeteksi'}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={closeDialog}
                  className="grid h-9 w-9 place-items-center rounded-xl border border-black/10 bg-white text-black/60 hover:text-black"
                  aria-label="Tutup"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </DialogHeader>
            <div className="h-3" />
          </div>

          {/* Body */}
          <div className="min-h-0 flex-1 overflow-y-auto px-4 sm:px-5">
            <div className="flex h-full flex-col">
              {/* Preview */}
              <div className="mt-3 flex-1">
                <div
                  className={cn(
                    'relative w-full overflow-hidden rounded-2xl border border-black/10 bg-black',
                    'aspect-[3/4] sm:aspect-auto sm:h-full sm:min-h-[420px]'
                  )}
                >
                  {error ? (
                    <div className="p-4 text-sm text-[var(--color-danger)]">
                      <div className="font-semibold">Gagal membuka kamera</div>
                      <div className="mt-1 text-white/80">{error}</div>

                      <div className="mt-3 flex flex-wrap gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            setError(null);
                            requestGeo();
                            startedRef.current = false;
                            startCamera();
                          }}
                          className="h-10 rounded-xl px-4 text-sm font-semibold"
                        >
                          Coba lagi
                        </Button>

                        {isMobile && (
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => {
                              requestGeo();
                              openSystemCamera();
                            }}
                            className="h-10 rounded-xl px-4 text-sm font-semibold"
                          >
                            Pakai kamera sistem
                          </Button>
                        )}
                      </div>
                    </div>
                  ) : photo ? (
                    <Image
                      src={photo}
                      alt="Preview"
                      fill
                      className="object-cover"
                      sizes="(min-width: 640px) 520px, 100vw"
                      unoptimized
                    />
                  ) : canPreviewCamera ? (
                    <>
                      <video
                        ref={videoRef}
                        playsInline
                        muted
                        className={cn('h-full w-full object-cover', useFront ? 'scale-x-[-1]' : '')}
                      />

                      {(starting || nativeOpening) && (
                        <div className="absolute inset-0 grid place-items-center bg-black/35">
                          <div className="inline-flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm font-semibold text-black">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Membuka kamera...
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="absolute inset-0 grid place-items-center bg-black">
                      <div className="px-6 text-center text-sm text-white/85">
                        <div className="font-semibold">Preview kamera tidak tersedia</div>
                        <div className="mt-1 text-white/70">
                          Tekan tombol “Ambil Foto” untuk membuka kamera sistem.
                        </div>
                      </div>

                      {(nativeOpening || starting) && (
                        <div className="absolute inset-0 grid place-items-center bg-black/35">
                          <div className="inline-flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm font-semibold text-black">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            {nativeOpening ? 'Membuka kamera...' : 'Memproses...'}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Info row */}
              <div className="mt-3 flex items-center justify-between gap-3 pb-3 text-xs text-black/60">
                <div className="inline-flex min-w-0 items-center gap-2">
                  <MapPinIcon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">
                    {coords
                      ? `Lat ${coords.lat.toFixed(5)}, Lng ${coords.lng.toFixed(5)}`
                      : 'Lokasi: —'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="shrink-0 border-t border-black/5 bg-white px-4 py-4 pb-[calc(16px+env(safe-area-inset-bottom))] sm:px-5">
            {!photo ? (
              <Button
                type="button"
                onClick={() => {
                  requestGeo();
                  if (canPreviewCamera) {
                    if (!stream || !videoReady) startCamera();
                    else captureFromVideo();
                  } else {
                    openSystemCamera();
                  }
                }}
                variant="black"
                className="h-11 w-full rounded-xl text-sm font-semibold"
                disabled={captureButtonDisabled}
              >
                <Camera className="mr-2 h-4 w-4" />
                Ambil Foto
              </Button>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant="outline-general"
                  onClick={retake}
                  className="h-11 w-full rounded-xl text-sm font-semibold"
                >
                  <Repeat className="mr-2 h-4 w-4" />
                  Ulangi
                </Button>
                <Button
                  type="button"
                  onClick={submit}
                  variant="black"
                  className="h-11 w-full rounded-xl text-sm font-semibold"
                >
                  Simpan
                </Button>
              </div>
            )}
          </div>

          <canvas ref={canvasRef} className="hidden" />
        </div>
      </DialogContent>
    </Dialog>
  );
}
