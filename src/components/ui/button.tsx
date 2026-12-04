import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import * as React from 'react';

import { cn } from '@/utils/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-1.5 text-xs/4 duration-200 whitespace-nowrap outline-hidden font-semibold text-center px-3 py-2 rounded-xl disabled:pointer-events-none disabled:opacity-40 transition-all active:scale-[0.98] [&>svg]:size-4 [&>svg]:shrink-0',
  {
    variants: {
      variant: {
        default:
          'bg-slate-900 text-white shadow-sm hover:bg-slate-800 ring-1 ring-inset ring-slate-900/10',
        black:
          'bg-slate-900 text-white shadow-sm hover:bg-slate-800 ring-1 ring-inset ring-slate-900/10',
        outline:
          'ring-1 ring-inset ring-emerald-600/30 bg-emerald-50/50 text-emerald-700 hover:bg-emerald-50',
        'outline-black':
          'ring-1 ring-inset ring-slate-300 bg-white shadow-xs text-slate-800 hover:bg-slate-50 hover:border-slate-400',
        'outline-general':
          'ring-1 ring-inset ring-slate-200 bg-white shadow-xs text-slate-700 hover:bg-slate-50',

        destructive: 'bg-rose-600 text-white shadow-sm hover:bg-rose-700',
        'outline-danger':
          'ring-1 ring-inset ring-rose-300 bg-rose-50/50 text-rose-700 hover:bg-rose-50',
        success: 'bg-emerald-600 text-white shadow-sm hover:bg-emerald-700',
        'outline-success':
          'ring-1 ring-inset ring-emerald-300 bg-emerald-50/50 text-emerald-700 hover:bg-emerald-50',

        ghost: 'bg-transparent hover:bg-slate-100 text-slate-700',

        warning: 'bg-amber-500 text-white shadow-sm hover:bg-amber-600',
        'outline-warning':
          'ring-1 ring-inset ring-amber-300 bg-amber-50/50 text-amber-700 hover:bg-amber-50',
      },
      size: {
        default: '',
        small: 'px-2.5 py-1.5 text-[11px]/[14px] rounded-lg',
        large: 'py-2.5 px-4 text-sm',
        extralarge: 'font-semibold [&>svg]:size-[18px] rounded-xl text-sm py-3 px-4',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />
    );
  }
);
Button.displayName = 'Button';

export { Button, buttonVariants };
