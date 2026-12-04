// src/features/absensi/pages/absen/components/sections/EmployeeSection.tsx
'use client';

import { useMemo, useState, useEffect, useCallback, useRef } from 'react';
import type { ReactNode } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { format } from 'date-fns';
import { id as localeID } from 'date-fns/locale';

import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { paths } from '@/routes/paths';
import PhotoCheckDialog from '@/components/attendance/PhotoCheckDialog';
import TodayPanel from '@/components/attendance/TodayPanel';
import { useAlert } from '@/components/providers/alert-dialog-global';

import {
  LayoutGrid,
  Table as TableIcon,
  ChevronRight,
  Filter as FilterIcon,
  X,
  LogIn,
  LogOut,
  AlarmClock,
  FileText,
  XCircle,
  ArrowLeft,
  CalendarDays,
} from 'lucide-react';

import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

import { getMyAttendances, checkIn, checkOut, useGetAttendanceMeToday } from '@/api/attendance';
import type { Attendance } from '@/types/attendance';
import { useAuthContext } from '@/auth/hooks';
import { parseApiDateTime } from '@/utils/datetime';
import { useAttendanceSummaryMe } from '@/features/dashboard/hooks/useAttendanceSummaryMe';
import { getLocal } from '@/utils/clientStorage';

/* ───────────────── helpers ───────────────── */

function cn(...v: Array<string | false | null | undefined>) {
  return v.filter(Boolean).join(' ');
}

const fmtYMD = (d: Date) => format(d, 'yyyy-MM-dd');
const fmtYM = (d: Date) => format(d, 'yyyy-MM');

function pad2(n: number) {
  return String(n).padStart(2, '0');
}
function toYMD(d: Date) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}
function monthKeyToRange(monthKey: string) {
  // monthKey: "yyyy-MM"
  const [yyRaw, mmRaw] = monthKey.split('-');
  const yy = Number(yyRaw);
  const mm = Number(mmRaw);
  if (!yy || !mm || mm < 1 || mm > 12) return null;

  const start = new Date(yy, mm - 1, 1);
  const end = new Date(yy, mm, 0);
  return { start, end, start_date: toYMD(start), end_date: toYMD(end) };
}

function permitMinutesToDays(minutes: number) {
  if (!minutes || minutes <= 0) return 0;
  return Math.ceil(minutes / 480); // 8 jam kerja
}

function toLocalHHmmss(raw?: unknown): string | undefined {
  if (!raw) return undefined;
  if (raw instanceof Date) return format(raw, 'HH:mm:ss', { locale: localeID });

  const s = String(raw);
  if (/^\d{2}:\d{2}:\d{2}$/.test(s)) return s;

  // datetime string
  if (/\d{4}-\d{2}-\d{2}/.test(s)) {
    const d = parseApiDateTime(s);
    return d ? format(d, 'HH:mm:ss', { locale: localeID }) : undefined;
  }

  const m = s.match(/(\d{2}:\d{2}:\d{2})/);
  return m?.[1];
}

const first = (...xs: any[]) => xs.find((x) => x != null && x !== '');

function pickInTimeAny(a: any) {
  const ci = a?.checkIn ?? a?.check_in ?? null;
  const hit = first(
    ci?.taken_at,
    ci?.time,
    ci?.check_time,
    ci?.at,
    a?.check_in_at,
    a?.check_in_time,
    a?.clock_in_at,
    a?.clock_in,
    a?.scan_in,
    a?.in_time
  );
  return toLocalHHmmss(hit);
}

function pickOutTimeAny(a: any) {
  const co = a?.checkOut ?? a?.check_out ?? null;
  const hit = first(
    co?.taken_at,
    co?.time,
    co?.check_time,
    co?.at,
    a?.check_out_at,
    a?.check_out_time,
    a?.clock_out_at,
    a?.clock_out,
    a?.scan_out,
    a?.out_time
  );
  return toLocalHHmmss(hit);
}

function pickDateYMD(a: any): string {
  const ci = a?.checkIn ?? a?.check_in ?? null;
  const co = a?.checkOut ?? a?.check_out ?? null;

  const src = first(
    ci?.taken_at,
    ci?.time,
    a?.check_in_at,
    a?.check_in_time,
    a?.clock_in_at,
    a?.clock_in,
    a?.scan_in,
    co?.taken_at,
    co?.time,
    a?.check_out_at,
    a?.check_out_time,
    a?.clock_out_at,
    a?.clock_out,
    a?.scan_out,
    a?.attendance_date,
    a?.date,
    a?.created_at
  );

  if (typeof src === 'string') {
    if (src.length >= 10) {
      const d = parseApiDateTime(src);
      if (d) return fmtYMD(d);
      return src.slice(0, 10);
    }
  }

  try {
    const d = src instanceof Date ? src : new Date(src);
    return fmtYMD(new Date(d.getFullYear(), d.getMonth(), d.getDate()));
  } catch {
    return fmtYMD(new Date());
  }
}

type DayStatus =
  | 'PRESENT'
  | 'ABSENT'
  | 'PERMIT'
  | 'SICK'
  | 'LEAVE'
  | 'BUSINESS_TRIP'
  | 'HOLIDAY'
  | 'UNKNOWN';

type StatusKey = 'HADIR' | 'TELAT' | 'IZIN' | 'CUTI' | 'DINAS' | 'MANGKIR' | 'UNKNOWN';

const STATUS_BADGE: Record<StatusKey, { label: string; badge: string; chip: string }> = {
  HADIR: {
    label: 'Hadir',
    badge: 'bg-[var(--color-success-light)] text-[var(--color-success)]',
    chip: 'border-[var(--color-success)]/20 bg-[var(--color-success-light)] text-[var(--color-success)]',
  },
  TELAT: {
    label: 'Telat',
    badge: 'bg-[var(--color-light-orange)] text-black',
    chip: 'border-black/10 bg-[var(--color-light-orange)] text-black',
  },
  IZIN: {
    label: 'Izin',
    badge: 'bg-[var(--color-light-blue)] text-black',
    chip: 'border-black/10 bg-[var(--color-light-blue)] text-black',
  },
  CUTI: {
    label: 'Cuti',
    badge: 'bg-[var(--color-light-blue)] text-black',
    chip: 'border-black/10 bg-[var(--color-light-blue)] text-black',
  },
  DINAS: {
    label: 'Dinas',
    badge: 'bg-[var(--color-light-blue)] text-black',
    chip: 'border-black/10 bg-[var(--color-light-blue)] text-black',
  },
  MANGKIR: {
    label: 'Mangkir',
    badge: 'bg-[var(--color-danger-light)] text-[var(--color-danger)]',
    chip: 'border-[var(--color-danger)]/20 bg-[var(--color-danger-light)] text-[var(--color-danger)]',
  },
  UNKNOWN: {
    label: '—',
    badge: 'bg-[var(--color-gray-300)] text-[var(--color-gray)]',
    chip: 'border-black/10 bg-[var(--color-gray-200)] text-[var(--color-gray)]',
  },
};

type ViewMode = 'cards' | 'table';

type Row = {
  id: string;
  date: string; // yyyy-MM-dd

  // raw from API
  dayStatus: DayStatus;
  scheduleStatus?: string; // ex: OUT_OF_SCHEDULE

  // derived for UI
  statusKey: StatusKey;

  checkIn?: { time?: string; notes?: string };
  checkOut?: { time?: string; notes?: string };
};

function normalizeDayStatus(a: any): DayStatus {
  const s = String(a?.day_status ?? a?.dayStatus ?? '').toUpperCase();
  if (s === 'ON_PERMIT') return 'PERMIT';
  if (s === 'ON_LEAVE') return 'LEAVE';
  if (s === 'ON_TRIP') return 'BUSINESS_TRIP';

  switch (s) {
    case 'PRESENT':
    case 'ABSENT':
    case 'PERMIT':
    case 'SICK':
    case 'LEAVE':
    case 'BUSINESS_TRIP':
    case 'HOLIDAY':
      return s as DayStatus;
    default:
      return 'UNKNOWN';
  }
}

function isLateFromApi(a: any): boolean {
  const penalty = String(a?.penalty?.category ?? '').toUpperCase();
  if (penalty.includes('LATE') || penalty.includes('TERLAMBAT')) return true;

  const st = String(a?.status ?? '').toUpperCase();
  if (st.includes('LATE') || st.includes('TERLAMBAT')) return true;

  return false;
}

function toStatusKey(dayStatus: DayStatus, a: any): StatusKey {
  if (dayStatus === 'PRESENT') return isLateFromApi(a) ? 'TELAT' : 'HADIR';
  if (dayStatus === 'ABSENT') return 'MANGKIR';

  if (dayStatus === 'PERMIT') return 'IZIN';
  if (dayStatus === 'LEAVE') return 'CUTI';
  if (dayStatus === 'BUSINESS_TRIP') return 'DINAS';

  // NOTE: tetap tampil sebagai IZIN di list (kalau nanti mau beda, tambah tile "Sakit" sendiri)
  if (dayStatus === 'SICK') return 'IZIN';

  return 'UNKNOWN';
}

const toRow = (a: Attendance): Row => {
  const anyA = a as any;

  const dayStatus = normalizeDayStatus(anyA);
  const statusKey = toStatusKey(dayStatus, anyA);

  return {
    id: String(anyA.id),
    date: pickDateYMD(anyA),
    dayStatus,
    scheduleStatus: anyA?.status ? String(anyA.status) : undefined,
    statusKey,
    checkIn: { time: pickInTimeAny(anyA), notes: anyA?.note ?? undefined },
    checkOut: { time: pickOutTimeAny(anyA), notes: undefined },
  };
};

/* ───────────────── page ───────────────── */

export default function AttendanceHistoryPage() {
  const router = useRouter();
  const pathname = usePathname();

  const { user: authUser } = useAuthContext();
  const userId = (authUser as any)?.user_id || (authUser as any)?.id || '';

  const toDetail = useCallback(
    (id: string) => router.push(`${pathname}/${id}`),
    [router, pathname]
  );

  // month picker (yyyy-MM)
  const [monthKey, setMonthKey] = useState<string>(() => fmtYM(new Date()));
  const monthRange = useMemo(() => monthKeyToRange(monthKey), [monthKey]);

  // ✅ Summary API untuk tiles bulan
  const { summary: summaryMe } = useAttendanceSummaryMe(
    monthRange ? { start_date: monthRange.start_date, end_date: monthRange.end_date } : undefined
  );

  // filters
  const [status, setStatus] = useState<StatusKey | 'ALL'>('ALL');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');

  // desktop view
  const [view, setView] = useState<ViewMode>('table');

  // paging
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [rows, setRows] = useState<Row[]>([]);
  const [todayRow, setTodayRow] = useState<Row | null>(null);
  const [loading, setLoading] = useState(false);

  // filter dialog
  const [filterOpen, setFilterOpen] = useState(false);

  // Clock-in / Clock-out state
  const alert = useAlert();
  const [photoOpen, setPhotoOpen] = useState(false);
  const [photoMode, setPhotoMode] = useState<'in' | 'out'>('in');
  const [reloadTick, setReloadTick] = useState(0);
  const isSubmittingRef = useRef(false);
  const { attendanceId, refetchAttendanceToday } = useGetAttendanceMeToday();

  const openMasuk = () => {
    setPhotoMode('in');
    setPhotoOpen(true);
  };

  const openPulang = () => {
    setPhotoMode('out');
    setPhotoOpen(true);
  };

  const handleSubmitPhoto = async ({ photoDataUrl, coords }: any) => {
    if (isSubmittingRef.current) return;
    if (!coords) {
      alert.error('Lokasi belum terdeteksi');
      return;
    }
    isSubmittingRef.current = true;
    try {
      if (photoMode === 'in') {
        await checkIn({
          photoDataUrl,
          lat: coords.lat,
          lng: coords.lng,
        });
        alert.success('Absen masuk berhasil!');
      } else {
        if (!attendanceId) {
          alert.error('Attendance hari ini tidak ditemukan');
          return;
        }
        await checkOut({
          id: attendanceId,
          photoDataUrl,
          lat: coords.lat,
          lng: coords.lng,
        });
        alert.success('Absen pulang berhasil!');
      }
      await refetchAttendanceToday();
      setReloadTick((t) => t + 1);
      setPhotoOpen(false);
    } catch (e: any) {
      alert.error(e?.response?.data?.message || e?.message || 'Gagal menyimpan absen');
    } finally {
      isSubmittingRef.current = false;
    }
  };

  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        setLoading(true);

        const list = await getMyAttendances({ page: 1, per_page: 800 } as any);
        const mapped = (list || []).map(toRow).sort((a, b) => (a.date < b.date ? 1 : -1));
        if (mounted) setRows(mapped);

        // ambil data "hari ini" dari API list (from/to hari ini)
        const today = fmtYMD(new Date());
        let todayCandidate: Row | null = null;

        try {
          const todayList = await getMyAttendances({
            page: 1,
            per_page: 10,
            from: today,
            to: today,
          } as any);

          const todayMapped = (todayList || []).map(toRow).filter((r) => r.date === today);
          todayCandidate =
            todayMapped.sort((a, b) => {
              const ta = a.checkOut?.time || a.checkIn?.time || '';
              const tb = b.checkOut?.time || b.checkIn?.time || '';
              return ta < tb ? 1 : -1;
            })[0] ?? null;
        } catch {}

        // fallback local cache (kalau ada)
        if (!todayCandidate) {
          try {
            const key = `att:${today}`;
            const raw = getLocal(key);
            if (raw) {
              const cache = JSON.parse(raw);
              const inTime = cache?.in?.at ? toLocalHHmmss(cache.in.at) : undefined;
              const outTime = cache?.out?.at ? toLocalHHmmss(cache.out.at) : undefined;

              todayCandidate = {
                id: `local-${today}`,
                date: today,
                dayStatus: outTime || inTime ? 'PRESENT' : 'UNKNOWN',
                statusKey: outTime || inTime ? 'HADIR' : 'UNKNOWN',
                checkIn: { time: inTime },
                checkOut: { time: outTime },
              };
            }
          } catch {}
        }

        if (mounted) setTodayRow(todayCandidate);
      } catch (err) {
        console.error('load my attendance failed:', err);
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [userId, reloadTick]);

  const monthSummary = useMemo(() => {
    // local fallback (kalau summary API belum ready)
    const local = (() => {
      const range = monthKeyToRange(monthKey);
      if (!range) return { hadir: 0, telat: 0, izin: 0, mangkir: 0 };

      let hadir = 0;
      let telat = 0;
      let izin = 0; // ✅ PERMIT ONLY
      let mangkir = 0;

      for (const r of rows) {
        const d = new Date(r.date);
        if (d < range.start || d > range.end) continue;

        if (r.dayStatus === 'PRESENT') {
          hadir += 1;
          if (r.statusKey === 'TELAT') telat += 1;
          continue;
        }
        if (r.dayStatus === 'ABSENT') {
          mangkir += 1;
          continue;
        }
        if (r.dayStatus === 'PERMIT') {
          izin += 1;
          continue;
        }
      }

      return { hadir, telat, izin, mangkir };
    })();

    // ===== API-based =====

    // hadir & telat dari attendance root
    const totalPresent = summaryMe?.attendance?.detail?.total_present;
    const totalLate = summaryMe?.attendance?.detail?.total_late;

    const hadirApi =
      typeof totalPresent === 'number' && typeof totalLate === 'number'
        ? totalPresent + totalLate
        : undefined;

    const telatApi = typeof totalLate === 'number' ? totalLate : undefined;

    // ambil current month dari summary.absence
    const absence = summaryMe?.summary?.absence?.current_month;

    // ✅ IZIN = PERMIT ONLY
    const permitMinutes = Number(absence?.detail?.permit?.minutes ?? 0);
    const permitRequests = Number(absence?.detail?.permit?.requests ?? 0);

    // kalau backend suatu saat ngasih days langsung
    const permitDaysDirect = (absence?.detail?.permit as any)?.days;

    let izinDays = 0;
    if (typeof permitDaysDirect === 'number' && permitDaysDirect > 0) {
      izinDays = permitDaysDirect;
    } else if (permitMinutes > 0) {
      izinDays = permitMinutesToDays(permitMinutes);
    } else {
      izinDays = permitRequests; // fallback
    }

    const izinApi = izinDays > 0 ? izinDays : undefined;

    // ✅ MANGKIR: total_absent dikurangi hari berstatus (permit+trip+leave+sick)
    const totalAbsent = Number(summaryMe?.attendance?.detail?.total_absent ?? 0);

    const tripDays = Number(absence?.detail?.business_trip?.days ?? 0);
    const leaveDays = Number(absence?.detail?.leave?.days ?? 0);
    const sickDays = Number(absence?.detail?.sick?.days ?? 0);

    const mangkirComputed =
      totalAbsent > 0
        ? Math.max(0, totalAbsent - (tripDays + leaveDays + sickDays + Number(izinApi ?? 0)))
        : 0;

    const mangkirApi = totalAbsent > 0 ? mangkirComputed : undefined;

    return {
      hadir: hadirApi ?? local.hadir,
      telat: telatApi ?? local.telat,
      izin: izinApi ?? local.izin,
      mangkir: mangkirApi ?? local.mangkir,
    };
  }, [monthKey, rows, summaryMe]);

  /* Filtered + pagination */
  const filtered = useMemo(() => {
    const from = dateFrom ? new Date(dateFrom) : null;
    const to = dateTo ? new Date(dateTo) : null;

    return rows.filter((r) => {
      if (status !== 'ALL' && r.statusKey !== status) return false;
      const d = new Date(r.date);
      if (from && d < from) return false;
      if (to && d > to) return false;
      return true;
    });
  }, [rows, status, dateFrom, dateTo]);

  useEffect(() => setPage(1), [status, dateFrom, dateTo]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const todayLabel = todayRow ? STATUS_BADGE[todayRow.statusKey].label : 'Belum Ada Data';
  const todayClass = todayRow
    ? STATUS_BADGE[todayRow.statusKey].badge
    : 'bg-[var(--color-gray-200)] text-[var(--color-gray)]';

  const activeFilterCount = (status !== 'ALL' ? 1 : 0) + (dateFrom ? 1 : 0) + (dateTo ? 1 : 0);

  const monthLabel = useMemo(() => {
    const [yy, mm] = monthKey.split('-').map((x) => Number(x));
    const d = new Date(yy, (mm || 1) - 1, 1);
    return format(d, 'LLLL yyyy', { locale: localeID });
  }, [monthKey]);

  const goBack = useCallback(() => {
    if (typeof window !== 'undefined' && window.history.length > 1) router.back();
    else router.replace(paths.universal.home);
  }, [router]);

  return (
    <div className="mx-auto w-full space-y-5">
      {/* Reborn Header Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <Button
            type="button"
            variant="outline-general"
            size="small"
            className="h-9 w-9 shrink-0 rounded-xl p-0"
            onClick={goBack}
            title="Kembali"
            aria-label="Kembali"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="min-w-0">
            <div className="text-[10px] font-bold tracking-[0.14em] text-emerald-700 uppercase">
              PRESENSI HARIAN
            </div>
            <h2 className="truncate text-lg leading-tight font-bold tracking-tight text-slate-900 sm:text-xl">
              Riwayat Absensi
            </h2>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 sm:justify-end">
          {/* Toggle (desktop only) */}
          <div className="hidden shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-0.5 md:inline-flex">
            <button
              type="button"
              onClick={() => setView('cards')}
              aria-pressed={view === 'cards'}
              className={cn(
                'inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition',
                view === 'cards'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
              )}
              title="Cards"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">Kartu</span>
            </button>

            <button
              type="button"
              onClick={() => setView('table')}
              aria-pressed={view === 'table'}
              className={cn(
                'inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition',
                view === 'table'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
              )}
              title="Table"
            >
              <TableIcon className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">Tabel</span>
            </button>
          </div>

          {/* Filter */}
          <Button
            type="button"
            variant="outline-general"
            size="small"
            className="h-9 shrink-0 rounded-xl px-3.5"
            onClick={() => setFilterOpen(true)}
          >
            <FilterIcon className="h-3.5 w-3.5" />
            Filter
            {activeFilterCount > 0 && (
              <span className="ml-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-emerald-600 px-1.5 text-[10px] font-bold text-white">
                {activeFilterCount}
              </span>
            )}
          </Button>
        </div>
      </div>

      <PhotoCheckDialog
        open={photoOpen}
        onOpenChange={setPhotoOpen}
        mode={photoMode}
        onSubmit={handleSubmitPhoto}
      />

      {/* Bento Command Strip: Status Hari Ini + Presensi Cepat */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200/90 bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950 p-5 text-white shadow-sm lg:col-span-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[10px] font-bold tracking-[0.14em] text-emerald-300 uppercase">
                STATUS KEHADIRAN HARI INI
              </div>
              <div className="mt-1 text-base font-bold tracking-tight text-white">
                {format(new Date(), 'EEEE, dd MMM yyyy', { locale: localeID })}
              </div>
            </div>
            <Badge className={cn('rounded-full px-3 py-1 text-xs font-semibold', todayClass)}>
              {todayLabel}
            </Badge>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-white/10 bg-white/5 px-3.5 py-3 backdrop-blur-xs">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-300">
                <LogIn className="h-3.5 w-3.5 text-emerald-400" />
                Waktu Masuk
              </div>
              <div className="mt-1.5 font-mono text-lg font-bold tracking-tight text-white">
                {todayRow?.checkIn?.time ?? '—'}
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 px-3.5 py-3 backdrop-blur-xs">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-300">
                <LogOut className="h-3.5 w-3.5 text-sky-400" />
                Waktu Pulang
              </div>
              <div className="mt-1.5 font-mono text-lg font-bold tracking-tight text-white">
                {todayRow?.checkOut?.time ?? '—'}
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <TodayPanel onAbsenMasuk={openMasuk} onAbsenPulang={openPulang} />
        </div>
      </div>

      {/* Ringkasan Bulan */}
      <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="text-base font-bold tracking-tight text-slate-900">
              Rekap Kehadiran — <span className="text-emerald-700 capitalize">{monthLabel}</span>
            </div>
            <div className="mt-0.5 text-xs text-slate-500">
              Statistik kehadiran bulanan berdasarkan data presensi terverifikasi.
            </div>
          </div>

          <Input
            type="month"
            value={monthKey}
            onChange={(e) => setMonthKey(e.target.value)}
            className="h-9 w-full rounded-xl sm:w-44"
          />
        </div>

        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <SummaryTile tone="success" icon={<LogIn />} title="Hadir" value={monthSummary.hadir} />
          <SummaryTile
            tone="warning"
            icon={<AlarmClock />}
            title="Telat"
            value={monthSummary.telat}
          />
          <SummaryTile tone="info" icon={<FileText />} title="Izin" value={monthSummary.izin} />
          <SummaryTile
            tone="danger"
            icon={<XCircle />}
            title="Mangkir"
            value={monthSummary.mangkir}
          />
        </div>
      </div>

      <div className="space-y-3 md:hidden">
        <CardGrid rows={paged} onOpen={toDetail} loading={loading} />
      </div>

      <div className="hidden md:block">
        {view === 'cards' ? (
          <CardGrid rows={paged} onOpen={toDetail} loading={loading} />
        ) : (
          <TableView rows={paged} onOpen={toDetail} loading={loading} />
        )}
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-center gap-2">
        <Button
          variant="outline"
          size="small"
          className="rounded-xl"
          disabled={page <= 1}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
        >
          Prev
        </Button>
        <div className="text-sm text-[var(--color-gray)]">
          Halaman <span className="font-semibold text-black">{page}</span> dari{' '}
          <span className="font-semibold text-black">{totalPages}</span>
        </div>
        <Button
          variant="outline"
          size="small"
          className="rounded-xl"
          disabled={page >= totalPages}
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
        >
          Next
        </Button>
      </div>

      {/* Filter dialog */}
      <FilterDialog
        open={filterOpen}
        onOpenChange={setFilterOpen}
        status={status}
        setStatus={setStatus}
        dateFrom={dateFrom}
        setDateFrom={setDateFrom}
        dateTo={dateTo}
        setDateTo={setDateTo}
        onReset={() => {
          setStatus('ALL');
          setDateFrom('');
          setDateTo('');
        }}
      />
    </div>
  );
}

/* ───────────────── Filter Dialog ───────────────── */

function FilterDialog(props: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  status: StatusKey | 'ALL';
  setStatus: (v: StatusKey | 'ALL') => void;
  dateFrom: string;
  setDateFrom: (v: string) => void;
  dateTo: string;
  setDateTo: (v: string) => void;
  onReset: () => void;
}) {
  const {
    open,
    onOpenChange,
    status,
    setStatus,
    dateFrom,
    setDateFrom,
    dateTo,
    setDateTo,
    onReset,
  } = props;

  const applied = (status !== 'ALL' ? 1 : 0) + (dateFrom ? 1 : 0) + (dateTo ? 1 : 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-24px)] max-w-[560px] rounded-2xl p-0">
        <div className="border-b border-black/10 p-4">
          <div className="flex items-center justify-between gap-3">
            <DialogHeader className="p-0">
              <DialogTitle className="text-base font-semibold text-black">Filter</DialogTitle>
              <div className="mt-1 text-xs text-[var(--color-gray)]">
                Atur status dan rentang tanggal.
                {applied > 0 ? (
                  <span className="ml-2 font-semibold text-black">{applied} aktif</span>
                ) : null}
              </div>
            </DialogHeader>

            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="grid h-9 w-9 place-items-center rounded-xl border border-black/10 bg-white text-black/60 hover:text-black"
              aria-label="Tutup"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="space-y-4 p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-[var(--color-gray)]">Status</label>
              <select
                className="mt-2 h-10 w-full rounded-xl border border-black/10 bg-white px-3 text-sm font-semibold text-black outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20"
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
              >
                <option value="ALL">Semua</option>
                <option value="HADIR">Hadir</option>
                <option value="TELAT">Telat</option>
                <option value="IZIN">Izin</option>
                <option value="MANGKIR">Mangkir</option>
              </select>
            </div>

            <div className="hidden sm:block" />

            <div>
              <label className="text-xs font-semibold text-[var(--color-gray)]">Dari</label>
              <Input
                type="date"
                className="mt-2 h-10 rounded-xl border-black/10"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-[var(--color-gray)]">Sampai</label>
              <Input
                type="date"
                className="mt-2 h-10 rounded-xl border-black/10"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
              />
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline-general" onClick={onReset}>
              Reset
            </Button>
            <Button type="button" variant="black" onClick={() => onOpenChange(false)}>
              Terapkan
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ───────────────── small UI ───────────────── */

function SmallKV({ icon, label, value }: { icon?: ReactNode; label: string; value?: string }) {
  return (
    <div className="rounded-2xl border border-black/10 bg-white p-3 shadow-[0_1px_0_rgba(0,0,0,0.02)]">
      <div className="flex items-center gap-2 text-[11px] font-semibold text-[var(--color-gray)]">
        <span className="grid h-7 w-7 place-items-center rounded-xl bg-black/[0.03] text-black/70">
          {icon}
        </span>
        <span>{label}</span>
      </div>
      <div className="mt-2 text-sm font-semibold text-black">{value ?? '—'}</div>
    </div>
  );
}

function SummaryTile({
  icon,
  title,
  value,
  tone,
}: {
  icon: ReactNode;
  title: string;
  value: number;
  tone: 'success' | 'info' | 'warning' | 'danger';
}) {
  const toneMap: Record<typeof tone, { bubble: string; icon: string; border: string }> = {
    success: {
      bubble: 'bg-[var(--color-success-light)]',
      icon: 'text-[var(--color-success)]',
      border: 'border-[var(--color-success)]/20',
    },
    info: {
      bubble: 'bg-[var(--color-light-blue)]',
      icon: 'text-black',
      border: 'border-black/10',
    },
    warning: {
      bubble: 'bg-[var(--color-light-orange)]',
      icon: 'text-black',
      border: 'border-black/10',
    },
    danger: {
      bubble: 'bg-[var(--color-danger-light)]',
      icon: 'text-[var(--color-danger)]',
      border: 'border-[var(--color-danger)]/20',
    },
  };

  const t = toneMap[tone];

  return (
    <div className={cn('rounded-2xl border bg-white p-3 shadow-sm', t.border)}>
      <div className="flex items-center gap-3">
        <div
          className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-2xl', t.bubble, t.icon)}
        >
          <div className="h-5 w-5 [&>svg]:h-full [&>svg]:w-full">{icon}</div>
        </div>

        <div className="min-w-0">
          <div className="line-clamp-2 text-sm leading-snug font-semibold text-black">{title}</div>
          <div className="mt-1 text-sm text-[var(--color-gray)]">
            <span className="font-medium text-black">{value}</span> Hari
          </div>
        </div>
      </div>
    </div>
  );
}

/* ───────────────── Cards ───────────────── */

function CardGrid({
  rows,
  onOpen,
  loading,
}: {
  rows: Row[];
  onOpen: (id: string) => void;
  loading?: boolean;
}) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[...Array(6)].map((_, i) => (
          <div
            key={i}
            className="animate-pulse rounded-3xl border border-black/10 bg-white p-4 shadow-sm"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="h-10 w-10 rounded-2xl bg-black/10" />
                <div className="space-y-2">
                  <div className="h-4 w-44 rounded bg-black/10" />
                  <div className="h-3 w-28 rounded bg-black/10" />
                </div>
              </div>
              <div className="h-6 w-16 rounded-full bg-black/10" />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2">
              <div className="h-14 rounded-2xl bg-black/5" />
              <div className="h-14 rounded-2xl bg-black/5" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <Card className="rounded-2xl border border-black/10 bg-white p-8 text-center text-sm text-[var(--color-gray)] shadow-sm">
        Tidak ada data untuk filter saat ini.
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {rows.map((r) => {
        const isLocal = String(r.id).startsWith('local-');

        // ✅ hanya PRESENT yang boleh buka detail
        const canOpen = !isLocal && r.dayStatus === 'PRESENT';

        const chip = STATUS_BADGE[r.statusKey]?.chip ?? STATUS_BADGE.UNKNOWN.chip;
        const label = STATUS_BADGE[r.statusKey]?.label ?? '—';

        const dateText = format(new Date(r.date), 'EEEE, dd MMM yyyy', { locale: localeID });

        return (
          <Card
            key={r.id}
            role={canOpen ? 'button' : undefined}
            tabIndex={canOpen ? 0 : -1}
            onClick={() => canOpen && onOpen(r.id)}
            onKeyDown={(e) => {
              if (!canOpen) return;
              if (e.key === 'Enter' || e.key === ' ') onOpen(r.id);
            }}
            className={cn(
              'group relative overflow-hidden rounded-3xl border border-black/10 bg-white p-4 shadow-sm',
              canOpen
                ? 'cursor-pointer transition hover:shadow-[0_14px_30px_rgba(0,0,0,0.10)]'
                : 'cursor-not-allowed opacity-80',
              'focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/25 focus-visible:outline-none'
            )}
          >
            <div className="pointer-events-none absolute inset-0 opacity-0 transition group-hover:opacity-100">
              <div className="absolute -top-20 -right-20 h-56 w-56 rounded-full bg-black/[0.04]" />
              <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black/[0.02]" />
            </div>

            <div className="relative">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-start gap-3">
                    <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-black/[0.04] text-black/70">
                      <CalendarDays className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-[15px] font-semibold text-black">
                        {dateText}
                      </div>
                      <div className="mt-0.5 text-xs text-[var(--color-gray)]">
                        {canOpen ? 'Tap untuk lihat detail' : 'Detail hanya untuk absensi hadir'}
                      </div>
                    </div>
                  </div>
                </div>

                <span
                  className={cn(
                    'shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-semibold',
                    'inline-flex items-center gap-1',
                    chip
                  )}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-current/70" />
                  {label}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2">
                <div className="rounded-2xl border border-black/10 bg-black/[0.02] px-3 py-2">
                  <div className="text-[11px] font-semibold text-[var(--color-gray)]">Masuk</div>
                  <div className="mt-1 flex items-center gap-2 text-sm font-semibold text-black">
                    <LogIn className="h-4 w-4 text-black/55" />
                    {r.checkIn?.time ?? '—'}
                  </div>
                </div>

                <div className="rounded-2xl border border-black/10 bg-black/[0.02] px-3 py-2">
                  <div className="text-[11px] font-semibold text-[var(--color-gray)]">Pulang</div>
                  <div className="mt-1 flex items-center gap-2 text-sm font-semibold text-black">
                    <LogOut className="h-4 w-4 text-black/55" />
                    {r.checkOut?.time ?? '—'}
                  </div>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-end">
                <div
                  className={cn(
                    'inline-flex items-center gap-1 text-sm font-semibold',
                    canOpen ? 'text-black/70' : 'text-black/30'
                  )}
                >
                  Detail
                  <ChevronRight
                    className={cn(
                      'h-5 w-5 transition',
                      canOpen ? 'text-black/35 group-hover:text-black/60' : 'text-black/20'
                    )}
                  />
                </div>
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}

/* ───────────────── Table (desktop) ───────────────── */

function TableView({
  rows,
  onOpen,
  loading,
}: {
  rows: Row[];
  onOpen: (id: string) => void;
  loading?: boolean;
}) {
  return (
    <Card className="overflow-hidden rounded-2xl border border-black/10 bg-white p-0 shadow-sm">
      <div className="pointer-events-none sticky top-0 z-10 bg-black">
        <table className="w-full min-w-[860px] text-sm">
          <thead>
            <tr className="[&>th]:h-12 [&>th]:px-4 [&>th]:text-left [&>th]:font-semibold [&>th]:text-white">
              <th className="w-[260px]">Tanggal</th>
              <th className="w-[160px]">Status</th>
              <th className="w-[180px]">Check-in</th>
              <th className="w-[180px]">Check-out</th>
            </tr>
          </thead>
        </table>
      </div>

      <div className="w-full overflow-x-auto">
        <table className="w-full min-w-[860px] text-sm">
          <tbody>
            {loading ? (
              [...Array(6)].map((_, i) => (
                <tr key={i} className="animate-pulse">
                  <td className="px-4 py-4">
                    <div className="h-3 w-32 rounded bg-black/10" />
                  </td>
                  <td className="px-4 py-4">
                    <div className="h-6 w-24 rounded-full bg-black/10" />
                  </td>
                  <td className="px-4 py-4">
                    <div className="h-3 w-28 rounded bg-black/10" />
                  </td>
                  <td className="px-4 py-4">
                    <div className="h-3 w-28 rounded bg-black/10" />
                  </td>
                </tr>
              ))
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-sm text-[var(--color-gray)]">
                  Tidak ada data
                </td>
              </tr>
            ) : (
              rows.map((r, idx) => {
                const isLocal = String(r.id).startsWith('local-');
                const canOpen = !isLocal && r.dayStatus === 'PRESENT';

                return (
                  <tr
                    key={r.id}
                    className={cn(
                      idx % 2 ? 'bg-white' : 'bg-black/[0.02]',
                      canOpen
                        ? 'cursor-pointer transition hover:bg-black/[0.03]'
                        : 'cursor-not-allowed opacity-80'
                    )}
                    onClick={() => canOpen && onOpen(r.id)}
                  >
                    <td className="px-4 py-3 text-sm font-semibold text-black">
                      {format(new Date(r.date), 'dd MMM yyyy', { locale: localeID })}
                    </td>

                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          'inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold',
                          STATUS_BADGE[r.statusKey].chip
                        )}
                        title={`day_status: ${r.dayStatus}${r.scheduleStatus ? ` | status: ${r.scheduleStatus}` : ''}`}
                      >
                        {STATUS_BADGE[r.statusKey].label}
                      </span>
                    </td>

                    <td className="px-4 py-3 text-black/80">{r.checkIn?.time ?? '—'}</td>
                    <td className="px-4 py-3 text-black/80">{r.checkOut?.time ?? '—'}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
