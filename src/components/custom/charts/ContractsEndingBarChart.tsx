'use client';

import { useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, LabelList, XAxis, YAxis } from 'recharts';
import { Card, CardContent } from '@/components/ui/card';
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';

type Datum = { label: string; count: number };

type Props = {
  title?: string;
  className?: string;
  heightClassName?: string;

  /** Opsi A – langsung data siap pakai  */
  data?: Datum[];

  /** Opsi B – daftar tanggal kontrak berakhir (string YYYY-MM-DD atau Date) */
  events?: Array<string | Date>;

  /** Rentang custom (prioritas lebih tinggi dari weeks/anchorDate) */
  startDate?: string | Date;
  endDate?: string | Date;

  /** Preset x minggu ke belakang dari anchorDate (dipakai jika start/end tidak diset) */
  weeks?: number;
  anchorDate?: string | Date;

  /** Minggu dimulai Senin? (default: true) */
  weekStartsOnMonday?: boolean;
};

const chartConfig = {
  count: { label: 'Kontrak berakhir', color: 'hsl(var(--chart-1))' },
} satisfies ChartConfig;

const fmtMonth = new Intl.DateTimeFormat('en', { month: 'short' });

function toDate(d?: string | Date) {
  if (!d) return new Date();
  return d instanceof Date ? d : new Date(d);
}
function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}
function endOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
}
function startOfWeek(d: Date, mon = true) {
  const x = startOfDay(d);
  const dow = x.getDay(); // 0..6 Sun..Sat
  const offset = mon ? (dow === 0 ? -6 : 1 - dow) : -dow;
  x.setDate(x.getDate() + offset);
  return x;
}
function endOfWeek(d: Date, mon = true) {
  const s = startOfWeek(d, mon);
  const e = endOfDay(new Date(s));
  e.setDate(s.getDate() + 6);
  return e;
}
function fmtRange(s: Date, e: Date) {
  const sameMonth = s.getMonth() === e.getMonth();
  const a = `${s.getDate()} ${fmtMonth.format(s)}`;
  const b = `${e.getDate()} ${fmtMonth.format(e)}`;
  return sameMonth ? `${s.getDate()}–${e.getDate()} ${fmtMonth.format(e)}` : `${a}–${b}`;
}

/** Utility publik kalau mau dipakai di tempat lain */
export function buildWeeklyBins(
  events: Array<string | Date>,
  start: string | Date,
  end: string | Date,
  weekStartsOnMonday = true
): Datum[] {
  const s0 = startOfWeek(toDate(start), weekStartsOnMonday);
  const e0 = endOfWeek(toDate(end), weekStartsOnMonday);

  // total minggu di rentang (inklusif)
  const days = Math.max(
    0,
    (endOfDay(e0).getTime() - startOfDay(s0).getTime()) / (24 * 3600 * 1000)
  );
  const weeks = Math.floor(days / 7) + 1;

  const bins: Datum[] = [];
  for (let i = 0; i < weeks; i++) {
    const ws = new Date(s0);
    ws.setDate(s0.getDate() + i * 7);
    const we = endOfWeek(ws, weekStartsOnMonday);

    const count = events.reduce((acc, ev) => {
      const d = toDate(ev);
      return d >= ws && d <= we ? acc + 1 : acc;
    }, 0);

    bins.push({ label: fmtRange(ws, we), count });
  }
  return bins;
}

export default function ContractsEndingBarChart({
  title = 'Kontrak berakhir',
  className,
  heightClassName = 'h-56',
  data,
  events = [],
  startDate,
  endDate,
  weeks = 6,
  anchorDate,
  weekStartsOnMonday = true,
}: Props) {
  const computed: Datum[] = useMemo(() => {
    // 1) kalau ada data siap pakai: gunakan
    if (data && data.length) return data;

    // 2) kalau ada startDate & endDate: pakai rentang custom
    if (startDate && endDate) {
      return buildWeeklyBins(events, startDate, endDate, weekStartsOnMonday);
    }

    // 3) fallback preset weeks kebelakang dari anchorDate
    const end = toDate(anchorDate);
    const endW = endOfWeek(end, weekStartsOnMonday);
    const startW = startOfWeek(new Date(endW), weekStartsOnMonday);
    startW.setDate(startW.getDate() - (weeks - 1) * 7);
    return buildWeeklyBins(events, startW, endW, weekStartsOnMonday);
  }, [data, events, startDate, endDate, weeks, anchorDate, weekStartsOnMonday]);

  return (
    <Card className={`relative space-y-3 p-5 shadow-sm ${className ?? ''}`}>
      <span className="text-base/5 font-semibold text-black">{title}</span>

      <CardContent className="pt-2">
        <ChartContainer config={chartConfig} className={`w-full ${heightClassName}`}>
          <BarChart data={computed} barGap={8}>
            <CartesianGrid vertical={false} strokeDasharray="3 3" opacity={0.3} />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
              tickMargin={10}
              className="font-semibold text-gray-700"
            />
            <YAxis hide />
            <ChartTooltip
              cursor={{ fill: 'transparent' }}
              content={
                <ChartTooltipContent
                  hideIndicator
                  className="min-w-[32px] border-none bg-black px-1.5 py-1 text-xs/[10px] text-white"
                  formatter={(v: unknown) => `${Number(v)} kontrak`}
                />
              }
            />
            <defs>
              <linearGradient id="barFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#FDE68A" stopOpacity={0.95} />
                <stop offset="95%" stopColor="#FEF3C7" stopOpacity={0.9} />
              </linearGradient>
            </defs>
            <Bar dataKey="count" fill="url(#barFill)" radius={8}>
              <LabelList dataKey="count" position="top" offset={-14} className="font-semibold" />
            </Bar>
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
