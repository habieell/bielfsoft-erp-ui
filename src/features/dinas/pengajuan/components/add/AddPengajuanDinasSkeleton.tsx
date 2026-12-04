// ui-hris/src/features/dinas/pengajuan/components/add/AddPengajuanDinasSkeleton.tsx

'use client';

import { Card } from '@/components/ui/card';

function Line({ w = 'w-full' }: { w?: string }) {
  return <div className={`h-4 ${w} bg-muted animate-pulse rounded`} />;
}

function Block({ h = 'h-10' }: { h?: string }) {
  return <div className={`${h} bg-muted animate-pulse rounded-md`} />;
}

export default function AddPengajuanDinasSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Line w="w-24" />
          <Block />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <Line w="w-16" />
            <Block />
          </div>
          <div className="space-y-2">
            <Line w="w-16" />
            <Block />
          </div>
          <div className="space-y-2">
            <Line w="w-32" />
            <Block />
          </div>
          <div className="space-y-2">
            <Line w="w-32" />
            <Block />
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-end justify-between gap-3">
          <div className="space-y-2">
            <Line w="w-56" />
            <Line w="w-72" />
          </div>
          <div className="flex items-center gap-2">
            <Block h="h-6 w-10" />
            <Line w="w-20" />
          </div>
        </div>

        <div className="space-y-2">
          <Line w="w-24" />
          <Block />
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-2">
            <Line w="w-14" />
            <Block />
          </div>
          <div className="space-y-2">
            <Line w="w-16" />
            <Block />
          </div>
          <div className="space-y-2">
            <Line w="w-24" />
            <Block />
          </div>
        </div>
      </div>

      <Card className="space-y-4 border-slate-200 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-2">
            <Line w="w-52" />
            <Line w="w-72" />
          </div>
          <Block h="h-9 w-40" />
        </div>

        <div className="rounded-md border p-3">
          <div className="space-y-3">
            <Block />
            <Block />
            <Block />
          </div>
        </div>
      </Card>

      <div className="space-y-3">
        <Line w="w-56" />
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Line w="w-36" />
            <Block />
          </div>
          <div className="space-y-2">
            <Line w="w-36" />
            <Block />
          </div>
        </div>
      </div>

      <Card className="space-y-4 border-slate-200 p-4">
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-2">
            <Line w="w-40" />
            <Line w="w-64" />
          </div>
          <Block h="h-6 w-10" />
        </div>
      </Card>

      <Card className="space-y-4 border-slate-200 p-4">
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-2">
            <Line w="w-48" />
            <Line w="w-72" />
          </div>
          <Block h="h-6 w-10" />
        </div>
      </Card>

      <div className="flex justify-end">
        <Block h="h-10 w-48" />
      </div>
    </div>
  );
}
