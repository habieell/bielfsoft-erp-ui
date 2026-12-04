import { cn } from '@/utils/utils';
import * as React from 'react';

export interface TextareaProps extends Omit<
  React.TextareaHTMLAttributes<HTMLTextAreaElement>,
  'value'
> {
  value?: string | null;
}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, value, ...props }, ref) => {
    return (
      <textarea
        className={cn(
          'min-h-24 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm leading-relaxed font-medium text-slate-900 shadow-2xs outline-hidden transition-all placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-50',
          className
        )}
        ref={ref}
        value={value ?? ''}
        {...props}
      />
    );
  }
);
Textarea.displayName = 'Textarea';

export { Textarea };
