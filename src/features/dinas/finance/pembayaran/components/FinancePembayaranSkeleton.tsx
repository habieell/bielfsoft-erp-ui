// ui-hris/src/features/dinas/finance/pembayaran/components/FinancePembayaranSkeleton.tsx
'use client';

import { Card } from '@/components/ui/card';

function SkeletonLine({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded-md bg-slate-200 ${className}`} />;
}

export default function FinancePembayaranSkeleton() {
  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <SkeletonLine className="h-7 w-64" />
          <SkeletonLine className="h-4 w-80" />
        </div>
        <div className="flex items-center gap-2">
          <SkeletonLine className="h-10 w-44 rounded-full" />
          <SkeletonLine className="h-10 w-24" />
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 md:flex-row md:items-end">
        <div className="flex-1 space-y-2">
          <SkeletonLine className="h-4 w-24" />
          <SkeletonLine className="h-10 w-full" />
        </div>
        <div className="w-full space-y-2 md:w-40">
          <SkeletonLine className="h-4 w-20" />
          <SkeletonLine className="h-10 w-full" />
        </div>
      </div>

      {/* Table skeleton */}
      <Card className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-0">
        <div className="border-b border-slate-200 bg-black px-5 py-3">
          <SkeletonLine className="h-4 w-64 bg-white/20" />
        </div>

        <div className="p-4">
          <div className="space-y-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="grid grid-cols-12 items-center gap-3 rounded-xl border border-slate-200 bg-white p-3"
              >
                <div className="col-span-3 flex items-center gap-3">
                  <SkeletonLine className="h-9 w-9 rounded-full" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <SkeletonLine className="h-4 w-40" />
                    <SkeletonLine className="h-3 w-56" />
                  </div>
                </div>

                <div className="col-span-1">
                  <SkeletonLine className="h-4 w-16" />
                </div>

                <div className="col-span-2">
                  <SkeletonLine className="h-4 w-28" />
                </div>

                <div className="col-span-2">
                  <SkeletonLine className="h-4 w-40" />
                </div>

                <div className="col-span-2">
                  <SkeletonLine className="h-4 w-44" />
                </div>

                <div className="col-span-1">
                  <SkeletonLine className="h-6 w-20 rounded-full" />
                </div>

                <div className="col-span-1 flex justify-end">
                  <SkeletonLine className="h-8 w-20 rounded-md" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </Card>

      {/* Pagination */}
      <div className="flex items-center justify-between pt-2">
        <SkeletonLine className="h-4 w-56" />
        <div className="flex gap-2">
          <SkeletonLine className="h-9 w-20" />
          <SkeletonLine className="h-9 w-20" />
        </div>
      </div>
    </div>
  );
}
