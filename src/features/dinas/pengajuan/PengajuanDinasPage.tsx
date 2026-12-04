'use client';

import type { ReactNode } from 'react';
import usePengajuanDinas from './hooks/usePengajuanDinas';

export type PengajuanVariant = 'employee' | 'admin' | 'finance';

function LoadingBlock() {
  return (
    <div className="space-y-3 rounded-lg border bg-white p-4 shadow-sm">
      <div className="h-5 w-40 animate-pulse rounded bg-slate-200" />
      <div className="h-4 w-full animate-pulse rounded bg-slate-200" />
      <div className="h-4 w-3/4 animate-pulse rounded bg-slate-200" />
      <div className="h-4 w-2/3 animate-pulse rounded bg-slate-200" />
    </div>
  );
}

export default function PengajuanDinasPage() {
  const { section, loading } = usePengajuanDinas();

  const content: ReactNode = loading ? (
    <div className="space-y-4">
      <LoadingBlock />
      <LoadingBlock />
    </div>
  ) : (
    section
  );

  return <div className="space-y-4">{content}</div>;
}
