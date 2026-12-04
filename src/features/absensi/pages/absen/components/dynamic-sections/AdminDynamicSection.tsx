// ui-hris/src/features/absensi/pages/absen/components/dynamic-sections/AdminDynamicSection.tsx
'use client';

import type { ReactNode, KeyboardEvent } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, useCallback } from 'react';
import { format } from 'date-fns';
import { id as localeID } from 'date-fns/locale';
import { paths } from '@/routes/paths';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import PreviewPhoto from '@/components/ui/preview-photo';

import { ArrowLeft, CalendarDays, Camera, CheckCircle2, Clock, MapPin } from 'lucide-react';

import { getAttendanceById } from '@/api/attendance';
import type { Attendance, AttendanceStatus } from '@/types/attendance';
import { cdnUrl } from '@/utils/cdn';
import { parseApiDateTime } from '@/utils/datetime';
import { useGetOneUser } from '@/api/employee';

/* ───────────────── helpers ───────────────── */

const toHumanDate = (raw?: string | null) => {
  if (!raw) return '—';
  const d = parseApiDateTime(raw) ?? new Date(String(raw).replace(' ', 'T'));
  return isNaN(+d) ? '—' : format(d, 'dd/MM/yyyy', { locale: localeID });
};

const toHumanTime = (raw?: string | null) => {
  if (!raw) return '—';
  if (/^\d{2}:\d{2}:\d{2}$/.test(raw)) return raw;
  const d = parseApiDateTime(raw) ?? new Date(String(raw).replace(' ', 'T'));
  return isNaN(+d) ? '—' : format(d, 'HH:mm:ss', { locale: localeID });
};

const statusLabel: Record<NonNullable<AttendanceStatus> | 'ABSENT' | 'UNKNOWN', string> = {
  ON_TIME: 'Hadir',
  LATE: 'Terlambat',
  GO_HOME_EARLY: 'Pulang Cepat',
  EARLY_LEAVE: 'Pulang Cepat',
  HOLIDAY_WORK: 'Kerja Libur',
  ABSENT: 'Tidak Hadir',
  UNKNOWN: '—',
};

function StatusBadge({ status }: { status?: AttendanceStatus | null }) {
  const key = (status ?? 'UNKNOWN') as keyof typeof statusLabel;
  const label = statusLabel[key] ?? statusLabel.UNKNOWN;

  const isLate = status === 'LATE';
  const cls = isLate ? 'bg-rose-100 text-rose-700' : 'bg-gray-200 text-gray-700';

  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${cls}`}
    >
      {label}
    </span>
  );
}

function KV({ label, value, icon }: { label: string; value?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="rounded-2xl border-0 bg-white p-4 shadow-sm ring-1 ring-gray-300">
      <div className="text-[12px] font-medium text-gray-700">{label}</div>
      <div className="mt-1 inline-flex items-center gap-1">
        {icon ? <span className="text-gray-700">{icon}</span> : null}
        <div className="font-semibold text-black">{value ?? '—'}</div>
      </div>
    </div>
  );
}

/**
 * ✅ PhotoBox versi ADMIN — sama behavior-nya dengan Employee:
 * - bisa diklik kalau ada src + onClick
 * - bisa Enter / Space untuk open preview
 */
function PhotoBox({
  src,
  alt,
  onClick,
}: {
  src?: string | null;
  alt: string;
  onClick?: () => void;
}) {
  const clickable = Boolean(src && onClick);

  return (
    <div
      role={clickable ? 'button' : undefined}
      tabIndex={clickable ? 0 : -1}
      onClick={clickable ? onClick : undefined}
      onKeyDown={
        clickable
          ? (e: KeyboardEvent<HTMLDivElement>) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick?.();
              }
            }
          : undefined
      }
      className={[
        'relative h-40 w-full overflow-hidden rounded-lg bg-gray-200 shadow-sm ring-1 ring-gray-300',
        clickable
          ? 'cursor-pointer transition hover:scale-[1.02] hover:ring-[var(--color-primary)]'
          : '',
      ].join(' ')}
    >
      {src ? (
        <>
          <Image src={src} alt={alt} fill className="object-cover" unoptimized />
          {clickable ? (
            <div className="pointer-events-none absolute inset-0 bg-black/0 transition group-hover:bg-black/5" />
          ) : null}
        </>
      ) : (
        <div className="flex h-full items-center justify-center text-gray-600">
          <Camera className="mr-2 h-4 w-4" /> Tidak ada foto
        </div>
      )}
    </div>
  );
}

function MiniMap({ lat, lng }: { lat?: number; lng?: number }) {
  const ok = Number.isFinite(lat) && Number.isFinite(lng);

  if (!ok) {
    return (
      <div className="grid h-40 place-content-center rounded-lg bg-gray-200 text-xs text-gray-700 shadow-sm ring-1 ring-gray-300">
        Lokasi tidak tersedia
      </div>
    );
  }

  const src = `https://www.google.com/maps?q=${lat},${lng}&z=17&hl=id&output=embed`;

  return (
    <div className="relative h-40 w-full overflow-hidden rounded-lg shadow-sm ring-1 ring-gray-300">
      <iframe
        src={src}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        className="h-full w-full"
        aria-label="Peta lokasi"
      />
      <a
        href={`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`}
        target="_blank"
        rel="noreferrer"
        className="absolute top-2 right-2 rounded bg-white/90 px-2 py-1 text-xs font-medium shadow"
      >
        Buka di Maps
      </a>
    </div>
  );
}

/* ───────────────── component ───────────────── */

export default function AdminDynamicSection({
  employeeId,
  attendanceId,
}: {
  employeeId: string;
  attendanceId: string;
}) {
  const router = useRouter();

  const [data, setData] = useState<Attendance | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // ✅ modal preview foto (same as employee)
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);

  const openPreview = useCallback((src?: string | null) => {
    if (!src) return;
    setPreviewSrc(src);
    setPhotoModalOpen(true);
  }, []);

  // KUNCI: identitas user HARUS dari employeeId context
  const { user: employee } = useGetOneUser(employeeId);

  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        setError(null);
        setLoading(true);

        const res = await getAttendanceById(attendanceId);
        const detail = (res as any)?.data ?? res;
        if (mounted) setData(detail ?? null);
      } catch (e: any) {
        if (mounted) {
          setData(null);
          setError(e?.message || 'Gagal memuat data');
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [attendanceId]);

  const displayUser = useMemo(() => {
    return employee ?? (data as any)?.user ?? null;
  }, [employee, data]);

  const nip = displayUser?.nip ?? '—';
  const fullName =
    [displayUser?.first_name, displayUser?.last_name].filter(Boolean).join(' ') ||
    (displayUser as any)?.name ||
    '—';

  const avatarSrc =
    cdnUrl((displayUser as any)?.photo_url) ||
    (displayUser as any)?.photo_url ||
    '/images/avatar.svg';

  const inTime = toHumanTime((data as any)?.checkIn?.taken_at ?? null);
  const outTime = toHumanTime((data as any)?.checkOut?.taken_at ?? null);

  // ✅ pastikan jadi URL CDN
  const inPhoto = cdnUrl((data as any)?.checkIn?.photo_in);
  const outPhoto = cdnUrl((data as any)?.checkOut?.photo_out);

  const inLat = (data as any)?.checkIn ? Number((data as any).checkIn.latitude_in) : undefined;
  const inLng = (data as any)?.checkIn ? Number((data as any).checkIn.longitude_in) : undefined;
  const outLat = (data as any)?.checkOut ? Number((data as any).checkOut.latitude_out) : undefined;
  const outLng = (data as any)?.checkOut ? Number((data as any).checkOut.longitude_out) : undefined;

  const inAddr =
    Number.isFinite(inLat) && Number.isFinite(inLng)
      ? `Lat ${Number(inLat).toFixed(5)}, Lng ${Number(inLng).toFixed(5)}`
      : '—';

  const outAddr =
    Number.isFinite(outLat) && Number.isFinite(outLng)
      ? `Lat ${Number(outLat).toFixed(5)}, Lng ${Number(outLng).toFixed(5)}`
      : '—';

  const noteText = String((data as any)?.note ?? '').trim();

  if (loading) {
    return (
      <div className="mx-auto max-w-screen-xl space-y-5 px-3 sm:px-4 lg:px-6">
        <div className="animate-pulse space-y-4">
          <div className="h-6 w-48 rounded bg-gray-200" />
          <Card className="h-28 w-full rounded-xl bg-gray-100" />
          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="h-72 w-full rounded-xl bg-gray-100" />
            <Card className="h-72 w-full rounded-xl bg-gray-100" />
          </div>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-screen-sm space-y-4 px-3 sm:px-4 lg:px-6">
        <Card className="p-6 text-center">
          <div className="mb-2 text-lg font-semibold">Data absensi tidak ditemukan</div>
          <p className="text-muted-foreground text-sm">
            {error ?? 'Pastikan ID yang dibuka benar.'}
          </p>

          <div className="mt-4">
            <Button
              variant="outline"
              onClick={() => router.push(`${paths.absensi.employee}/${employeeId}`)}
            >
              <ArrowLeft className="mr-2 h-4 w-4" /> Kembali ke Riwayat Karyawan
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-screen-xl space-y-5 px-3 sm:px-4 lg:px-6">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-2xl leading-tight font-semibold">Detail Absensi Karyawan</h2>
        <div className="flex flex-wrap gap-2">
          <Button variant="black" onClick={() => router.back()}>
            <ArrowLeft className="mr-2 h-4 w-4" /> Kembali
          </Button>
        </div>
      </div>

      {/* Hero */}
      <Card className="p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="rounded-full"
              onClick={() => openPreview(avatarSrc)}
              aria-label="Preview foto profil"
            >
              <Image
                src={avatarSrc}
                alt={fullName}
                width={44}
                height={44}
                className="rounded-full object-cover transition hover:scale-105"
                unoptimized
              />
            </button>

            <div className="min-w-0">
              <div className="text-base font-semibold sm:text-lg">{fullName}</div>
              <div className="text-xs text-gray-500">
                NIP: <span className="font-medium">{nip}</span>
              </div>
            </div>
          </div>

          <div className="mt-1 flex items-center gap-2 sm:mt-0 sm:ml-auto">
            <StatusBadge status={(data as any)?.status} />
            <div className="flex items-center gap-2 text-sm text-gray-700">
              <CalendarDays className="h-4 w-4 opacity-70" />
              {toHumanDate((data as any)?.date)}
            </div>
          </div>
        </div>
      </Card>

      {/* Check-In / Check-Out */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <div className="mb-3 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-gray-700" />
            <h3 className="text-sm font-semibold text-gray-800">Check-In</h3>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <PhotoBox src={inPhoto} alt="Foto Check-In" onClick={() => openPreview(inPhoto)} />
            <div className="space-y-3">
              <KV label="Waktu" icon={<Clock className="h-4 w-4" />} value={inTime} />
              <KV label="Lokasi" icon={<MapPin className="h-4 w-4" />} value={inAddr} />
            </div>
          </div>

          <div className="mt-3">
            <MiniMap lat={inLat} lng={inLng} />
          </div>
        </Card>

        <Card className="p-5">
          <div className="mb-3 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-gray-700" />
            <h3 className="text-sm font-semibold text-gray-800">Check-Out</h3>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <PhotoBox src={outPhoto} alt="Foto Check-Out" onClick={() => openPreview(outPhoto)} />
            <div className="space-y-3">
              <KV label="Waktu" icon={<Clock className="h-4 w-4" />} value={outTime} />
              <KV label="Lokasi" icon={<MapPin className="h-4 w-4" />} value={outAddr} />
            </div>
          </div>

          <div className="mt-3">
            <MiniMap lat={outLat} lng={outLng} />
          </div>
        </Card>
      </div>

      {/* Ringkasan */}
      <Card className="p-5">
        <h3 className="mb-3 text-sm font-semibold">Ringkasan</h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border-0 bg-white p-4 shadow-sm ring-1 ring-gray-300">
            <div className="text-[12px] font-medium text-gray-700">Status</div>
            <div className="mt-1">
              <StatusBadge status={(data as any)?.status} />
            </div>
          </div>
          <KV label="Tanggal" value={toHumanDate((data as any)?.date)} />
          <KV label="Check-In" icon={<Clock className="h-4 w-4" />} value={inTime} />
          <KV label="Check-Out" icon={<Clock className="h-4 w-4" />} value={outTime} />
        </div>
      </Card>

      {/* Catatan */}
      <Card className="p-5">
        <h3 className="mb-3 text-sm font-semibold">Catatan</h3>
        <div className="min-h-[72px] rounded-2xl border-0 bg-white p-4 shadow-sm ring-1 ring-gray-300">
          {noteText ? (
            <div className="text-[13px] leading-relaxed whitespace-pre-wrap text-gray-800">
              {noteText}
            </div>
          ) : (
            <div className="text-[13px] leading-relaxed text-gray-500">— Tidak ada catatan —</div>
          )}
        </div>
      </Card>

      {/* ✅ Dialog preview photo */}
      <PreviewPhoto
        isOpen={photoModalOpen}
        onClose={() => setPhotoModalOpen(false)}
        src={previewSrc ?? ''}
        alt="Preview Foto"
      />
    </div>
  );
}
