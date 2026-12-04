'use client';

import { Skeleton } from '@/components/ui/skeleton';

type ViewMode = 'table' | 'cards';

interface WorkScheduleSkeletonProps {
  view?: ViewMode;
  rows?: number;
}

export default function ListContractSkeleton({
  view = 'table',
  rows = 8,
}: WorkScheduleSkeletonProps) {
  if (view === 'cards') {
    return (
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-5 w-16 rounded-md" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  // Table view
  return (
    <div className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[480px]">
          <thead className="bg-gray-50">
            <tr className="text-left text-sm text-gray-600">
              <th className="px-3 py-2 font-medium">Date</th>
              <th className="px-3 py-2 font-medium">Name</th>
              <th className="px-3 py-2 font-medium">Scope</th>
              <th className="px-3 py-2 font-medium">status</th>
            </tr>
          </thead>
          <tbody className="text-sm">
            {Array.from({ length: rows }).map((_, i) => (
              <tr key={i} className="border-t border-gray-200">
                <td className="px-3 py-3">
                  <Skeleton className="h-4 w-40" />
                </td>
                <td className="px-3 py-3">
                  <Skeleton className="h-5 w-16 rounded-md" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
