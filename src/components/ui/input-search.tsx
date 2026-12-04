import * as React from 'react';

import { cn } from '@/utils/utils';
import { Search } from 'lucide-react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {}

const InputSearch = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <div className="relative min-w-[204px]">
        <input
          type={type}
          className={cn(
            'w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pr-3 pl-9 text-xs font-medium text-slate-900 shadow-2xs outline-hidden transition-all placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 disabled:pointer-events-none disabled:opacity-40',
            className
          )}
          ref={ref}
          {...props}
        />
        <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 shrink-0 -translate-y-1/2 text-slate-400" />
      </div>
    );
  }
);
InputSearch.displayName = 'InputSearch';

export { InputSearch };
