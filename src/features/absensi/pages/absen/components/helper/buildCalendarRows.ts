import { format, parseISO } from 'date-fns';
import type { Attendance, AttendanceDayStatus } from '@/types/attendance';
import type { CalendarDay } from '@/types/calendar';
import { formatToTimeStringLong } from '@/utils/datetime';

function computeDurationMinutes(a: Attendance): number {
  if (!a.checkIn?.taken_at || !a.checkOut?.taken_at) return 0;

  const inD = new Date(a.checkIn.taken_at);
  const outD = new Date(a.checkOut.taken_at);

  return Math.max(0, Math.round((outD.getTime() - inD.getTime()) / 60000));
}

/**
 * Normalize backend status → frontend AttendanceDayStatus
 */

const statusTone: Record<string, { label: string; bgColor: string; textColor: string }> = {
  PRESENT: { label: 'Hadir', bgColor: '#d1fae5', textColor: '#065f46' },
  ON_TIME: { label: 'Tepat Waktu', bgColor: '#d1fae5', textColor: '#065f46' },
  LATE: { label: 'Terlambat', bgColor: '#fef3c7', textColor: '#78350f' },
  EARLY_LEAVE: { label: 'Pulang Cepat', bgColor: '#fde68a', textColor: '#92400e' },
  ABSENT: { label: 'Tidak Hadir', bgColor: '#fee2e2', textColor: '#b91c1c' },
  LEAVE: { label: 'Cuti', bgColor: '#ede9fe', textColor: '#5b21b6' },
  PERMIT: { label: 'Izin', bgColor: '#fef3c7', textColor: '#78350f' },
  HOLIDAY: { label: 'Libur', bgColor: '#e5e7eb', textColor: '#374151' },
  WEEKEND: { label: 'Weekend', bgColor: '#f3f4f6', textColor: '#374151' },
  BUSINESS_TRIP: { label: 'Dinas', bgColor: '#dbeafe', textColor: '#1e3a8a' },
  UNKNOWN: { label: '-', bgColor: '#e5e7eb', textColor: '#374151' },
};
export const normalizeDayStatus = (v: string | null | undefined): AttendanceDayStatus => {
  switch (v) {
    case 'ON_PERMIT':
    case 'PERMIT':
      return 'PERMIT';

    case 'ON_LEAVE':
    case 'LEAVE':
      return 'LEAVE';

    case 'ON_HOLIDAY':
    case 'HOLIDAY':
      return 'HOLIDAY';

    case 'ON_PRESENT':
    case 'PRESENT':
      return 'PRESENT';

    case 'ABSENT':
      return 'ABSENT';

    default:
      return 'UNKNOWN';
  }
};

export function buildAttendanceCalendarRows(attendance: Attendance[], calendarDays: CalendarDay[]) {
  const attendanceMap = new Map(attendance.map((a) => [a.date.slice(0, 10), a]));

  return calendarDays.map((c, idx) => {
    const key = c.date.slice(0, 10);
    const record = attendanceMap.get(key);

    let statusKey: AttendanceDayStatus;

    // ❌ tidak ada record → fallback kalender
    if (!record) {
      statusKey = c.is_weekend ? 'HOLIDAY' : 'ABSENT';
    } else {
      // ✅ pakai normalize (single source of truth)
      statusKey = normalizeDayStatus(record.day_status ?? 'UNKNOWN');
    }

    const scanIn = record?.checkIn?.taken_at
      ? formatToTimeStringLong(record.checkIn.taken_at)
      : '-';

    const scanOut = record?.checkOut?.taken_at
      ? formatToTimeStringLong(record.checkOut.taken_at)
      : '-';

    const duration = record ? computeDurationMinutes(record) : 0;

    const tone = statusTone[statusKey ?? ''] ?? statusTone.UNKNOWN;

    return {
      no: idx + 1,
      date: c.date,
      label: `${c.day_name}, ${format(parseISO(c.date), 'dd MMMM yyyy')}`,
      scanIn,
      scanOut,
      duration,
      statusKey,
      record,
      tone,
      isWeekend: c.is_weekend,
    };
  });
}
