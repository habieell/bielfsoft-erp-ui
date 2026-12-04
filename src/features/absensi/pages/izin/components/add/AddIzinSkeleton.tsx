// ui-hris/src/features/absensi/pages/izin/components/add/AddIzinSkeleton.tsx
'use client';

import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export default function AddIzinSkeleton() {
  return (
    <div className="space-y-4 pb-24">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-3 w-72" />
        </div>
        <div className="grid w-full grid-cols-2 gap-2 sm:w-auto sm:auto-cols-max sm:grid-flow-col sm:grid-cols-[auto_auto]">
          <Skeleton className="h-9 w-28 rounded-md" />
          <Skeleton className="h-9 w-28 rounded-md" />
        </div>
      </div>

      <Card className="p-4 md:p-5">
        <div className="grid gap-4">
          <div>
            <Skeleton className="mb-2 h-4 w-24" />
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Skeleton className="mb-2 h-3 w-16" />
                <Skeleton className="h-9 w-full rounded-md" />
              </div>
              <div>
                <Skeleton className="mb-2 h-3 w-16" />
                <Skeleton className="h-9 w-full rounded-md" />
              </div>
              <div>
                <Skeleton className="mb-2 h-3 w-16" />
                <Skeleton className="h-9 w-full rounded-md" />
              </div>
              <div>
                <Skeleton className="mb-2 h-3 w-28" />
                <Skeleton className="h-9 w-full rounded-md" />
              </div>
            </div>
          </div>

          <div>
            <Skeleton className="mb-2 h-4 w-24" />
            <div className="grid gap-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-3 rounded-xl border p-3">
                  <Skeleton className="h-4 w-4 rounded-full" />
                  <Skeleton className="h-4 w-40" />
                </div>
              ))}

              {/* Conditional time input placeholder */}
              <div className="pl-8">
                <Skeleton className="h-9 w-40 rounded-md" />
              </div>
            </div>
          </div>

          {/* Tanggal & Keterangan */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Skeleton className="mb-2 h-3 w-24" />
              <Skeleton className="h-9 w-full rounded-md" />
            </div>
            <div className="sm:col-span-2">
              <Skeleton className="mb-2 h-3 w-36" />
              <Skeleton className="h-24 w-full rounded-md" />
            </div>
          </div>

          {/* Lampiran */}
          <div>
            <Skeleton className="mb-2 h-3 w-32" />
            <Skeleton className="h-9 w-full rounded-md" />
          </div>

          {/* Actions */}
          <div className="grid grid-cols-2 gap-2 sm:gap-3 md:w-auto md:grid-cols-[1fr_auto]">
            <Skeleton className="col-span-2 h-9 w-40 rounded-md md:col-span-1" />
            <Skeleton className="col-span-2 h-9 w-28 rounded-md md:col-span-1" />
          </div>
        </div>
      </Card>

      {/* Preview (print) */}
      <div className="space-y-2">
        <Skeleton className="h-4 w-48" />
        <div className="mx-auto w-full max-w-[830px] rounded-xl border bg-white p-6 shadow-sm">
          {/* Logo row */}
          <div className="mb-4 grid grid-cols-3 items-center">
            <Skeleton className="h-10 w-28 rounded" />
            <div className="flex flex-col items-center gap-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-3 w-20" />
            </div>
            <div className="ml-auto">
              <Skeleton className="h-10 w-28 rounded" />
            </div>
          </div>

          {/* Title */}
          <div className="flex justify-center">
            <Skeleton className="h-4 w-80" />
          </div>

          {/* Identity lines */}
          <div className="mt-4 space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="flex items-center gap-2">
                <Skeleton className="h-3 w-28" />
                <div>:</div>
                <Skeleton className="h-3 w-full" />
              </div>
            ))}
          </div>

          {/* Checkboxes + time */}
          <div className="mt-4 space-y-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-2">
                <Skeleton className="h-3.5 w-3.5 rounded-[2px]" />
                <Skeleton className="h-3 w-56" />
              </div>
            ))}
          </div>

          {/* Date & reason */}
          <div className="mt-4 space-y-3">
            <div className="flex items-center gap-2">
              <Skeleton className="h-3 w-28" />
              <div>:</div>
              <Skeleton className="h-3 w-full" />
            </div>
            <Skeleton className="h-24 w-full rounded-md" />
          </div>

          {/* Sign boxes */}
          <div className="mt-6 grid grid-cols-3 gap-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="rounded-md border p-3 text-center">
                <Skeleton className="mx-auto mb-6 h-16 w-40" />
                <Skeleton className="mx-auto h-3 w-32" />
                <Skeleton className="mx-auto mt-1 h-3 w-20" />
              </div>
            ))}
          </div>

          {/* Footer */}
          <div className="mt-6">
            <Skeleton className="h-8 w-full rounded-md" />
          </div>
        </div>
      </div>
    </div>
  );
}
