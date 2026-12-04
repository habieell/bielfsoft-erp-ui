'use client';

import { Skeleton } from '@/components/ui/skeleton';
import { Card } from '@/components/ui/card';

export default function IzinSkeleton() {
  return (
    <div className="space-y-4">
      {/* HEADER */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Skeleton className="h-6 w-40" />
          <Skeleton className="mt-2 h-3 w-72" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-9 w-24 rounded-md" />
          <Skeleton className="h-9 w-24 rounded-md" />
        </div>
      </div>

      {/* FILTER BAR */}
      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i}>
              <Skeleton className="mb-2 h-3 w-24" />
              <Skeleton className="h-9 w-full rounded-md" />
            </div>
          ))}
        </div>
      </Card>

      {/* MOBILE LIST */}
      <Card className="p-0 md:hidden">
        <div className="border-b p-4">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="mt-1 h-3 w-64" />
        </div>
        <div className="divide-y">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-2 p-4">
              <Skeleton className="h-7 w-7 rounded-full" />
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-40" />
                <Skeleton className="h-3 w-28" />
              </div>
              <Skeleton className="h-5 w-14 rounded-lg" />
            </div>
          ))}
        </div>
      </Card>

      {/* DESKTOP TABLE */}
      <Card className="hidden overflow-hidden p-0 md:block">
        <div className="border-b p-4">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="mt-1 h-3 w-64" />
        </div>
        <div className="overflow-x-auto">
          <div className="min-w-[760px] divide-y">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="flex items-center justify-between px-4 py-3">
                <Skeleton className="h-3 w-32" />
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-5 w-14 rounded-lg" />
              </div>
            ))}
          </div>
        </div>
      </Card>

      {/* PAGINATION */}
      <div className="flex items-center justify-center gap-2">
        <Skeleton className="h-8 w-16 rounded-md" />
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-8 w-16 rounded-md" />
      </div>
    </div>
  );
}
