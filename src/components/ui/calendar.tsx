'use client';

import * as React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { DayPicker } from 'react-day-picker';

import { cn } from '@/utils/utils';
import { buttonVariants } from '@/components/ui/button';

export type CalendarProps = React.ComponentProps<typeof DayPicker>;

function Calendar({ className, classNames, showOutsideDays = true, ...props }: CalendarProps) {
  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn(
        // root
        'dark:bg-black-dark w-full rounded-2xl bg-white p-2',
        className
      )}
      classNames={{
        // keep month single (lebih aman di mobile)
        months: 'w-full flex flex-col',
        month: 'w-full space-y-2',

        // caption area
        caption:
          'relative mx-1 flex items-center justify-center rounded-2xl border border-black/10 bg-black/[0.03] py-2 dark:border-white/10 dark:bg-white/10',
        caption_label: 'text-sm font-semibold text-black/80 dark:text-white/80',
        month_caption:
          'relative mx-1 flex items-center justify-center rounded-2xl border border-black/10 bg-black/[0.03] py-2 dark:border-white/10 dark:bg-white/10',

        // nav buttons
        nav: 'absolute inset-y-0 left-0 right-0 flex items-center justify-between px-2',
        button_previous: cn(
          buttonVariants({ variant: 'outline-general' }),
          'size-8 rounded-xl bg-white p-0 text-black shadow-none ring-0 hover:bg-black/[0.06] dark:bg-white/10 dark:text-white'
        ),
        button_next: cn(
          buttonVariants({ variant: 'outline-general' }),
          'size-8 rounded-xl bg-white p-0 text-black shadow-none ring-0 hover:bg-black/[0.06] dark:bg-white/10 dark:text-white'
        ),
        chevron: 'h-4 w-4',

        // grid month
        table: 'w-full',
        month_grid: 'w-full',

        // ✅ IMPORTANT: grid 7 kolom biar ga kepotong
        weekdays: 'grid grid-cols-7 gap-1 px-1 pt-2',
        weekday: 'text-center text-[11px] font-semibold text-black/55 dark:text-white/55',

        week: 'grid grid-cols-7 gap-1 px-1',

        // day cell & button
        day: 'p-0 text-center',
        day_button: cn(
          buttonVariants({ variant: 'outline-general' }),
          // ✅ button mengikuti kolom: w-full + aspect-square (anti offside)
          'w-full aspect-square rounded-xl p-0 text-sm font-semibold text-black/80 shadow-none ring-0 hover:bg-black/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/20 dark:text-white/80 dark:hover:bg-white/10',
          // super small devices
          'max-[360px]:text-[12px]'
        ),

        // states
        selected:
          'bg-black text-white hover:bg-black hover:text-white dark:bg-white dark:text-black',
        today: 'ring-1 ring-black/15 dark:ring-white/15',

        // jangan matiin klik di outside days (biar bisa pilih selang bulan)
        outside: 'text-black/30 opacity-50 dark:text-white/30 aria-selected:opacity-60',

        disabled: 'text-black/20 opacity-40 dark:text-white/20',
        hidden: 'invisible',

        ...classNames,
      }}
      components={
        {
          IconLeft: () => <ChevronLeft className="h-4 w-4 text-black dark:text-white" />,
          IconRight: () => <ChevronRight className="h-4 w-4 text-black dark:text-white" />,
        } as any
      }
      {...props}
    />
  );
}
Calendar.displayName = 'Calendar';

export { Calendar };
