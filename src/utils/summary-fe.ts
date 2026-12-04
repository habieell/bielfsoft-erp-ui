// src/features/attendance/utils/summary-fe.ts
import { format } from 'date-fns';
import { startOfMonth, endOfMonth } from 'date-fns';
import { getAttendances } from '@/api/attendance';

export type MonthSummary = {
  hadir: number;
  terlambat: number;
  izin: number;
  sakit: number;
};

// Ambil tanggal "YYYY-MM-DD" dari sebuah record attendance.
// Prioritas: field `date`, fallback parse dari `checkIn/Out.taken_at`
function getRecordDateISO(r: any): string | null {
  if (r?.date) return r.date;
  const src = (r?.checkIn?.taken_at ?? r?.checkOut?.taken_at ?? '').replace(' ', 'T');
  if (!src) return null;
  const d = new Date(src);
  if (isNaN(+d)) return null;
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Hitung ringkasan bulanan di FE (tanpa endpoint /summary).
 * - userId WAJIB dikirim agar data tidak kecampur user lain.
 * - monthDate: tanggal apa pun di bulan target.
 *
 * Catatan:
 * - Kalau BE support filter tanggal, kita pakai date_from/date_to.
 * - Kalau tidak, fallback: ambil banyak data lalu filter di FE.
 */
export async function getMonthlySummaryFE(userId: string, monthDate: Date): Promise<MonthSummary> {
  const start = format(startOfMonth(monthDate), 'yyyy-MM-dd');
  const end = format(endOfMonth(monthDate), 'yyyy-MM-dd');

  let list: any[] = [];

  try {
    // DISARANKAN: BE support filter user_id + date range
    list = await getAttendances({
      user_id: userId,
      date_from: start,
      date_to: end,
      per_page: 500,
      page: 1,
    });
  } catch {
    // FALLBACK: ambil banyak lalu saring sendiri di FE
    const raw = await getAttendances({ user_id: userId, per_page: 1000, page: 1 });
    const ym = format(monthDate, 'yyyy-MM');
    list = raw.filter((r: any) => (getRecordDateISO(r) ?? '').startsWith(ym));
  }

  const acc: MonthSummary = { hadir: 0, terlambat: 0, izin: 0, sakit: 0 };

  for (const r of list) {
    // Hadir: minimal ada checkIn (silakan sesuaikan kebijakan)
    if (r?.checkIn) acc.hadir += 1;

    // Terlambat
    if (r?.status === 'LATE') acc.terlambat += 1;

    // Opsional: mapping izin & sakit (sesuaikan dengan skema BE kamu)
    if (r?.status === 'LEAVE' || r?.type === 'LEAVE' || r?.category === 'LEAVE') acc.izin += 1;
    if (r?.status === 'SICK' || r?.type === 'SICK' || r?.category === 'SICK') acc.sakit += 1;
  }

  return acc;
}
