'use client';

import React, { useCallback, useMemo, useState } from 'react';
import {
  AlertCircleIcon,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  LayoutGrid,
  RefreshCw,
  Table as TableIcon,
} from 'lucide-react';

import {
  deleteMeetingRoomBooking,
  extractApiErrorMessage,
  useGetMeetingRoomOptions,
  useGetMonthlyMeetingRoomBookings,
} from '@/api/meeting-room-book';
import { useGetUserMe } from '@/api/employee';
import { useAuthContext } from '@/auth/hooks';

import type { MeetingRoomBookingItem, MeetingRoomOption } from '@/types/meeting-room-book';
import type { BookingDayCard, BookingFormDialogState, BookingItemDialogState } from './types';

import { useAlert } from '@/components/providers/alert-dialog-global';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

import DetailDialog from './components/dialogs/DetailDialog';
import BookingFormDialog from './components/forms/BookingFormDialog';
import { formatIsoTime, getJakartaTodayYmd, toDateInputValue } from '@/utils/format-time';

type ViewMode = 'calendar' | 'list';

type BookingUserLike = {
  id?: string;
  first_name?: string;
  last_name?: string;
  name?: string;
  full_name?: string;
};

type BookingItemLike = MeetingRoomBookingItem & {
  user_id?: string;
  user?: string | BookingUserLike | null;
  created_by?: string | BookingUserLike | null;
  booked_by?: string | BookingUserLike | null;
};

function getJakartaNow() {
  const now = new Date();

  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);

  const year = Number(
    parts.find((part) => part.type === 'year')?.value || new Date().getFullYear()
  );
  const month = Number(
    parts.find((part) => part.type === 'month')?.value || new Date().getMonth() + 1
  );
  const day = Number(parts.find((part) => part.type === 'day')?.value || new Date().getDate());

  return { year, month, day };
}

function useIsMobile(breakpointPx = 768) {
  const [isMobile, setIsMobile] = React.useState(false);

  React.useEffect(() => {
    if (typeof window === 'undefined') return;

    const mq = window.matchMedia(`(max-width: ${breakpointPx - 1}px)`);
    const apply = () => setIsMobile(mq.matches);

    apply();
    mq.addEventListener?.('change', apply);

    return () => mq.removeEventListener?.('change', apply);
  }, [breakpointPx]);

  return isMobile;
}

function formatDayLabel(day?: string) {
  const map: Record<string, string> = {
    Monday: 'Senin',
    Tuesday: 'Selasa',
    Wednesday: 'Rabu',
    Thursday: 'Kamis',
    Friday: 'Jumat',
    Saturday: 'Sabtu',
    Sunday: 'Minggu',
  };

  return map[day || ''] || day || '-';
}

function formatMonthLabel(month: number) {
  const map: Record<number, string> = {
    1: 'Januari',
    2: 'Februari',
    3: 'Maret',
    4: 'April',
    5: 'Mei',
    6: 'Juni',
    7: 'Juli',
    8: 'Agustus',
    9: 'September',
    10: 'Oktober',
    11: 'November',
    12: 'Desember',
  };

  return map[month] || '-';
}

function isToday(date: string) {
  const now = getJakartaNow();
  const today = `${now.year}-${String(now.month).padStart(2, '0')}-${String(now.day).padStart(
    2,
    '0'
  )}`;
  return date === today;
}

function sortByNearestTime(items: MeetingRoomBookingItem[]) {
  return [...items].sort((a, b) => {
    const aTime = new Date(a.start_at || '').getTime();
    const bTime = new Date(b.start_at || '').getTime();
    return aTime - bTime;
  });
}

function getAgendaPreview(value?: string | null) {
  const text = (value || '').trim();
  if (!text) return 'Belum ada tujuan meeting';
  return text;
}

function normalizeBackendMessage(message: string) {
  const lower = message.toLowerCase();

  if (lower.includes('overlaps with another booking')) {
    return 'Jadwal booking bentrok dengan booking ruang meeting lainnya.';
  }

  if (lower.includes('cannot be deleted after booking period starts')) {
    return 'Booking tidak dapat dihapus setelah periode booking dimulai.';
  }

  if (lower.includes('not allowed')) {
    return 'Anda tidak memiliki akses untuk mengubah data booking ini.';
  }

  if (lower.includes('booking not found')) {
    return 'Data booking tidak ditemukan.';
  }

  if (lower.includes('invalid booking id')) {
    return 'ID booking tidak valid.';
  }

  if (lower.includes('missing user context')) {
    return 'Data pengguna login tidak ditemukan.';
  }

  return message;
}

function normalizeName(value?: string | null) {
  return (value || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function extractNameFromUnknownUser(value?: unknown) {
  if (!value) return '';

  if (typeof value === 'string') return value.trim();

  if (typeof value === 'object') {
    const user = value as BookingUserLike;
    const fullName =
      user.full_name ||
      user.name ||
      [user.first_name, user.last_name].filter(Boolean).join(' ').trim();

    return fullName || '';
  }

  return '';
}

function hasObjectId(value: unknown): value is { id: string } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    typeof (value as { id?: unknown }).id === 'string'
  );
}

function isMeetingRoomOption(value: unknown): value is MeetingRoomOption {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    typeof (value as { id?: unknown }).id === 'string' &&
    'name' in value &&
    typeof (value as { name?: unknown }).name === 'string'
  );
}

function getBookingOwnerId(item?: MeetingRoomBookingItem | null) {
  if (!item) return '';

  const booking = item as BookingItemLike;

  if (booking.user_id) return String(booking.user_id);

  if (hasObjectId(booking.user)) return booking.user.id;
  if (hasObjectId(booking.created_by)) return booking.created_by.id;
  if (hasObjectId(booking.booked_by)) return booking.booked_by.id;

  return '';
}

function getBookingOwnerName(item?: MeetingRoomBookingItem | null) {
  if (!item) return '';

  const booking = item as BookingItemLike;

  return (
    extractNameFromUnknownUser(booking.user) ||
    extractNameFromUnknownUser(booking.created_by) ||
    extractNameFromUnknownUser(booking.booked_by) ||
    ''
  );
}

function canCreateBookingDate(date?: string | null) {
  if (!date) return false;
  return date >= getJakartaTodayYmd();
}

function isBookingDateEditable(item?: MeetingRoomBookingItem | null) {
  if (!item?.start_at) return false;

  const bookingDate = toDateInputValue(item.start_at);
  if (!bookingDate) return false;

  return bookingDate >= getJakartaTodayYmd();
}

function DayCard({
  item,
  onOpen,
}: {
  item: BookingDayCard;
  onOpen: (item: BookingDayCard) => void;
}) {
  const nearestBooking = useMemo(() => {
    const sorted = sortByNearestTime(item.items);
    return sorted[0] || null;
  }, [item.items]);

  return (
    <button
      type="button"
      onClick={() => onOpen(item)}
      className={[
        'flex h-full min-h-57 w-full flex-col overflow-hidden rounded-3xl border bg-white text-left transition',
        'hover:-translate-y-px hover:shadow-[0_14px_38px_rgba(0,0,0,0.08)]',
        isToday(item.date)
          ? 'border-black/20 shadow-[0_12px_34px_rgba(0,0,0,0.07)]'
          : 'border-black/10 shadow-[0_8px_24px_rgba(0,0,0,0.04)]',
      ].join(' ')}
    >
      <div className="border-b border-black/8 px-4 py-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-sm font-semibold text-black">
              {item.day_label}, {item.date_label}
            </div>
            <div className="mt-1 text-xs font-medium text-black/45">{item.month_label}</div>
          </div>

          <div className="rounded-full bg-black px-2.5 py-1 text-[11px] font-semibold text-white">
            {item.total_booking} booking
          </div>
        </div>
      </div>

      <div className="flex flex-1 p-4">
        {item.total_booking === 0 ? (
          <div className="flex w-full flex-1 items-center justify-center rounded-2xl bg-black/3 px-3 py-5 text-center">
            <div>
              <div className="text-sm font-semibold text-black">Belum ada booking</div>
              <div className="mt-1 text-xs font-medium text-black/45">
                Jumlah booking 0 untuk tanggal ini
              </div>
            </div>
          </div>
        ) : (
          <div className="flex w-full flex-1 flex-col rounded-2xl border border-black/8 bg-black/2 px-3 py-3">
            <div className="flex items-center justify-between gap-3">
              <div className="text-[11px] font-semibold tracking-wide text-black/45 uppercase">
                Jadwal terdekat
              </div>

              <div className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-black/65">
                <Clock3 className="h-3.5 w-3.5" />
                {formatIsoTime(nearestBooking?.start_at)} - {formatIsoTime(nearestBooking?.end_at)}
              </div>
            </div>

            <div className="mt-3 line-clamp-1 text-sm leading-6 font-semibold text-black">
              {nearestBooking?.title || '-'}
            </div>

            <div className="mt-2 line-clamp-1 text-xs leading-5 font-medium text-black/55">
              {getAgendaPreview(nearestBooking?.agenda)}
            </div>

            <div className="mt-3 line-clamp-1 text-xs font-medium text-black/45">
              {nearestBooking?.room || '-'}
            </div>

            <div className="mt-auto pt-4 text-center text-xs font-semibold text-black/45">
              Jumlah booking {item.total_booking} untuk tanggal ini
            </div>
          </div>
        )}
      </div>
    </button>
  );
}

function EmptyBlock({ title, description }: { title: string; description: string }) {
  return (
    <Card className="overflow-hidden rounded-3xl border border-black/10 bg-white p-0 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
      <div className="flex min-h-70 items-center justify-center px-6 py-10 text-center">
        <div className="space-y-1">
          <div className="text-sm font-semibold text-black">{title}</div>
          <div className="text-xs font-medium text-black/45">{description}</div>
        </div>
      </div>
    </Card>
  );
}

export default function BookingSection() {
  const alert = useAlert();
  const isMobile = useIsMobile(768);
  const now = getJakartaNow();

  const { user: authUser } = useAuthContext();
  const { user: me } = useGetUserMe();

  const currentUserId = useMemo(() => {
    return String(me?.id || authUser?.id || authUser?.user_id || '').trim();
  }, [me, authUser]);

  const currentUserRole = useMemo(() => {
    return String(me?.auth?.role || authUser?.role || '')
      .trim()
      .toUpperCase();
  }, [me, authUser]);

  const currentUserDisplayName = useMemo(() => {
    const fullName = [me?.first_name, me?.last_name].filter(Boolean).join(' ').trim();

    return (
      fullName ||
      me?.nickname ||
      authUser?.name ||
      (authUser?.email ? authUser.email.split('@')[0] : '') ||
      ''
    );
  }, [me, authUser]);

  const isPrivilegedRole = useMemo(() => {
    return ['ADMIN', 'HR', 'OWNER'].includes(currentUserRole);
  }, [currentUserRole]);

  const [view, setView] = useState<ViewMode>('calendar');
  const [month, setMonth] = useState<number>(now.month);
  const [year, setYear] = useState<number>(now.year);
  const [search, setSearch] = useState('');
  const [rev, setRev] = useState(0);

  const [detailDialog, setDetailDialog] = useState<BookingItemDialogState>({
    open: false,
    day: null,
  });

  const [formDialog, setFormDialog] = useState<BookingFormDialogState>({
    open: false,
    mode: 'create',
    item: null,
    defaultDate: undefined,
  });

  const [errorMessage, setErrorMessage] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const queryParams = useMemo(
    () => ({
      month,
      year,
      search: search || undefined,
      _rev: rev as any,
    }),
    [month, year, search, rev]
  );

  const { bookingDays, bookingDaysLoading, bookingDaysError } =
    useGetMonthlyMeetingRoomBookings(queryParams);

  const { meetingRoomOptions, meetingRoomOptionsLoading } = useGetMeetingRoomOptions();

  const roomOptions = useMemo<MeetingRoomOption[]>(() => {
    if (!Array.isArray(meetingRoomOptions)) return [];
    return meetingRoomOptions.filter(isMeetingRoomOption);
  }, [meetingRoomOptions]);

  const defaultRoomId = useMemo<string>(() => {
    return roomOptions[0]?.id || '';
  }, [roomOptions]);

  const dayCards = useMemo<BookingDayCard[]>(
    () =>
      (bookingDays || []).map((item) => {
        const dayNumber = Number(item.date.slice(8, 10));

        return {
          ...item,
          day_label: formatDayLabel(item.day),
          date_label: String(dayNumber),
          month_label: formatMonthLabel(month),
        };
      }),
    [bookingDays, month]
  );

  const totalDays = useMemo(() => dayCards.length, [dayCards]);

  const totalBookings = useMemo(
    () => dayCards.reduce((sum, item) => sum + item.total_booking, 0),
    [dayCards]
  );

  const canManageBookingItem = useCallback(
    (item?: MeetingRoomBookingItem | null) => {
      if (!item) return false;
      if (!isBookingDateEditable(item)) return false;
      if (isPrivilegedRole) return true;

      const ownerId = getBookingOwnerId(item);
      if (ownerId && currentUserId) return ownerId === currentUserId;

      const ownerName = normalizeName(getBookingOwnerName(item));
      const myName = normalizeName(currentUserDisplayName);

      if (ownerName && myName) return ownerName === myName;

      return false;
    },
    [isPrivilegedRole, currentUserId, currentUserDisplayName]
  );

  const openCreate = useCallback((defaultDate?: string) => {
    setFormDialog({
      open: true,
      mode: 'create',
      item: null,
      defaultDate,
    });
  }, []);

  const openEdit = useCallback(
    (item: MeetingRoomBookingItem) => {
      if (!canManageBookingItem(item)) return;

      setDetailDialog({
        open: false,
        day: null,
      });

      setTimeout(() => {
        setFormDialog({
          open: true,
          mode: 'edit',
          item,
          defaultDate: toDateInputValue(item.start_at) || undefined,
        });
      }, 0);
    },
    [canManageBookingItem]
  );

  const openDetail = useCallback((day: BookingDayCard) => {
    setDetailDialog({
      open: true,
      day,
    });
  }, []);

  const handleDelete = useCallback(
    async (item: MeetingRoomBookingItem) => {
      if (!canManageBookingItem(item)) return;

      setDetailDialog({
        open: false,
        day: null,
      });

      setTimeout(() => {
        alert.confirm(`Yakin ingin menghapus booking "${item.title}"?`, async () => {
          try {
            setErrorMessage('');
            setDeletingId(item.id);

            await deleteMeetingRoomBooking(item.id);

            setRev((value) => value + 1);
            alert.success('Booking ruang meeting berhasil dihapus.');
          } catch (error: any) {
            const rawMessage = extractApiErrorMessage(error);
            const message = normalizeBackendMessage(rawMessage);

            setErrorMessage(message);
            alert.error(message);
          } finally {
            setDeletingId(null);
          }
        });
      }, 0);
    },
    [alert, canManageBookingItem]
  );

  const handlePrevMonth = useCallback(() => {
    if (month === 1) {
      setMonth(12);
      setYear((value) => value - 1);
      return;
    }

    setMonth((value) => value - 1);
  }, [month]);

  const handleNextMonth = useCallback(() => {
    if (month === 12) {
      setMonth(1);
      setYear((value) => value + 1);
      return;
    }

    setMonth((value) => value + 1);
  }, [month]);

  const onRefresh = useCallback(() => {
    setRev((value) => value + 1);
  }, []);

  const listItems = useMemo(
    () =>
      dayCards
        .filter((day) => day.total_booking > 0)
        .flatMap((day) =>
          day.items.map((item) => ({
            day,
            item,
          }))
        ),
    [dayCards]
  );

  return (
    <>
      <div className="space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-1">
            <h2 className="text-2xl font-semibold tracking-tight text-black">
              Booking Ruang Meeting
            </h2>
            <p className="text-sm font-medium text-black/50">
              Kelola jadwal booking ruang meeting per tanggal dengan tampilan yang lebih mudah
              dibaca.
            </p>
          </div>

          {!isMobile ? (
            <div className="inline-flex h-10 overflow-hidden rounded-2xl border border-black/10 bg-white shadow-sm">
              <button
                type="button"
                onClick={() => setView('calendar')}
                aria-pressed={view === 'calendar'}
                className={[
                  'inline-flex items-center gap-1.5 px-4 text-sm font-semibold transition',
                  'focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:outline-none',
                  view === 'calendar' ? 'bg-black text-white' : 'text-black/70 hover:bg-black/3',
                ].join(' ')}
              >
                <LayoutGrid className="h-4 w-4" />
                <span>Kalender</span>
              </button>

              <button
                type="button"
                onClick={() => setView('list')}
                aria-pressed={view === 'list'}
                className={[
                  'inline-flex items-center gap-1.5 border-l border-black/10 px-4 text-sm font-semibold transition',
                  'focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:outline-none',
                  view === 'list' ? 'bg-black text-white' : 'text-black/70 hover:bg-black/3',
                ].join(' ')}
              >
                <TableIcon className="h-4 w-4" />
                <span>Daftar</span>
              </button>
            </div>
          ) : null}
        </div>

        {isMobile ? (
          <div className="flex justify-center">
            <div className="inline-flex h-10 overflow-hidden rounded-2xl border border-black/10 bg-white shadow-sm">
              <button
                type="button"
                onClick={() => setView('calendar')}
                aria-pressed={view === 'calendar'}
                className={[
                  'inline-flex items-center gap-1.5 px-4 text-sm font-semibold transition',
                  'focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:outline-none',
                  view === 'calendar' ? 'bg-black text-white' : 'text-black/70 hover:bg-black/3',
                ].join(' ')}
              >
                <LayoutGrid className="h-4 w-4" />
                <span>Kalender</span>
              </button>

              <button
                type="button"
                onClick={() => setView('list')}
                aria-pressed={view === 'list'}
                className={[
                  'inline-flex items-center gap-1.5 border-l border-black/10 px-4 text-sm font-semibold transition',
                  'focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:outline-none',
                  view === 'list' ? 'bg-black text-white' : 'text-black/70 hover:bg-black/3',
                ].join(' ')}
              >
                <TableIcon className="h-4 w-4" />
                <span>Daftar</span>
              </button>
            </div>
          </div>
        ) : null}

        {errorMessage ? (
          <Alert variant="destructive">
            <AlertCircleIcon className="h-4 w-4" />
            <AlertTitle>Proses gagal</AlertTitle>
            <AlertDescription>{errorMessage}</AlertDescription>
          </Alert>
        ) : null}

        <div className="grid grid-cols-2 gap-3">
          <Card className="rounded-3xl border border-black/10 bg-white px-4 py-4 shadow-[0_10px_24px_rgba(0,0,0,0.04)]">
            <div className="text-center text-xs font-semibold tracking-wide text-black/45 uppercase">
              Total Hari
            </div>
            <div className="mt-2 text-center text-2xl font-semibold text-black">{totalDays}</div>
          </Card>

          <Card className="rounded-3xl border border-black/10 bg-white px-4 py-4 shadow-[0_10px_24px_rgba(0,0,0,0.04)]">
            <div className="text-center text-xs font-semibold tracking-wide text-black/45 uppercase">
              Total Booking
            </div>
            <div className="mt-2 text-center text-2xl font-semibold text-black">
              {totalBookings}
            </div>
          </Card>
        </div>

        <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div className="w-full sm:w-auto">
              <div className="flex w-full items-center justify-between rounded-2xl border border-black/10 bg-black/2 px-2 py-2 sm:inline-flex sm:w-auto sm:justify-start sm:gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  className="h-9 rounded-xl px-3"
                  onClick={handlePrevMonth}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>

                <div className="flex-1 px-2 text-center sm:min-w-40 sm:flex-none">
                  <div className="text-sm font-semibold text-black">
                    {formatMonthLabel(month)} {year}
                  </div>
                  <div className="text-xs font-medium text-black/45">Periode aktif</div>
                </div>

                <Button
                  type="button"
                  variant="ghost"
                  className="h-9 rounded-xl px-3"
                  onClick={handleNextMonth}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_48px] xl:grid-cols-[280px_48px]">
              <Input
                placeholder="Cari judul atau agenda booking..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-10 rounded-2xl border-black/10"
              />

              <Button
                variant="outline-black"
                className="h-10 rounded-2xl px-0"
                onClick={onRefresh}
                disabled={bookingDaysLoading}
              >
                <RefreshCw className={`h-4 w-4 ${bookingDaysLoading ? 'animate-spin' : ''}`} />
              </Button>
            </div>
          </div>
        </Card>

        {view === 'calendar' ? (
          bookingDaysLoading ? (
            <EmptyBlock
              title="Memuat data booking ruang meeting..."
              description="Mohon tunggu sebentar."
            />
          ) : bookingDaysError ? (
            <EmptyBlock
              title="Terjadi kesalahan saat memuat data"
              description="Silakan coba refresh halaman atau ubah filter."
            />
          ) : (
            <div className="grid auto-rows-fr grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-4">
              {dayCards.map((day) => (
                <DayCard key={day.date} item={day} onOpen={openDetail} />
              ))}
            </div>
          )
        ) : (
          <Card className="overflow-hidden rounded-3xl border border-black/10 bg-white p-0 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
            <div className="border-b border-black/10 px-4 py-4">
              <div className="text-sm font-semibold text-black">Daftar Booking</div>
              <div className="mt-1 text-xs font-medium text-black/45">
                Menampilkan semua booking pada periode yang dipilih.
              </div>
            </div>

            {bookingDaysLoading ? (
              <div className="flex min-h-75 items-center justify-center px-6 py-10 text-center">
                <div className="space-y-2">
                  <div className="text-sm font-semibold text-black">
                    Memuat data booking ruang meeting...
                  </div>
                  <div className="text-xs font-medium text-black/45">Mohon tunggu sebentar.</div>
                </div>
              </div>
            ) : bookingDaysError ? (
              <div className="flex min-h-70 items-center justify-center px-6 py-10 text-center">
                <div className="space-y-1">
                  <div className="text-sm font-semibold text-black">
                    Terjadi kesalahan saat memuat data
                  </div>
                  <div className="text-xs font-medium text-black/45">
                    Silakan coba refresh halaman atau ubah filter.
                  </div>
                </div>
              </div>
            ) : listItems.length === 0 ? (
              <div className="flex min-h-70 items-center justify-center px-6 py-10 text-center">
                <div className="space-y-1">
                  <div className="text-sm font-semibold text-black">Belum ada booking</div>
                  <div className="text-xs font-medium text-black/45">
                    Belum ada booking ruang meeting pada periode ini.
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3 p-4">
                {listItems.map(({ day, item }) => {
                  const canManage = canManageBookingItem(item);

                  return (
                    <div
                      key={item.id}
                      className="rounded-3xl border border-black/10 bg-white p-4 shadow-[0_10px_30px_rgba(0,0,0,0.04)]"
                    >
                      <div className="flex flex-col gap-3 xl:flex-row xl:items-start xl:justify-between">
                        <div className="space-y-2.5">
                          <div className="inline-flex items-center gap-2 text-xs font-semibold text-black/50">
                            <CalendarDays className="h-4 w-4" />
                            {day.day_label}, {day.date_label} {day.month_label}
                          </div>

                          <div className="text-base font-semibold text-black">{item.title}</div>

                          <div className="flex flex-wrap items-center gap-3 text-sm text-black/65">
                            <div className="inline-flex items-center gap-1.5">
                              <Clock3 className="h-4 w-4" />
                              {formatIsoTime(item.start_at)} - {formatIsoTime(item.end_at)}
                            </div>
                            <div>{item.room}</div>
                            <div>{item.user}</div>
                          </div>

                          <div className="line-clamp-1 rounded-2xl bg-black/3 px-3 py-3 text-sm leading-6 text-black/75">
                            {item.agenda || 'Tidak ada agenda'}
                          </div>
                        </div>

                        {canManage ? (
                          <div className="flex flex-wrap items-center gap-2">
                            <Button
                              type="button"
                              variant="outline-black"
                              className="h-9 rounded-2xl"
                              onClick={() => openEdit(item)}
                            >
                              Edit
                            </Button>

                            <Button
                              type="button"
                              variant="outline-black"
                              className="h-9 rounded-2xl border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
                              onClick={() => handleDelete(item)}
                              disabled={deletingId === item.id}
                            >
                              {deletingId === item.id ? 'Menghapus...' : 'Hapus'}
                            </Button>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        )}
      </div>

      <DetailDialog
        open={detailDialog.open}
        day={detailDialog.day}
        onClose={() =>
          setDetailDialog({
            open: false,
            day: null,
          })
        }
        onCreate={(date) => openCreate(date)}
        onEdit={openEdit}
        onDelete={handleDelete}
        deletingId={deletingId}
        canManageBookingItem={canManageBookingItem}
        canCreateBookingDate={canCreateBookingDate}
      />

      <BookingFormDialog
        open={formDialog.open}
        mode={formDialog.mode}
        item={formDialog.item}
        defaultDate={formDialog.defaultDate}
        rooms={roomOptions}
        roomsLoading={meetingRoomOptionsLoading}
        defaultRoomId={defaultRoomId}
        onClose={() =>
          setFormDialog({
            open: false,
            mode: 'create',
            item: null,
            defaultDate: undefined,
          })
        }
        onSuccess={() => {
          setRev((value) => value + 1);
          setDetailDialog({
            open: false,
            day: null,
          });
        }}
      />
    </>
  );
}
