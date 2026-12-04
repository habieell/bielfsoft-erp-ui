'use client';

import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export default function AddCutiSkeleton() {
  return (
    <div className="space-y-4 pb-24">
      <Skeleton className="h-7 w-52" />
      <Skeleton className="h-4 w-80" />

      <Card className="space-y-4 p-4 md:p-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
        </div>

        <Skeleton className="h-24 w-full" />
        <Skeleton className="ml-auto h-10 w-40" />
      </Card>
    </div>
  );
}
