'use client';

import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useEffect, useState } from 'react';

export default function PusatDataSkeleton() {
  const [loadingText, setLoadingText] = useState('Loading data center');

  useEffect(() => {
    const interval = setInterval(() => {
      setLoadingText((prev) => (prev.endsWith('...') ? 'Loading data center' : prev + '.'));
    }, 500);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="space-y-8 p-6">
      {/* ===== Loading Text ===== */}
      <div className="flex flex-col items-center justify-center py-10 text-center">
        <div className="animate-pulse text-lg font-medium text-gray-600">{loadingText}</div>
        <div className="mt-2 text-sm text-gray-400">Fetching employee and document records</div>
      </div>

      {/* ===== Filter & Summary Placeholder ===== */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Card key={i} className="border border-gray-100 shadow-sm">
            <CardContent className="space-y-3 p-5">
              <Skeleton className="h-5 w-1/3 rounded-md" />
              <Skeleton className="h-8 w-1/2 rounded-md" />
              <Skeleton className="h-3 w-1/3 rounded-md" />
            </CardContent>
          </Card>
        ))}
      </div>

      {/* ===== Table Placeholder ===== */}
      <Card className="border border-gray-100 shadow-sm">
        <CardHeader className="space-y-2">
          <Skeleton className="h-5 w-40 rounded-md" />
          <Skeleton className="h-4 w-1/2 rounded-md" />
        </CardHeader>
        <CardContent className="space-y-3">
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="flex items-center justify-between border-b border-gray-50 py-3">
              <Skeleton className="h-4 w-1/4 rounded-md" />
              <Skeleton className="h-4 w-1/6 rounded-md" />
              <Skeleton className="h-4 w-1/6 rounded-md" />
              <Skeleton className="h-4 w-1/6 rounded-md" />
              <Skeleton className="h-4 w-8 rounded-full" />
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
