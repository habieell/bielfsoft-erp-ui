'use client';

import { Card } from '@/components/ui/card';

function Box({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded-md bg-slate-200/70 ${className}`} />;
}

export default function FinanceRealizationPaySkeleton() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-4 px-3 sm:px-0">
      <Card className="border-slate-200 p-4 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-2">
            <Box className="h-6 w-64" />
            <Box className="h-4 w-80" />
          </div>
          <Box className="h-8 w-28" />
        </div>
      </Card>

      <div className="grid gap-4 xl:grid-cols-3">
        <div className="space-y-4 xl:col-span-2">
          <Card className="border-slate-200 p-4 sm:p-6">
            <Box className="h-5 w-48" />
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Box className="h-10 w-full" />
              <Box className="h-10 w-full" />
              <Box className="h-10 w-full" />
              <Box className="h-10 w-full" />
            </div>
            <div className="mt-4">
              <Box className="h-24 w-full" />
            </div>
            <div className="mt-4">
              <Box className="h-10 w-40" />
            </div>
          </Card>

          <Card className="border-slate-200 p-4 sm:p-6">
            <Box className="h-5 w-56" />
            <div className="mt-4 space-y-2">
              <Box className="h-4 w-full" />
              <Box className="h-4 w-11/12" />
              <Box className="h-4 w-10/12" />
            </div>
          </Card>
        </div>

        <Card className="border-slate-200 p-4 sm:p-6">
          <Box className="h-5 w-36" />
          <div className="mt-4 space-y-3">
            <Box className="h-4 w-full" />
            <Box className="h-4 w-10/12" />
            <Box className="h-4 w-11/12" />
            <Box className="h-4 w-9/12" />
          </div>
          <div className="mt-5">
            <Box className="h-24 w-full" />
          </div>
        </Card>
      </div>
    </div>
  );
}
