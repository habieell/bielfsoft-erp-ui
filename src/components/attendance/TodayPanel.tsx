'use client';

import { format } from 'date-fns';
import { id as localeID } from 'date-fns/locale';
import { CheckCircle2, Clock, LogIn, LogOut } from 'lucide-react';
import * as React from 'react';

import { useGetAttendanceMeToday } from '@/api/attendance';

export type TodayData = {
  date: string;
  in?: { at: string; photo?: string; lat?: number; lng?: number };
  out?: { at: string; photo?: string; lat?: number; lng?: number };
};

type Props = {
  onAbsenMasuk(): void;
  onAbsenPulang(): void;
};

function ActionTile(props: {
  icon: React.ElementType;
  title: string;
  sub: string;
  badge: string;
  tone: 'emerald' | 'slate' | 'done';
  disabled?: boolean;
  onClick?: () => void;
}) {
  const { icon: Icon, title, sub, badge, tone, disabled, onClick } = props;

  const toneStyle =
    tone === 'emerald'
      ? 'bg-gradient-to-br from-emerald-600 to-teal-700 border-emerald-500/40 text-white shadow-[0_12px_28px_-14px_rgba(5,150,105,0.75)] hover:from-emerald-500 hover:to-teal-600'
      : tone === 'done'
        ? 'bg-emerald-50/70 border-emerald-200 text-slate-900'
        : 'bg-white border-slate-200 text-slate-900 hover:border-slate-300 hover:bg-slate-50/80';

  const iconBg =
    tone === 'emerald'
      ? 'bg-white/15 text-white ring-1 ring-white/20'
      : tone === 'done'
        ? 'bg-emerald-100 text-emerald-700'
        : 'bg-slate-100 text-slate-700';

  const badgeStyle =
    tone === 'emerald'
      ? 'bg-white/15 text-emerald-50 border-white/20'
      : tone === 'done'
        ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
        : 'bg-slate-100 text-slate-600 border-slate-200';

  return (
    <button
      type="button"
      onClick={disabled ? undefined : onClick}
      aria-disabled={disabled}
      className={`group relative w-full rounded-2xl border p-4 text-left transition-all duration-200 active:scale-[0.99] ${toneStyle} ${
        disabled ? 'cursor-not-allowed opacity-65' : 'cursor-pointer'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3.5">
          <div className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${iconBg}`}>
            <Icon className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div
              className={`text-[15px] leading-5 font-semibold tracking-tight ${
                tone === 'emerald' ? 'text-white' : 'text-slate-900'
              }`}
            >
              {title}
            </div>
            <div
              className={`mt-1 text-xs ${
                tone === 'emerald' ? 'text-emerald-50/85' : 'text-slate-500'
              }`}
            >
              {sub}
            </div>
          </div>
        </div>
        <span
          className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase ${badgeStyle}`}
        >
          {badge}
        </span>
      </div>
    </button>
  );
}

export default function TodayPanel({ onAbsenMasuk, onAbsenPulang }: Props) {
  const { today, sudahMasuk, sudahPulang, disableMasuk, disablePulang, attendanceLoading } =
    useGetAttendanceMeToday();

  const jamMasuk = today?.check_in?.taken_at
    ? format(new Date(today.check_in.taken_at), 'HH:mm:ss', { locale: localeID })
    : '';

  const jamPulang = today?.check_out?.taken_at
    ? format(new Date(today.check_out.taken_at), 'HH:mm:ss', { locale: localeID })
    : '';

  const now = new Date();
  const isAfterNoon = now.getHours() >= 12;

  const disablePulangFinal =
    attendanceLoading || disablePulang || !sudahMasuk || sudahPulang || !isAfterNoon;

  let subPulang = 'Belum absen pulang';
  if (attendanceLoading) {
    subPulang = 'Memuat status...';
  } else if (!sudahMasuk) {
    subPulang = 'Selesaikan absen masuk terlebih dahulu';
  } else if (!isAfterNoon) {
    subPulang = 'Tersedia setelah pukul 12:00 WIB';
  } else if (sudahPulang) {
    subPulang = `Tercatat pukul ${jamPulang}`;
  }

  return (
    <section className="rounded-2xl border border-slate-200/90 bg-slate-50/70 p-4 sm:p-5">
      <div className="mb-3.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-emerald-600" />
          <h3 className="text-sm font-semibold tracking-tight text-slate-900">
            Presensi Cepat Hari Ini
          </h3>
        </div>
        <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-600 ring-1 ring-slate-200/80">
          {format(now, 'EEEE, dd MMM yyyy', { locale: localeID })}
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <ActionTile
          icon={sudahMasuk ? CheckCircle2 : LogIn}
          title="Absen Masuk"
          sub={
            attendanceLoading
              ? 'Memuat status...'
              : sudahMasuk
                ? `Tercatat pukul ${jamMasuk}`
                : 'Ketuk untuk check-in dengan selfie & lokasi'
          }
          badge={sudahMasuk ? 'Selesai' : 'Aktif'}
          tone={sudahMasuk ? 'done' : 'emerald'}
          disabled={attendanceLoading || disableMasuk}
          onClick={onAbsenMasuk}
        />

        <ActionTile
          icon={sudahPulang ? CheckCircle2 : LogOut}
          title="Absen Pulang"
          sub={subPulang}
          badge={sudahPulang ? 'Selesai' : !disablePulangFinal ? 'Aktif' : 'Terkunci'}
          tone={sudahPulang ? 'done' : !disablePulangFinal ? 'emerald' : 'slate'}
          disabled={disablePulangFinal}
          onClick={onAbsenPulang}
        />
      </div>
    </section>
  );
}
