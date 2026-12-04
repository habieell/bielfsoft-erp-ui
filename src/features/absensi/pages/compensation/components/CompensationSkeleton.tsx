'use client';

import React from 'react';
import { Card } from '@/components/ui/card';

export default function CompensationSkeleton() {
  return (
    <div className="space-y-4">
      {/* Header filter skeleton */}
      <Card className="shadow-3xl rounded-2xl border border-gray-300/60 p-5">
        <div className="animate-pulse space-y-4">
          <div className="h-5 w-40 rounded-lg bg-gray-300/60" />
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="h-11 rounded-xl bg-gray-300/60 md:col-span-4" />
            <div className="h-11 rounded-xl bg-gray-300/60 md:col-span-4" />
            <div className="h-11 rounded-xl bg-gray-300/60 md:col-span-2" />
            <div className="h-11 rounded-xl bg-gray-300/60 md:col-span-2" />
          </div>
        </div>
      </Card>

      {/* List skeleton */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <Card key={i} className="shadow-3xl rounded-2xl border border-gray-300/60 p-5">
            <div className="animate-pulse space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-2">
                  <div className="h-5 w-56 rounded-lg bg-gray-300/60" />
                  <div className="h-4 w-44 rounded-lg bg-gray-300/60" />
                </div>
                <div className="h-9 w-24 rounded-xl bg-gray-300/60" />
              </div>

              <div className="h-10 rounded-xl bg-gray-300/60" />
              <div className="grid grid-cols-2 gap-3">
                <div className="h-10 rounded-xl bg-gray-300/60" />
                <div className="h-10 rounded-xl bg-gray-300/60" />
              </div>

              <div className="h-24 rounded-xl bg-gray-300/60" />
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
