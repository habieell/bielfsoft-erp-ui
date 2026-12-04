'use client';

import React from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function ScCalendarSkeletonPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      {/* HEADER SKELETON */}
      <div className="flex items-center justify-between">
        <div className="h-7 w-40 animate-pulse rounded bg-gray-200" />

        <div className="flex items-center gap-2">
          <Button size="small" variant="outline" disabled>
            <ChevronLeft size={16} />
          </Button>

          <div className="h-5 w-32 animate-pulse rounded bg-gray-200" />

          <Button size="small" variant="outline" disabled>
            <ChevronRight size={16} />
          </Button>
        </div>
      </div>

      {/* CALENDAR CARD */}
      <Card className="p-4">
        {/* DAY HEADER */}
        <div className="grid grid-cols-7 text-center text-sm font-semibold text-gray-400">
          {DAYS.map((d) => (
            <div key={d} className="py-2">
              {d}
            </div>
          ))}
        </div>

        {/* GRID SKELETON */}
        <div className="grid grid-cols-7 gap-px bg-gray-200">
          {Array.from({ length: 42 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse bg-white p-2">
              <div className="mb-2 h-4 w-6 rounded bg-gray-200" />
              <div className="mb-1 h-3 w-16 rounded bg-gray-200" />
              <div className="h-3 w-20 rounded bg-gray-200" />
            </div>
          ))}
        </div>
      </Card>

      {/* LEGEND SKELETON */}
      <div className="flex gap-6">
        <div className="flex items-center gap-2">
          <div className="h-3 w-3 animate-pulse rounded bg-gray-200" />
          <div className="h-3 w-14 animate-pulse rounded bg-gray-200" />
        </div>

        <div className="flex items-center gap-2">
          <div className="h-3 w-3 animate-pulse rounded bg-gray-200" />
          <div className="h-3 w-14 animate-pulse rounded bg-gray-200" />
        </div>
      </div>
    </div>
  );
}
