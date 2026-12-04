import { cva, type VariantProps } from 'class-variance-authority';
import * as React from 'react';
import { cn } from '@/utils/utils';

const badgeVariants = cva(
  [
    'inline-flex items-center gap-1.5',
    'rounded-full border',
    'px-2.5 py-0.5',
    'text-[11px] font-semibold whitespace-nowrap tracking-tight',
    'transition-colors',
    '[&>svg]:w-3 [&>svg]:h-3 [&>svg]:shrink-0',
  ].join(' '),
  {
    variants: {
      variant: {
        default: 'border-slate-800 bg-slate-900 text-white',
        primary: 'border-indigo-200 bg-indigo-50 text-indigo-700',
        outline: 'border-slate-200 bg-white text-slate-700 shadow-2xs',
        success: 'border-emerald-200 bg-emerald-50 text-emerald-700',
        pending: 'border-amber-200 bg-amber-50 text-amber-700',
        danger: 'border-rose-200 bg-rose-50 text-rose-700',
        orange: 'border-orange-200 bg-orange-50 text-orange-700',
        green: 'border-emerald-200 bg-emerald-50 text-emerald-700',
        blue: 'border-sky-200 bg-sky-50 text-sky-700',
        purple: 'border-violet-200 bg-violet-50 text-violet-700',
        red: 'border-rose-200 bg-rose-50 text-rose-700',
        grey: 'border-slate-200 bg-slate-100 text-slate-700',
        'grey-700': 'border-slate-300 bg-slate-700 text-white',
        'grey-600': 'border-slate-300 bg-slate-600 text-white',
        'grey-500': 'border-slate-200 bg-slate-500 text-white',
        'grey-400': 'border-slate-200 bg-slate-200 text-slate-700',
        'grey-300': 'border-slate-200 bg-slate-100 text-slate-700',
        teal: 'border-teal-200 bg-teal-50 text-teal-800',
      },

      size: {
        default: 'px-2.5 py-0.5',
        large: 'px-3 py-1 text-xs',
        small: 'px-2 py-0.5 text-[10px]',
        icon: 'p-1.5',
        number: 'text-[10px] px-1.5 py-0.5 font-semibold',
      },
    },

    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {
  icon?: React.ReactNode;
}

function Badge({ className, variant, size, icon, children, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant, size }), className)} {...props}>
      {icon && <span className="flex items-center justify-center">{icon}</span>}
      {children}
    </div>
  );
}

export { Badge, badgeVariants };
