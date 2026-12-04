import { cn } from '@/utils/utils';
import * as React from 'react';

export interface TextareaProps extends Omit<
  React.TextareaHTMLAttributes<HTMLTextAreaElement>,
  'value'
> {
  value?: string | null; // fleksibel bisa null
}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, value, ...props }, ref) => {
    return (
      <textarea
        className={cn(
          'shadow-3xl placeholder:text-gray min-h-24 w-full rounded-lg px-3.5 py-3 leading-tight font-medium text-black outline-hidden placeholder:font-medium focus:ring-1 focus:ring-black disabled:cursor-not-allowed disabled:opacity-50',
          className
        )}
        ref={ref}
        value={value ?? ''} // kalau null/undefined jadi ''
        {...props}
      />
    );
  }
);
Textarea.displayName = 'Textarea';

export { Textarea };
