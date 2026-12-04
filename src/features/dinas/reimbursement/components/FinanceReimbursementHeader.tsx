// ui-hris/src/features/dinas/reimbursement/components/finance/FinanceReimbursementHeader.tsx
'use client';

import { ArrowLeft, RefreshCw, Printer } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

type Props = {
  title: string;
  subtitle?: string;
  statusLabel?: string;
  statusClassName?: string;

  onBack: () => void;
  onRefresh: () => void;
  onPrint?: () => void;

  disableRefresh?: boolean;
  disablePrint?: boolean;
  isRefreshing?: boolean;
};

export default function FinanceReimbursementHeader(props: Props) {
  const {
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
  } = props;

  return (
    <Card className="rounded-2xl p-4 sm:p-5" data-hide-on-print>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-base font-semibold text-slate-900">{title}</div>
          {subtitle ? <div className="mt-1 text-xs text-slate-500">{subtitle}</div> : null}

          {statusLabel ? (
            <div className="mt-2">
              <span
                className={
                  statusClassName || 'inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs'
                }
              >
                {statusLabel}
              </span>
            </div>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={onBack} className="h-10 rounded-xl">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Kembali
          </Button>

          <Button
            variant="outline"
            onClick={onRefresh}
            disabled={disableRefresh}
            className="h-10 rounded-xl"
          >
            <RefreshCw className={`mr-2 h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>

          {onPrint ? (
            <Button
              variant="black"
              onClick={onPrint}
              disabled={disablePrint}
              className="h-10 rounded-xl"
            >
              <Printer className="mr-2 h-4 w-4" />
              Print
            </Button>
          ) : null}
        </div>
      </div>
    </Card>
  );
}
