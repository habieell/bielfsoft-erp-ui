// ui-hris/src/features/absensi/pages/absen/components/AbsenSkeleton.tsx

'use client';

import { Skeleton } from '@/components/ui/skeleton';
import { Card } from '@/components/ui/card';

type SkeletonMode = 'all' | 'summary' | 'table' | 'cards' | null;

export default function AbsenSkeleton({ mode = 'all' }: { mode?: SkeletonMode }) {
  return (
    <div className="mx-auto max-w-screen-xl space-y-4 px-3 sm:px-4 lg:px-6">
      {/* HEADER */}
      {(mode === 'all' || mode === 'summary') && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Skeleton className="h-6 w-40" />
            <Skeleton className="mt-2 h-3 w-64" />
          </div>
          <Skeleton className="h-9 w-40 rounded-lg" />
        </div>
      )}

      {/* HARI INI */}
      {(mode === 'all' || mode === 'summary') && (
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <Skeleton className="mb-1 h-3 w-20" />
              <Skeleton className="h-4 w-36" />
            </div>
            <Skeleton className="h-5 w-20 rounded-lg" />
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2 sm:max-w-md">
            <Skeleton className="h-14 rounded-lg" />
            <Skeleton className="h-14 rounded-lg" />
          </div>
        </Card>
      )}

      {/* RINGKASAN BULAN + DONUT */}
      {(mode === 'all' || mode === 'summary') && (
        <Card className="space-y-4 p-4">
          <Skeleton className="h-3 w-40" />
          <div className="grid gap-3 md:grid-cols-2">
            <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
              {[1, 2, 3, 4].map((i) => (
                <Card key={i} className="p-4">
                  <Skeleton className="mb-2 h-3 w-20" />
                  <Skeleton className="h-6 w-10" />
                </Card>
              ))}
            </div>
            <div className="rounded-lg border border-gray-200 p-3">
              <Skeleton className="mb-4 h-3 w-32" />
              <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="flex flex-col items-center gap-2">
                    <Skeleton className="h-16 w-16 rounded-full" />
                    <Skeleton className="h-3 w-16" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* FILTER BAR */}
      {(mode === 'all' || mode === 'table' || mode === 'cards') && (
        <Card className="grid gap-2 p-4 sm:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i}>
              <Skeleton className="mb-2 h-3 w-20" />
              <Skeleton className="h-9 w-full rounded-md" />
            </div>
          ))}
        </Card>
      )}

      {/* HEADER RIWAYAT */}
      {(mode === 'all' || mode === 'table' || mode === 'cards') && (
        <div className="flex flex-col items-center justify-between gap-2 sm:flex-row">
          <Skeleton className="h-5 w-40" />
          <div className="flex gap-2">
            <Skeleton className="h-9 w-24 rounded-md" />
            <Skeleton className="h-9 w-24 rounded-md" />
          </div>
        </div>
      )}

      {/* RIWAYAT */}
      {(mode === 'all' || mode === 'cards') && <SkeletonCardGrid />}
      {(mode === 'all' || mode === 'table') && <SkeletonTableView />}

      {/* PAGINATION */}
      {(mode === 'all' || mode === 'table' || mode === 'cards') && (
        <div className="flex items-center justify-center gap-2">
          <Skeleton className="h-8 w-16 rounded-md" />
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-8 w-16 rounded-md" />
        </div>
      )}
    </div>
  );
}

/* ──────────────── Skeleton Subcomponents ──────────────── */
function SkeletonCardGrid() {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {[1, 2, 3].map((i) => (
        <Card key={i} className="space-y-3 p-4">
          <div className="flex items-start gap-3">
            <Skeleton className="h-9 w-9 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-16" />
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-3 w-40" />
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}

function SkeletonTableView() {
  return (
    <Card className="overflow-hidden">
      <div className="border-b p-4">
        <Skeleton className="mb-1 h-4 w-40" />
        <Skeleton className="h-3 w-60" />
      </div>
      <div className="divide-y">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="flex items-center justify-between px-4 py-3">
            <Skeleton className="h-3 w-32" />
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-3 w-16" />
          </div>
        ))}
      </div>
    </Card>
  );
}
