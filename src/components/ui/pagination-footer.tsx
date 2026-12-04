'use client';

import React, { useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

type Props = {
  page: number; // 1-based
  perPage: number;
  total: number;
  totalPages: number;

  perPageOptions?: number[];
  disabled?: boolean;

  onPageChange: (nextPage: number) => void;
  onPerPageChange: (nextPerPage: number) => void;
};

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

export default function PaginationFooter({
  page,
  perPage,
  total,
  totalPages,
  perPageOptions = [10, 20, 30, 50],
  disabled,
  onPageChange,
  onPerPageChange,
}: Props) {
  const safeTotalPages = Math.max(1, Number(totalPages || 1));

  const safePage = useMemo(
    () => clamp(Number(page || 1), 1, safeTotalPages),
    [page, safeTotalPages]
  );

  const range = useMemo(() => {
    const t = Math.max(0, Number(total || 0));
    if (t === 0) return { from: 0, to: 0 };

    const from = (safePage - 1) * perPage + 1;
    const to = Math.min(safePage * perPage, t);
    return { from, to };
  }, [safePage, perPage, total]);

  const canPrev = safePage > 1;
  const canNext = safePage < safeTotalPages;

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <div className="text-sm font-medium text-black/55">
        {total ? (
          <>
            Menampilkan <span className="font-semibold text-black">{range.from}</span>–{' '}
            <span className="font-semibold text-black">{range.to}</span> dari{' '}
            <span className="font-semibold text-black">{total}</span>
          </>
        ) : (
          <>
            Halaman <span className="font-semibold text-black">{safePage}</span> dari{' '}
            <span className="font-semibold text-black">{safeTotalPages}</span>
          </>
        )}
      </div>

      {/* kanan bawah: perPage + prev/next */}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end">
        <div className="w-full sm:w-[170px]">
          <Select
            value={String(perPage)}
            onValueChange={(val) => onPerPageChange(Number(val) || perPageOptions[0] || 10)}
            disabled={disabled}
          >
            <SelectTrigger className="h-10 w-full rounded-2xl border border-black/10 bg-white px-3 text-sm font-semibold text-black/70 shadow-sm">
              <SelectValue placeholder="Per halaman" />
            </SelectTrigger>
            <SelectContent>
              {perPageOptions.map((n) => (
                <SelectItem key={n} value={String(n)}>
                  {n} / halaman
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center justify-end gap-2">
          <Button
            size="small"
            variant="outline-general"
            className="h-10 rounded-2xl px-3"
            disabled={disabled || !canPrev}
            onClick={() => onPageChange(Math.max(1, safePage - 1))}
          >
            <ChevronLeft className="mr-1 h-4 w-4" />
            Prev
          </Button>

          <Button
            size="small"
            variant="outline-general"
            className="h-10 rounded-2xl px-3"
            disabled={disabled || !canNext}
            onClick={() => onPageChange(Math.min(safeTotalPages, safePage + 1))}
          >
            Next
            <ChevronRight className="ml-1 h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
