'use client';
import { cn } from '@/utils/utils';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { EyeIcon, EyeOffIcon } from 'lucide-react';
import * as React from 'react';

const inputVariants = cva(
  'text-sm relative w-full shadow-3xl placeholder:text-gray text-black font-medium px-3.5 py-2.5 rounded-lg disabled:pointer-events-none disabled:opacity-30 focus:ring-1 focus:ring-black outline-none',
  {
    variants: {
      variant: {
        default: '',
        Search: 'border border-gray-300 shadow-sm py-1.75 pl-8 pr-2 text-xs placeholder:text-black',
        'input-form':
          'focus:outline-4 pr-9 focus:outline-primary/20 outline-offset-0 focus:ring-1 focus:ring-primary',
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

  /** optional upgrades */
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
        // set value back into the input element so RHF / controlled state can pick it up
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
            uppercase && 'uppercase', // optional visual
            error && 'border border-red-500 focus:ring-red-500', // optional error style
            className
          )}
        />

        {iconLeft && (
          <span className="text-gray pointer-events-none absolute inset-y-0 left-0 flex w-9 items-center justify-center">
            {iconLeft}
          </span>
        )}

        {iconRight && (
          <span className="text-gray pointer-events-none absolute inset-y-0 right-0 flex w-9 items-center justify-center">
            {iconRight}
          </span>
        )}

        {type === 'password' && (
          <button
            type="button"
            tabIndex={-1}
            className="absolute inset-y-0 right-0 flex w-9 items-center justify-center"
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
