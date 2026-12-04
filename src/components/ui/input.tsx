'use client';
import { cn } from '@/utils/utils';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { EyeIcon, EyeOffIcon } from 'lucide-react';
import * as React from 'react';

const inputVariants = cva(
  'text-sm relative w-full rounded-xl border border-slate-200 bg-white placeholder:text-slate-400 text-slate-900 font-medium px-3.5 py-2.5 shadow-2xs transition-all disabled:pointer-events-none disabled:opacity-40 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none',
  {
    variants: {
      variant: {
        default: '',
        Search:
          'border-slate-200 bg-slate-50/70 py-2 pl-9 pr-3 text-xs placeholder:text-slate-400 focus:bg-white',
        'input-form': 'pr-9 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement>, VariantProps<typeof inputVariants> {
  asChild?: boolean;
  iconLeft?: React.ReactNode;
  iconRight?: React.ReactNode;
  uppercase?: boolean;
  error?: boolean;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      variant,
      type,
      asChild = false,
      iconLeft = null,
      iconRight = null,
      value,
      onChange,
      uppercase = false,
      error = false,
      ...props
    },
    ref
  ) => {
    const Comp = asChild ? Slot : 'input';
    const [fieldType, setFieldType] = React.useState(type);

    const isIconLeft = iconLeft ? 'pl-9' : '';
    const isIconRight = iconRight ? 'pr-9' : '';

    const handleChange: React.ChangeEventHandler<HTMLInputElement> = (e) => {
      if (uppercase) {
        const next = e.target.value?.toUpperCase();
        e.target.value = next;
      }
      onChange?.(e);
    };

    return (
      <div className="relative">
        <Comp
          {...props}
          {...(value !== undefined ? { value } : {})}
          type={fieldType}
          ref={ref}
          onChange={handleChange}
          className={cn(
            inputVariants({ variant }),
            isIconLeft,
            isIconRight,
            uppercase && 'uppercase',
            error && 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20',
            className
          )}
        />

        {iconLeft && (
          <span className="pointer-events-none absolute inset-y-0 left-0 flex w-9 items-center justify-center text-slate-400">
            {iconLeft}
          </span>
        )}

        {iconRight && (
          <span className="pointer-events-none absolute inset-y-0 right-0 flex w-9 items-center justify-center text-slate-400">
            {iconRight}
          </span>
        )}

        {type === 'password' && (
          <button
            type="button"
            tabIndex={-1}
            className="absolute inset-y-0 right-0 flex w-9 items-center justify-center text-slate-400 hover:text-slate-700"
            onClick={() => setFieldType(fieldType === 'password' ? 'text' : 'password')}
          >
            {fieldType === 'password' ? (
              <EyeIcon width={18} height={18} />
            ) : (
              <EyeOffIcon width={18} height={18} />
            )}
          </button>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
export { Input };
