'use client';

import { Skeleton } from '@/components/ui/skeleton';

export default function BookSkeleton() {
  return (
    <div className="space-y-4">
      <div className="flex flex-col items-start justify-between gap-3 md:flex-row md:items-center">
        <div className="space-y-2">
          <Skeleton className="h-7 w-52" />
          <Skeleton className="h-4 w-72" />
        </div>

        <div className="flex gap-2">
          <Skeleton className="h-10 w-28" />
          <Skeleton className="h-10 w-36" />
        </div>
      </div>

      <div className="rounded-3xl border border-black/10 bg-white p-3">
        <div className="grid gap-2 md:grid-cols-[1fr_auto] md:items-center">
          <Skeleton className="h-10 w-full rounded-2xl" />

          <div className="grid grid-cols-2 gap-2 md:grid-cols-5">
            <Skeleton className="h-10 w-full rounded-2xl" />
            <Skeleton className="h-10 w-full rounded-2xl" />
            <Skeleton className="h-10 w-full rounded-2xl" />
            <Skeleton className="h-10 w-full rounded-2xl" />
            <Skeleton className="h-10 w-full rounded-2xl" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 12 }).map((_, index) => (
          <div
            key={index}
            className="overflow-hidden rounded-3xl border border-black/10 bg-white p-0"
          >
            <div className="border-b border-black/10 px-4 py-3">
              <Skeleton className="h-5 w-24" />
              <Skeleton className="mt-2 h-4 w-16" />
            </div>

            <div className="space-y-3 p-4">
              <Skeleton className="h-6 w-28 rounded-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
              <Skeleton className="h-20 w-full rounded-2xl" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
