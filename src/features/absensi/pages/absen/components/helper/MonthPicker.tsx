'use client';

import { useEffect, useState } from 'react';
import { format, parseISO, startOfMonth } from 'date-fns';
import { id as localeID } from 'date-fns/locale';

import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import { CalendarIcon } from 'lucide-react';

type Props = {
  ym: string;
  onChange: (nextYm: string) => void;
  yearRange?: number;
};

export default function MonthPicker({ ym, onChange, yearRange = 6 }: Props) {
  const safeYm = ym && /^\d{4}-\d{2}$/.test(ym) ? ym : format(new Date(), 'yyyy-MM');

  const base = parseISO(`${safeYm}-01`);

  const curYear = Number(format(base, 'yyyy'));
  const curMonthIndex = Number(format(base, 'M')) - 1;

  const now = new Date();
  const thisYear = Number(format(now, 'yyyy'));

  const years: number[] = [];
  for (let y = thisYear - yearRange; y <= thisYear + yearRange; y++) {
    years.push(y);
  }

  const monthNames = Array.from({ length: 12 }, (_, i) =>
    format(startOfMonth(new Date(2000, i, 1)), 'MMM', {
      locale: localeID,
    })
  );

  const [open, setOpen] = useState(false);
  const [tempYear, setTempYear] = useState(curYear);

  useEffect(() => {
    setTempYear(curYear);
  }, [curYear]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline-general" className="gap-2 rounded-full px-4">
          <CalendarIcon className="h-4 w-4" />

          <span className="whitespace-nowrap">
            {format(base, 'MMMM yyyy', {
              locale: localeID,
            })}
          </span>
        </Button>
      </PopoverTrigger>

      <PopoverContent className="shadow-3xl w-[320px] rounded-xl border bg-white">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-xs font-semibold">Tahun</div>

            <Select value={String(tempYear)} onValueChange={(v) => setTempYear(Number(v))}>
              <SelectTrigger className="h-9 w-[150px] text-xs">
                <SelectValue />
              </SelectTrigger>

              <SelectContent>
                {years.map((y) => (
                  <SelectItem key={y} value={String(y)}>
                    {y}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {monthNames.map((m, idx) => {
              const selected = tempYear === curYear && idx === curMonthIndex;

              return (
                <Button
                  key={`${tempYear}-${idx}`}
                  type="button"
                  variant={selected ? 'black' : 'outline-general'}
                  size="small"
                  className="w-full justify-center rounded-lg"
                  onClick={() => {
                    const d = startOfMonth(new Date(tempYear, idx, 1));

                    onChange(format(d, 'yyyy-MM'));

                    setOpen(false);
                  }}
                >
                  {m}
                </Button>
              );
            })}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
