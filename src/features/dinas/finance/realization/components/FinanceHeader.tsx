'use client';

import { Button } from '@/components/ui/button';
import { RefreshCw, ArrowLeft, Printer } from 'lucide-react';

type Props = {
  title: string;
  subtitle?: string;
  statusLabel?: string;
  statusClassName?: string;

  onBack?: () => void;
  onRefresh?: () => void;
  onPrint?: () => void;

  disableRefresh?: boolean;
  disablePrint?: boolean;
  isRefreshing?: boolean;
};

export default function FinanceHeader({
  title,
  subtitle,
  statusLabel,
  statusClassName,

  onBack,
  onRefresh,
  onPrint,

  disableRefresh,
  disablePrint,
  isRefreshing,
}: Props) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg font-semibold text-slate-900 sm:text-xl">{title}</h1>
            {statusLabel ? (
              <span className={statusClassName || 'rounded-full bg-slate-100 px-2.5 py-1 text-xs'}>
                {statusLabel}
              </span>
            ) : null}
          </div>

          {subtitle ? <p className="mt-1 text-sm break-words text-slate-600">{subtitle}</p> : null}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Button variant="outline" size="small" onClick={onBack} type="button">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>

          <Button
            variant="outline"
            size="small"
            onClick={onRefresh}
            disabled={!!disableRefresh}
            type="button"
          >
            <RefreshCw className={`mr-2 h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>

          <Button
            variant="outline"
            size="small"
            onClick={onPrint}
            disabled={!!disablePrint}
            type="button"
          >
            <Printer className="mr-2 h-4 w-4" />
            Print
          </Button>
        </div>
      </div>
    </div>
  );
}
