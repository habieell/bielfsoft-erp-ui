// ui-hris\src\components\attendance\MonthlySummary.tsx

'use client';

import * as React from 'react';
import Link from 'next/link';
import { format } from 'date-fns';
import { id as localeID } from 'date-fns/locale';

import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { paths } from '@/routes/paths';

import { ChevronDown, LogIn, User, BriefcaseBusiness, Plane, FileText } from 'lucide-react';

/* ────────────────────────── Types ────────────────────────── */
type StatKey = 'hadir' | 'izin' | 'dinas' | 'cuti';

type Props = {
  monthDate: Date;
  onChangeMonth: (d: Date) => void;

  hadir: number;
  izin: number;

  dinas?: number;
  cuti?: number;

  showQuickAccess?: boolean;
  detailHref?: string;

  /** Optional: override link target untuk tiap card */
  statHrefs?: Partial<Record<StatKey, string>>;
};

/* ──────────────────────── Component ──────────────────────── */
export default function MonthlySummary({
  monthDate,
  onChangeMonth,
  hadir,
  izin,
  dinas,
  cuti,
  showQuickAccess = true,
  detailHref = paths.absensi.root,

  statHrefs,
}: Props) {
  const [open, setOpen] = React.useState(false);

  const monthLabel = React.useMemo(
    () => format(monthDate, 'LLLL yyyy', { locale: localeID }),
    [monthDate]
  );

  const dinasValue = typeof dinas === 'number' ? `${dinas} Hari` : '—';
  const cutiValue = typeof cuti === 'number' ? `${cuti} Hari` : '—';

  // Default routes (kalau project kamu beda, override via statHrefs dari parent)
  const hrefs: Record<StatKey, string> = {
    hadir: '/absensi',
    izin: '/absensi/izin',
    dinas: '/dinas/pengajuan',
    cuti: '/absensi/cuti',
    ...statHrefs,
  };

  return (
    <div className="space-y-3">
      <h3 className="text-[20px] leading-tight font-semibold text-black">Absensi Bulan</h3>

      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="outline-general"
                className="h-9 max-w-[220px] shrink-0 justify-between rounded-xl px-3"
                title="Pilih bulan"
              >
                <span className="truncate font-medium capitalize">{monthLabel}</span>
                <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-70" />
              </Button>
            </PopoverTrigger>

            <PopoverContent align="start" sideOffset={8} className="w-auto p-0">
              <Calendar
                mode="single"
                numberOfMonths={1}
                selected={monthDate}
                locale={localeID}
                initialFocus
                onSelect={(d) => {
                  if (!d) return;
                  const nd = new Date(d.getFullYear(), d.getMonth(), 1);
                  onChangeMonth(nd);
                  setOpen(false);
                }}
              />
            </PopoverContent>
          </Popover>
        </div>

        {showQuickAccess && (
          <Link href={detailHref} className="shrink-0">
            <Button variant="outline-general" size="small" className="h-9 rounded-xl px-3">
              <FileText className="mr-2 h-4 w-4" />
              <span className="xs:inline hidden">Lihat detail</span>
              <span className="xs:hidden">Detail</span>
            </Button>
          </Link>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat
          href={hrefs.hadir}
          tone="success"
          icon={<LogIn className="h-5 w-5" />}
          title="Hadir"
          value={`${hadir} Hari`}
        />
        <Stat
          href={hrefs.izin}
          tone="info"
          icon={<User className="h-5 w-5" />}
          title="Izin"
          value={`${izin} Hari`}
        />
        <Stat
          href={hrefs.dinas}
          tone="purple"
          icon={<Plane className="h-5 w-5" />}
          title="Dinas"
          value={dinasValue}
        />
        <Stat
          href={hrefs.cuti}
          tone="warning"
          icon={<BriefcaseBusiness className="h-5 w-5" />}
          title="Cuti"
          value={cutiValue}
        />
      </div>
    </div>
  );
}

/* ────────────────────── Small subcomponent ────────────────────── */
type Tone = 'neutral' | 'success' | 'info' | 'warning' | 'danger' | 'purple';

function Stat({
  icon,
  title,
  value,
  meta,
  tone = 'neutral',
  href,
}: {
  icon: React.ReactNode;
  title: string;
  value: string | number;
  meta?: string;
  tone?: Tone;
  href?: string;
}) {
  const toneStyles: Record<Tone, { box: string; icon: string; ring: string; border: string }> = {
    neutral: {
      box: 'bg-[var(--color-gray-400)]',
      icon: 'text-[var(--color-gray-700)]',
      ring: 'ring-black/5',
      border: 'border-gray-300',
    },
    success: {
      box: 'bg-[var(--color-success-light)]',
      icon: 'text-[var(--color-success)]',
      ring: 'ring-black/5',
      border: 'border-gray-300',
    },
    info: {
      box: 'bg-[var(--color-light-blue)]',
      icon: 'text-black',
      ring: 'ring-black/5',
      border: 'border-gray-300',
    },
    warning: {
      box: 'bg-[var(--color-light-orange)]',
      icon: 'text-black',
      ring: 'ring-black/5',
      border: 'border-gray-300',
    },
    danger: {
      box: 'bg-[var(--color-danger-light)]',
      icon: 'text-[var(--color-danger)]',
      ring: 'ring-black/5',
      border: 'border-gray-300',
    },
    purple: {
      box: 'bg-[var(--color-light-purple)]',
      icon: 'text-black',
      ring: 'ring-black/5',
      border: 'border-gray-300',
    },
  };

  const t = toneStyles[tone] ?? toneStyles.neutral;

  const card = (
    <Card
      className={[
        'rounded-2xl border bg-white p-4 shadow-sm',
        t.border,
        href ? 'cursor-pointer transition hover:-translate-y-[1px] hover:shadow-md' : '',
      ].join(' ')}
    >
      <div className="flex items-start gap-3">
        <div
          className={[
            'rounded-xl p-2 ring-1',
            'shadow-[0_1px_0_rgba(0,0,0,0.02)]',
            t.box,
            t.icon,
            t.ring,
          ].join(' ')}
        >
          {icon}
        </div>

        <div className="min-w-0">
          <div className="text-[15px] font-semibold text-black">{title}</div>
          <div className="mt-1 text-sm text-gray-700">{value}</div>
          {meta && <div className="mt-1 text-[11px] font-medium text-black/55">{meta}</div>}
        </div>
      </div>
    </Card>
  );

  if (!href) return card;

  return (
    <Link
      href={href}
      className="block rounded-2xl focus-visible:ring-2 focus-visible:ring-black/10 focus-visible:outline-none"
      aria-label={`Buka halaman ${title}`}
      title={`Buka halaman ${title}`}
    >
      {card}
    </Link>
  );
}
