'use client';

import { Eye, Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';

interface DataCardGridProps<T extends { id: string | number }> {
  data?: T[];
  toDetail?: (id: string | number) => string;
  getTitle?: (item: T) => string;
  getSubtitle?: (item: T) => string;
  getDescription?: (item: T) => string;
  getBadge?: (item: T) => { label: string; color: string };
  getStatus?: (item: T) => boolean;
  activeLabel?: string;
  inactiveLabel?: string;
  toEdit?: (id: string | number) => string;
  onEdit?: (item: T) => void;
  onDelete?: (item: T) => void;
}

export function DataCardGrid<T extends { id: string | number }>({
  data = [],
  toDetail,
  getTitle,
  getSubtitle,
  getDescription,
  getBadge,
  toEdit,
  onEdit,
  onDelete,
}: DataCardGridProps<T>) {
  const router = useRouter();

  if (!data?.length) {
    return <div className="py-6 text-center text-gray-500">No data available</div>;
  }

  // Mapping warna custom ke variant dari Badge
  const colorMap: Record<string, 'success' | 'pending' | 'danger' | 'outline'> = {
    green: 'success',
    yellow: 'pending',
    red: 'danger',
    gray: 'outline',
  };

  return (
    <motion.div
      className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      {data.map((item) => {
        const badge = getBadge?.(item);
        const subtitle = getSubtitle?.(item);
        const description = getDescription?.(item);

        return (
          <motion.div
            key={item.id}
            layout
            className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition hover:shadow-md"
          >
            {/* ---------- Header: Title + Badge ---------- */}
            <div className="mb-3">
              <div className="flex items-center justify-between">
                <span className="font-medium text-gray-900">
                  {getTitle ? getTitle(item) : `Item #${item.id}`}
                </span>

                {badge && (
                  <Badge variant={colorMap[badge.color] ?? 'outline'} className="capitalize">
                    {badge.label}
                  </Badge>
                )}
              </div>

              {subtitle && <p className="mt-1 text-sm text-gray-700">{subtitle}</p>}
              {description && <p className="mt-1 text-sm">{description}</p>}
            </div>

            {/* ---------- Action Buttons ---------- */}
            <div className="flex gap-2">
              {toDetail && (
                <Button
                  size="small"
                  className="border-b-light-blue flex flex-1 items-center justify-center gap-1"
                  onClick={() => router.push(toDetail(String(item.id)))}
                >
                  <Eye className="h-4 w-4" />
                  View
                </Button>
              )}

              {(onEdit || toEdit) && (
                <Button
                  size="small"
                  className="bg-warning flex flex-1 items-center justify-center gap-1"
                  onClick={() =>
                    onEdit ? onEdit(item) : toEdit && router.push(toEdit(String(item.id)))
                  }
                >
                  <Pencil className="h-4 w-4" />
                  Edit
                </Button>
              )}

              {onDelete && (
                <Button
                  size="small"
                  className="bg-danger flex flex-1 items-center justify-center gap-1"
                  onClick={() => onDelete(item)}
                >
                  <Trash2 className="h-4 w-4" />
                  Delete
                </Button>
              )}
            </div>
          </motion.div>
        );
      })}
    </motion.div>
  );
}
