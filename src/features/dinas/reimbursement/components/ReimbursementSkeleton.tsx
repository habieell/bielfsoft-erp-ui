'use client';

import { Card } from '@/components/ui/card';

export default function AddReimbursementSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[860px] space-y-4">
      <Card className="rounded-2xl p-5">
        <div className="h-5 w-48 animate-pulse rounded bg-slate-200" />
        <div className="mt-2 h-4 w-72 animate-pulse rounded bg-slate-100" />
      </Card>

      <Card className="rounded-2xl p-5">
        <div className="h-4 w-40 animate-pulse rounded bg-slate-200" />
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="h-11 animate-pulse rounded-xl bg-slate-100" />
          <div className="h-11 animate-pulse rounded-xl bg-slate-100" />
        </div>
        <div className="mt-3 h-24 animate-pulse rounded-xl bg-slate-100" />
      </Card>

      <Card className="rounded-2xl p-5">
        <div className="h-4 w-32 animate-pulse rounded bg-slate-200" />
        <div className="mt-3 space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-11 animate-pulse rounded-xl bg-slate-100" />
          ))}
        </div>
      </Card>
    </div>
  );
}
