// ui-hris\src\features\absensi\pages\absen\components\dynamic-sections\EmployeeDynamicSection.tsx

'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { id as localeID } from 'date-fns/locale';

import { paths } from '@/routes/paths';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  ArrowLeft,
  CalendarDays,
  Camera,
  CheckCircle2,
  Clock,
  MapPin,
  MessageSquarePlus,
} from 'lucide-react';

import { useAlert } from '@/components/providers/alert-dialog-global';
import { getAttendanceById, updateAttendanceNote } from '@/api/attendance';
import { useGetUserMe } from '@/api/employee';
import type { Attendance, AttendanceStatus } from '@/types/attendance';
import { cdnUrl } from '@/utils/cdn';
import { parseApiDateTime } from '@/utils/datetime';
import Avatar from '@/components/ui/Avatar';
import PreviewPhoto from '@/components/ui/preview-photo';

/* ───────────────── helpers ───────────────── */
const toHumanDate = (raw?: string | null) => {
  if (!raw) return '—';
  const d = parseApiDateTime(raw) ?? new Date(raw);
  if (isNaN(+d)) return '—';
  return format(d, 'dd/MM/yyyy', { locale: localeID });
};

const toHumanTime = (raw?: string | null) => {
  if (!raw) return '—';
  if (/^\d{2}:\d{2}:\d{2}$/.test(raw)) return raw; // already HH:mm:ss
  const d = parseApiDateTime(raw) ?? new Date(String(raw).replace(' ', 'T'));
  if (isNaN(+d)) return '—';
  return format(d, 'HH:mm:ss', { locale: localeID });
};

const statusLabel: Record<NonNullable<AttendanceStatus> | 'ABSENT' | 'UNKNOWN', string> = {
  ON_TIME: 'Hadir',
  LATE: 'Telat',
  GO_HOME_EARLY: 'Pulang Cepat',
  EARLY_LEAVE: 'Pulang Cepat',
  HOLIDAY_WORK: 'Kerja Libur',
  ABSENT: 'Mangkir',
  UNKNOWN: '—',
};

/* ───────── Badge: HANYA LATE yang berwarna merah ───────── */
function StatusBadge({ status }: { status?: AttendanceStatus | null }) {
  const label = statusLabel[(status ?? 'UNKNOWN') as keyof typeof statusLabel];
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

/* ───────── Kartu kecil netral untuk Waktu/Lokasi/Ringkasan ───────── */
function KV({
  label,
  value,
  icon,
}: {
  label: string;
  value?: React.ReactNode;
  icon?: React.ReactNode;
}) {
  return (
    <div
      className="w-full max-w-full min-w-0 rounded-2xl border-0 bg-white p-4 shadow-sm ring-1 ring-gray-300"
      style={{ border: 0 }}
    >
      <div className="text-[12px] font-medium text-gray-700">{label}</div>

      {/* FIX: jangan inline-flex (nggak wrap). Pakai flex + min-w-0 + wrap */}
      <div className="mt-1 flex min-w-0 items-start gap-1">
        {icon ? <span className="mt-[2px] shrink-0 text-gray-700">{icon}</span> : null}
        <div className="min-w-0 font-semibold [overflow-wrap:anywhere] break-words text-black">
          {value ?? '—'}
        </div>
      </div>
    </div>
  );
}

function EditNotesDialog({
  open,
  onOpenChange,
  initNote,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  initNote?: string;
  onSubmit: (note: string) => void;
}) {
  const [note, setNote] = useState(initNote ?? '');
  useEffect(() => setNote(initNote ?? ''), [initNote]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>Tambah/Koreksi Catatan</DialogTitle>
        </DialogHeader>

        <Textarea
          className="mt-1 min-h-[140px] resize-none"
          placeholder="Contoh: Telat karena macet di tol."
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />

        <DialogFooter>
          <Button variant="outline-general" onClick={() => onOpenChange(false)}>
            Batal
          </Button>
          <Button
            variant="black"
            className="mb-2"
            onClick={() => {
              onSubmit(note.trim());
              onOpenChange(false);
            }}
          >
            Simpan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ───────────────── component ───────────────── */
interface Props {
  employeeId?: string; // sekarang OPSIONAL
  attendanceId: string;
}

export default function EmployeeDynamic({ attendanceId }: Props) {
  const router = useRouter();
  const [data, setData] = useState<Attendance | null>(null);
  const [loading, setLoading] = useState(true);
  const [openNotes, setOpenNotes] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const alert = useAlert();
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);
  const { user: fetchedUser = null } = useGetUserMe();

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setError(null);
        const detail = await getAttendanceById(attendanceId);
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

  const inTime = toHumanTime(data?.checkIn?.taken_at as any);
  const outTime = toHumanTime(data?.checkOut?.taken_at as any);

  const inAddr = data?.checkIn
    ? `Lat ${Number(data.checkIn.latitude_in).toFixed(5)}, Lng ${Number(data.checkIn.longitude_in).toFixed(5)}`
    : '—';
  const outAddr = data?.checkOut
    ? `Lat ${Number(data.checkOut.latitude_out).toFixed(5)}, Lng ${Number(data.checkOut.longitude_out).toFixed(5)}`
    : '—';

  const inPhoto = cdnUrl(data?.checkIn?.photo_in);
  const outPhoto = cdnUrl(data?.checkOut?.photo_out);

  const inLat = data?.checkIn ? Number(data.checkIn.latitude_in) : undefined;
  const inLng = data?.checkIn ? Number(data.checkIn.longitude_in) : undefined;
  const outLat = data?.checkOut ? Number(data.checkOut.latitude_out) : undefined;
  const outLng = data?.checkOut ? Number(data.checkOut.longitude_out) : undefined;

  const noteText = (data?.note ?? '').trim();

  const saveNotes = async (note: string) => {
    if (!data) {
      alert.error('Data absensi tidak ditemukan');
      return;
    }

    alert.confirm('Yakin ingin menyimpan catatan ini?', async () => {
      try {
        const updated = await updateAttendanceNote(data.id, note);

        if (!updated) {
          throw new Error('Gagal memperbarui catatan');
        }

        setData(updated);
        alert.success('Catatan berhasil disimpan!');
      } catch (e: any) {
        const message = e?.response?.data?.message || e?.message || 'Gagal menyimpan catatan';
        alert.error(message);
      }
    });
  };

  /* ───────── UI states ───────── */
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
            {error ?? 'Pastikan tautan atau ID yang kamu buka sudah benar.'}
          </p>
          <div className="mt-4">
            <Button variant="outline" onClick={() => router.push('/absensi')}>
              <ArrowLeft className="mr-2 h-4 w-4" /> Kembali ke Riwayat
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full space-y-5">
      {/* Reborn Header Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <Button
            variant="outline-general"
            size="small"
            className="h-9 w-9 shrink-0 rounded-xl p-0"
            onClick={() => router.push(paths.absensi.root)}
            aria-label="Kembali"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="min-w-0">
            <div className="text-[10px] font-bold tracking-[0.14em] text-emerald-700 uppercase">
              PRESENSI TERVERIFIKASI
            </div>
            <h2 className="truncate text-lg leading-tight font-bold tracking-tight text-slate-900 sm:text-xl">
              Detail Absensi Saya
            </h2>
          </div>
        </div>

        <Button
          onClick={() => setOpenNotes(true)}
          variant="success"
          className="h-9 rounded-xl px-4 text-xs font-semibold"
        >
          <MessageSquarePlus className="h-4 w-4" />
          Tambah / Edit Catatan
        </Button>
      </div>

      {/* Reborn Identity Banner */}
      <div className="rounded-2xl border border-slate-200/90 bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950 p-5 text-white shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <Avatar
              src={fetchedUser?.photo_url || '/images/avatar.svg'}
              alt={fetchedUser?.nickname || 'nickname'}
              size={64}
              className="cursor-pointer ring-2 ring-white/20 transition hover:scale-105"
              onClick={() => {
                setPreviewSrc(fetchedUser?.photo_url || '/images/avatar.svg');
                setPhotoModalOpen(true);
              }}
            />
            <div className="min-w-0">
              <div className="truncate text-base font-bold tracking-tight text-white sm:text-lg">
                {fetchedUser?.first_name} {fetchedUser?.last_name}
              </div>
              <div className="mt-0.5 font-mono text-xs text-slate-300">
                NIP · {fetchedUser?.nip || '—'}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <StatusBadge status={data.status} />
            <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-slate-100">
              <CalendarDays className="h-3.5 w-3.5 text-emerald-300" />
              {toHumanDate(data.date)}
            </div>
          </div>
        </div>

        {/* Inline 4-Metric Strip */}
        <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-white/10 pt-4 sm:grid-cols-4">
          <div className="rounded-xl bg-white/5 px-3 py-2.5">
            <div className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
              Check-In
            </div>
            <div className="mt-1 font-mono text-sm font-bold text-emerald-300">{inTime}</div>
          </div>
          <div className="rounded-xl bg-white/5 px-3 py-2.5">
            <div className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
              Check-Out
            </div>
            <div className="mt-1 font-mono text-sm font-bold text-sky-300">{outTime}</div>
          </div>
          <div className="rounded-xl bg-white/5 px-3 py-2.5">
            <div className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
              Tanggal
            </div>
            <div className="mt-1 text-xs font-semibold text-white">{toHumanDate(data.date)}</div>
          </div>
          <div className="rounded-xl bg-white/5 px-3 py-2.5">
            <div className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
              Status
            </div>
            <div className="mt-1 text-xs font-semibold text-white">{data.status || '—'}</div>
          </div>
        </div>
      </div>

      {/* Bento 2-Column Check-In & Check-Out */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Check-In */}
        <Card className="p-5">
          <div className="mb-3.5 flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-emerald-50 text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
              </span>
              <h3 className="text-sm font-bold tracking-tight text-slate-900">Bukti Check-In</h3>
            </div>
            <span className="font-mono text-xs font-semibold text-emerald-700">{inTime}</span>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <PhotoBox
              src={inPhoto}
              alt="Foto Check-In"
              onClick={() => {
                setPreviewSrc(inPhoto ?? null);
                setPhotoModalOpen(true);
              }}
            />
            <div className="space-y-2.5">
              <KV label="Waktu Masuk" icon={<Clock className="h-4 w-4" />} value={inTime} />
              <KV label="Lokasi GPS" icon={<MapPin className="h-4 w-4" />} value={inAddr} />
            </div>
          </div>
          <div className="mt-3 overflow-hidden rounded-xl border border-slate-200/80">
            <MiniMap lat={inLat} lng={inLng} />
          </div>
        </Card>

        {/* Check-Out */}
        <Card className="p-5">
          <div className="mb-3.5 flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-sky-50 text-sky-700">
                <CheckCircle2 className="h-4 w-4" />
              </span>
              <h3 className="text-sm font-bold tracking-tight text-slate-900">Bukti Check-Out</h3>
            </div>
            <span className="font-mono text-xs font-semibold text-sky-700">{outTime}</span>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <PhotoBox
              src={outPhoto}
              alt="Foto Check-Out"
              onClick={() => {
                setPreviewSrc(outPhoto ?? null);
                setPhotoModalOpen(true);
              }}
            />
            <div className="space-y-2.5">
              <KV label="Waktu Pulang" icon={<Clock className="h-4 w-4" />} value={outTime} />
              <KV label="Lokasi GPS" icon={<MapPin className="h-4 w-4" />} value={outAddr} />
            </div>
          </div>
          <div className="mt-3 overflow-hidden rounded-xl border border-slate-200/80">
            <MiniMap lat={outLat} lng={outLng} />
          </div>
        </Card>
      </div>

      {/* Catatan */}
      <Card className="p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-bold tracking-tight text-slate-900">Catatan Presensi</h3>
          <button
            type="button"
            onClick={() => setOpenNotes(true)}
            className="text-xs font-semibold text-emerald-700 hover:underline"
          >
            Ubah catatan
          </button>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
          {noteText ? (
            <div className="text-sm leading-relaxed [overflow-wrap:anywhere] break-words whitespace-pre-wrap text-slate-800">
              {noteText}
            </div>
          ) : (
            <div className="text-xs text-slate-400 italic">
              Belum ada catatan tambahan untuk presensi hari ini.
            </div>
          )}
        </div>
      </Card>

      <EditNotesDialog
        open={openNotes}
        onOpenChange={setOpenNotes}
        initNote={data.note ?? ''}
        onSubmit={saveNotes}
      />

      <PreviewPhoto
        isOpen={photoModalOpen}
        onClose={() => setPhotoModalOpen(false)}
        src={previewSrc ?? ''}
        alt="Preview Foto"
      />
    </div>
  );
}

/* ───────────────── local tiny components ───────────────── */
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
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick?.();
              }
            }
          : undefined
      }
      className={[
        'relative h-40 w-full overflow-hidden rounded-lg bg-gray-200',
        'shadow-sm ring-1 ring-gray-300',
        clickable ? 'hover:ring-primary cursor-pointer transition hover:scale-[1.02]' : '',
      ].join(' ')}
      style={{ border: 0 }}
    >
      {src ? (
        <Image src={src} alt={alt} fill className="object-cover" unoptimized />
      ) : (
        <div className="flex h-full items-center justify-center text-gray-600">
          <Camera className="mr-2 h-4 w-4" /> Tidak ada foto
        </div>
      )}
    </div>
  );
}

function MiniMap({ lat, lng }: { lat?: number; lng?: number }) {
  const valid =
    typeof lat === 'number' && isFinite(lat) && typeof lng === 'number' && isFinite(lng);

  if (!valid) {
    return (
      <div
        className="grid h-40 place-content-center rounded-lg bg-gray-200 text-xs text-gray-700 shadow-sm ring-1 ring-gray-300"
        style={{ border: 0 }}
      >
        Lokasi tidak tersedia
      </div>
    );
  }

  const src = `https://www.google.com/maps?q=${lat},${lng}&z=17&hl=id&output=embed`;

  return (
    <div
      className="relative h-40 w-full overflow-hidden rounded-lg shadow-sm ring-1 ring-gray-300"
      style={{ border: 0 }}
    >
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
