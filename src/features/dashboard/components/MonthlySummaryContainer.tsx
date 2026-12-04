'use client';

import * as React from 'react';
import { startOfMonth } from 'date-fns';

import MonthlySummary from '@/components/attendance/MonthlySummary';
import { useAttendanceSummaryMe } from '@/features/dashboard/hooks/useAttendanceSummaryMe';

type Props = {
  showQuickAccess?: boolean;
  detailHref?: string;
};

function pad2(n: number) {
  return String(n).padStart(2, '0');
}
function toYMD(d: Date) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}
function monthRange(d: Date) {
  const start = new Date(d.getFullYear(), d.getMonth(), 1);
  const end = new Date(d.getFullYear(), d.getMonth() + 1, 0);
  return { start, end };
}

function toNum(v: any): number | null {
  const n = typeof v === 'string' ? Number(v) : v;
  return typeof n === 'number' && Number.isFinite(n) ? n : null;
}

// khusus untuk value yang 0 itu "valid" (contoh: total_present bisa 0)
function pickAny(...vals: any[]): number {
  for (const v of vals) {
    const n = toNum(v);
    if (n !== null) return n;
  }
  return 0;
}

// khusus untuk value yang 0 jangan nge-block fallback (permit sering begitu: minutes=0 tapi requests=1)
function pickPositive(...vals: any[]): number {
  for (const v of vals) {
    const n = toNum(v);
    if (n !== null && n > 0) return n;
  }
  return 0;
}

export default function MonthlySummaryContainer({
  showQuickAccess = true,
  detailHref = '/absensi',
}: Props) {
  const [monthDate, setMonthDate] = React.useState(() => startOfMonth(new Date()));
  const { start, end } = React.useMemo(() => monthRange(monthDate), [monthDate]);

  const start_date = React.useMemo(() => toYMD(start), [start]);
  const end_date = React.useMemo(() => toYMD(end), [end]);

  const { summary } = useAttendanceSummaryMe({ start_date, end_date });
  const data = summary as any;

  // normalize "absence" object
  const absence =
    data?.summary?.absence?.current_month ??
    data?.summary?.absence ??
    data?.absence?.current_month ??
    data?.absence ??
    null;

  // ===== HADIR: total_present + total_late (telat tetap hadir) =====
  const att = data?.attendance?.detail ?? absence?.detail?.attendance ?? {};
  const totalPresent = pickAny(att?.total_present);
  const totalLate = pickAny(att?.total_late);
  const hadir = totalPresent + totalLate;

  // ===== IZIN: fokus ke permit count yang reliable =====
  // Rizal case: data.permit.total=1, approved=1, absence.detail.permit.requests=1 (minutes bisa 0)
  const permitCount = pickPositive(
    data?.permit?.total,
    data?.permit?.detail?.approved,
    absence?.detail?.permit?.requests,
    (data?.summary?.absence?.current_month as any)?.detail?.permit?.requests
  );

  const sickDays = pickPositive(absence?.detail?.sick?.days, absence?.detail?.sick?.requests);

  // definisi UI dashboard lu: "Izin" = permit + sick
  const izin = permitCount + sickDays;

  // ===== CUTI =====
  const cuti = pickPositive(
    absence?.detail?.leave?.days,
    absence?.detail?.leave?.requests,
    data?.leave?.detail?.approved_days,
    data?.leave?.total
  );

  // ===== DINAS =====
  const dinas = pickPositive(
    absence?.detail?.business_trip?.days,
    absence?.detail?.business_trip?.requests,
    data?.business_trip?.total
  );

  return (
    <MonthlySummary
      monthDate={monthDate}
      onChangeMonth={(d) => setMonthDate(startOfMonth(d))}
      hadir={hadir}
      izin={izin}
      dinas={dinas}
      cuti={cuti}
      showQuickAccess={showQuickAccess}
      detailHref={detailHref}
    />
  );
}
