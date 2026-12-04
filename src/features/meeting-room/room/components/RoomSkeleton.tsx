'use client';

import { Skeleton } from '@/components/ui/skeleton';

export default function RoomSkeleton() {
  return (
    <div className="space-y-4">
      <div className="flex flex-col items-start justify-between gap-3 md:flex-row md:items-center">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-9 w-36" />
      </div>

      <div className="flex flex-col items-center justify-between gap-3 md:flex-row">
        <Skeleton className="h-9 w-full md:w-105" />
        <div className="flex gap-2">
          <Skeleton className="h-9 w-24" />
          <Skeleton className="h-9 w-24" />
          <Skeleton className="h-9 w-24" />
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
        <table className="w-full">
          <thead>
            <tr className="bg-gray-50">
              <th className="px-4 py-3 text-left text-sm font-medium text-gray-600">
                Ruang Meeting
              </th>
              <th className="px-4 py-3 text-center text-sm font-medium text-gray-600">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: 8 }).map((_, i) => (
              <tr key={i} className="border-t border-gray-100">
                <td className="px-4 py-3">
                  <Skeleton className="h-5 w-40" />
                </td>
                <td className="px-4 py-3 text-center">
                  <div className="flex justify-center gap-2">
                    <Skeleton className="h-8 w-8 rounded-full" />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-center gap-2">
        <Skeleton className="h-8 w-16" />
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-8 w-16" />
      </div>
    </div>
  );
}
