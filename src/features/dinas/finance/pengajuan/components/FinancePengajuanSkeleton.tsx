// ui-hris/src/features/dinas/finance/pengajuan/components/FinancePengajuanSkeleton.tsx
'use client';

import { Card } from '@/components/ui/card';

function Skel({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded-md bg-slate-200/70 ${className}`} />;
}

export default function FinancePengajuanSkeleton() {
  return (
    <div className="space-y-4">
      {/* header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <Skel className="h-6 w-56" />
          <Skel className="h-4 w-96 max-w-full" />
        </div>
        <div className="flex gap-2">
          <Skel className="h-9 w-28" />
          <Skel className="h-9 w-28" />
        </div>
      </div>

      {/* table card */}
      <Card className="p-0">
        <div className="p-4">
          <div className="flex items-center justify-between gap-2">
            <Skel className="h-10 w-80 max-w-full" />
            <div className="flex gap-2">
              <Skel className="h-9 w-24" />
              <Skel className="h-9 w-28" />
            </div>
          </div>
        </div>

        <div className="border-t border-slate-200">
          <div className="grid grid-cols-12 bg-slate-50 px-4 py-3 text-xs font-semibold text-slate-600">
            <div className="col-span-2">Dibuat</div>
            <div className="col-span-4">Pengaju</div>
            <div className="col-span-3">Tanggal</div>
            <div className="col-span-2">Status</div>
            <div className="col-span-1 text-right">Aksi</div>
          </div>

          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className={`grid grid-cols-12 items-center gap-2 border-t border-slate-200 px-4 py-3 ${
                i % 2 === 0 ? 'bg-white' : 'bg-slate-50/60'
              }`}
            >
              <div className="col-span-2">
                <Skel className="h-4 w-24" />
              </div>

              <div className="col-span-4 space-y-2">
                <Skel className="h-4 w-52" />
                <Skel className="h-3 w-40" />
              </div>

              <div className="col-span-3">
                <Skel className="h-4 w-56" />
              </div>

              <div className="col-span-2">
                <Skel className="h-6 w-24 rounded-full" />
              </div>

              <div className="col-span-1 flex justify-end">
                <Skel className="h-8 w-20" />
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
