// ui-hris/src/features/dinas/reimbursement/components/ReimbursementSkeleton.tsx
'use client';

import { Card } from '@/components/ui/card';

export default function ReimbursementSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      {/* Toolbar skeleton */}
      <Card className="p-3">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <div className="bg-muted h-9 w-[92px] animate-pulse rounded-md" />
            <div className="bg-muted h-9 w-[92px] animate-pulse rounded-md" />
            <div className="bg-muted h-9 w-[110px] animate-pulse rounded-md" />
          </div>

          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-end">
            <div className="bg-muted h-9 w-full animate-pulse rounded-md md:w-[320px]" />
            <div className="bg-muted h-9 w-full animate-pulse rounded-md md:w-[160px]" />
            <div className="bg-muted h-9 w-full animate-pulse rounded-md md:w-[160px]" />
            <div className="bg-muted h-9 w-full animate-pulse rounded-md md:w-[160px]" />
            <div className="bg-muted h-9 w-full animate-pulse rounded-md md:w-[120px]" />
            <div className="bg-muted h-9 w-full animate-pulse rounded-md md:w-[140px]" />
          </div>
        </div>
      </Card>

      {/* Table skeleton */}
      <Card className="p-2">
        <div className="space-y-2 p-2">
          <div className="bg-muted h-10 w-full animate-pulse rounded-md" />
          <div className="bg-muted h-12 w-full animate-pulse rounded-md" />
          <div className="bg-muted h-12 w-full animate-pulse rounded-md" />
          <div className="bg-muted h-12 w-full animate-pulse rounded-md" />
          <div className="bg-muted h-12 w-full animate-pulse rounded-md" />
        </div>
      </Card>

      {/* Pagination skeleton */}
      <Card className="p-3">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div className="bg-muted h-4 w-[180px] animate-pulse rounded" />
          <div className="flex items-center gap-2">
            <div className="bg-muted h-9 w-[88px] animate-pulse rounded-md" />
            <div className="bg-muted h-9 w-[88px] animate-pulse rounded-md" />
          </div>
        </div>
      </Card>
    </div>
  );
}
