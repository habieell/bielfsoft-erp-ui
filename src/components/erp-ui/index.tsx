'use client';

import React from 'react';
import { cn } from '@/utils/utils';

export function ErpPageHeader({
  eyebrow = 'BIELSOFT ERP',
  title,
  description,
  actions,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'mb-5 flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:flex-row sm:items-center sm:justify-between sm:px-5',
        className
      )}
    >
      <div className="min-w-0">
        <div className="mb-1 inline-flex items-center gap-1.5 text-[10px] font-bold tracking-[0.14em] text-emerald-700 uppercase">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          {eyebrow}
        </div>
        <h2 className="truncate text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
          {title}
        </h2>
        {description && <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function ErpStatTile({
  label,
  value,
  hint,
  icon,
  tone = 'slate',
  className,
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
  icon?: React.ReactNode;
  tone?: 'slate' | 'emerald' | 'amber' | 'rose' | 'indigo';
  className?: string;
}) {
  const toneIcon = {
    slate: 'bg-slate-100 text-slate-700',
    emerald: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70',
    amber: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200/70',
    rose: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200/70',
    indigo: 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200/70',
  }[tone];

  return (
    <div
      className={cn(
        'rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-all hover:border-slate-300',
        className
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
          {label}
        </span>
        {icon && (
          <div className={cn('grid h-8 w-8 shrink-0 place-items-center rounded-xl', toneIcon)}>
            {icon}
          </div>
        )}
      </div>
      <div className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{value}</div>
      {hint && <div className="mt-1 text-xs text-slate-500">{hint}</div>}
    </div>
  );
}

export function ErpSectionCard({
  title,
  subtitle,
  actions,
  children,
  className,
  bodyClassName,
}: {
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section
      className={cn(
        'rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-16px_rgba(15,23,42,0.12)]',
        className
      )}
    >
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3.5 sm:px-5">
          <div className="min-w-0">
            {title && (
              <h3 className="text-sm font-semibold tracking-tight text-slate-900">{title}</h3>
            )}
            {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className={cn('p-4 sm:p-5', bodyClassName)}>{children}</div>
    </section>
  );
}

export function ErpDetailPair({
  label,
  value,
  className,
}: {
  label: string;
  value: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn('rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5', className)}
    >
      <div className="text-[11px] font-medium text-slate-500">{label}</div>
      <div className="mt-0.5 text-sm font-semibold text-slate-900">{value || '—'}</div>
    </div>
  );
}
