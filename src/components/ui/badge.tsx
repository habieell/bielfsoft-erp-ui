// src/components/ui/badge.tsx

import { cva, type VariantProps } from 'class-variance-authority';
import * as React from 'react';
import { cn } from '@/utils/utils';

/* ================= VARIANTS ================= */
const badgeVariants = cva(
  [
    'inline-flex items-center gap-1.5',
    'rounded-full border border-black/10',
    'px-2.5 py-1.5',
    'text-[11px] font-semibold whitespace-nowrap',
    'transition',
    '[&>svg]:w-3.5 [&>svg]:h-3.5 [&>svg]:shrink-0',
  ].join(' '),
  {
    variants: {
      variant: {
        default: 'bg-black text-white',
        primary: 'bg-primary text-white',
        outline:
          'bg-white shadow-[0_1px_2px_0_rgba(113,116,152,0.1),0_0_0_1px_rgba(227,225,222,0.4)] text-gray',
        success: 'bg-success text-white',
        pending: 'bg-warning text-white',
        danger: 'bg-danger text-white',
        orange: 'bg-light-orange',
        green: 'bg-success-light',
        blue: 'bg-light-blue',
        purple: 'bg-light-purple',
        red: 'bg-danger-light',
        grey: 'bg-gray text-white',
        'grey-700': 'bg-gray-700 text-white',
        'grey-600': 'bg-gray-600 text-white',
        'grey-500': 'bg-gray-500 text-white',
        'grey-400': 'bg-gray-400',
        'grey-300': 'bg-gray-300',
        teal: 'bg-teal-100 text-teal-800',
      },

      size: {
        default: 'px-2.5 py-1.5',
        large: 'px-3 py-2 text-sm',
        small: 'px-2 py-1 text-[10px]',
        icon: 'p-1.5',
        number: 'text-[10px] px-1.5 py-1 font-semibold',
      },
    },

    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

/* ================= TYPES ================= */
export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {
  icon?: React.ReactNode;
}

/* ================= COMPONENT ================= */
function Badge({ className, variant, size, icon, children, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant, size }), className)} {...props}>
      {icon && <span className="flex items-center justify-center">{icon}</span>}
      {children}
    </div>
  );
}

export { Badge, badgeVariants };
