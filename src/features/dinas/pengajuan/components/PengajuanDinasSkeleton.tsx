// ui-hris/src/features/dinas/pengajuan/components/PengajuanDinasSkeleton.tsx
'use client';

import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

// Biar gampang di-reuse kalau perlu skeleton kecil
function Line({ className = '' }: { className?: string }) {
  return (
    <div
      className={`h-3 rounded-full bg-slate-200/80 dark:bg-slate-700/60 ${className} animate-pulse`}
    />
  );
}

export default function PengajuanDinasSkeleton() {
  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <div className="h-6 w-40 animate-pulse rounded-md bg-slate-200/80" />
          <div className="h-3 w-64 animate-pulse rounded-md bg-slate-200/70" />
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            disabled
            className="h-9 w-32 animate-pulse cursor-default bg-slate-200 text-transparent shadow-none"
          >
            &nbsp;
          </Button>
          <div className="flex overflow-hidden rounded-lg border border-slate-200">
            <button
              type="button"
              className="h-9 w-20 animate-pulse cursor-default bg-slate-100 text-transparent"
            >
              &nbsp;
            </button>
            <button
              type="button"
              className="h-9 w-20 animate-pulse cursor-default border-l border-slate-200 bg-slate-50 text-transparent"
            >
              &nbsp;
            </button>
          </div>
        </div>
      </div>

      {/* Filter bar */}
      <Card className="border-dashed border-slate-200 bg-slate-50/60 p-4">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1.5fr)_1fr_1fr]">
          <div className="space-y-2">
            <Line className="w-28" />
            <div className="h-9 w-full animate-pulse rounded-md bg-white/80" />
          </div>
          <div className="space-y-2">
            <Line className="w-24" />
            <div className="h-9 w-full animate-pulse rounded-md bg-white/80" />
          </div>
          <div className="space-y-2">
            <Line className="w-24" />
            <div className="h-9 w-full animate-pulse rounded-md bg-white/80" />
          </div>
        </div>
      </Card>

      {/* Cards / table skeleton */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, idx) => (
          <Card
            key={idx}
            className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 animate-pulse rounded-full bg-slate-200/90" />
              <div className="flex-1 space-y-2">
                <Line className="w-32" />
                <Line className="w-20" />
              </div>
              <div className="h-7 w-16 animate-pulse rounded-full bg-slate-100" />
            </div>

            <div className="space-y-2">
              <Line className="w-40" />
              <Line className="w-32" />
              <Line className="w-24" />
            </div>

            <div className="mt-1 flex items-center justify-between">
              <Line className="w-24" />
              <div className="h-8 w-20 animate-pulse rounded-full bg-slate-200/90" />
            </div>
          </Card>
        ))}
      </div>

      {/* Pagination skeleton */}
      <div className="flex items-center justify-between pt-2 text-xs text-slate-500">
        <Line className="w-40" />
        <div className="flex gap-2">
          <div className="h-8 w-16 animate-pulse rounded-md bg-slate-200/80" />
          <div className="h-8 w-16 animate-pulse rounded-md bg-slate-200/80" />
        </div>
      </div>
    </div>
  );
}
