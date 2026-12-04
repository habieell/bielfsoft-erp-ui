'use client';

import { Card } from '@/components/ui/card';

function Bar({ w = 'w-1/2' }: { w?: string }) {
  return <div className={`h-4 ${w} animate-pulse rounded bg-slate-200`} />;
}

export default function FinanceRealizationSkeleton() {
  return (
    <div className="mx-auto w-full max-w-6xl space-y-4">
      <Card className="border-slate-200 p-4 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2">
            <Bar w="w-72" />
            <Bar w="w-96" />
          </div>
          <div className="flex gap-2">
            <div className="h-9 w-20 animate-pulse rounded bg-slate-200" />
            <div className="h-9 w-24 animate-pulse rounded bg-slate-200" />
            <div className="h-9 w-24 animate-pulse rounded bg-slate-200" />
          </div>
        </div>
      </Card>

      <Card className="border-slate-200 p-4 sm:p-6">
        <div className="space-y-3">
          <Bar w="w-56" />
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="h-20 animate-pulse rounded bg-slate-200" />
            <div className="h-20 animate-pulse rounded bg-slate-200" />
          </div>
          <div className="h-56 animate-pulse rounded bg-slate-200" />
        </div>
      </Card>

      <Card className="border-slate-200 p-4 sm:p-6">
        <div className="space-y-3">
          <Bar w="w-64" />
          <div className="h-72 animate-pulse rounded bg-slate-200" />
        </div>
      </Card>
    </div>
  );
}
