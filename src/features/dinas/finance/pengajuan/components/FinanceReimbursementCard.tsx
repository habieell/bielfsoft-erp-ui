'use client';

import { CheckCircle2, HandCoins } from 'lucide-react';

import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

type Props = {
  reimbursementExists: boolean;
  reimbursementStatusLabel: string;
  reimbursementStatusClassName: string;

  reimbursementItems?: any[];

  money: (v: any) => string;
  safeText: (v: any) => string;

  canApproveReimbursement: boolean;
  canPayReimbursement: boolean;
  disabled?: boolean;

  onApprove: () => void;
  onPay: () => void;
};

export default function FinanceReimbursementCard({
  reimbursementExists,
  reimbursementStatusLabel,
  reimbursementStatusClassName,

  reimbursementItems = [],

  money,
  safeText,

  canApproveReimbursement,
  canPayReimbursement,
  disabled,

  onApprove,
  onPay,
}: Props) {
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between">
        <div className="space-y-0.5">
          <div className="text-sm font-semibold">Reimbursement</div>
          <div className="text-xs text-slate-600">Approve & Payment</div>
        </div>
        <span className={reimbursementStatusClassName}>{reimbursementStatusLabel}</span>
      </div>

      {reimbursementExists ? (
        <div className="mt-3 space-y-2 text-sm">
          <div className="text-xs text-slate-500">Items</div>

          <div className="space-y-2">
            {reimbursementItems.map((it: any) => (
              <div
                key={safeText(it?.id || it?.expense_id || it?.label)}
                className="flex items-center justify-between rounded-lg border border-slate-200 bg-white p-2"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium text-slate-900">
                    {safeText(it?.label) || '-'}
                  </div>
                  <div className="text-xs text-slate-500">
                    ID: {safeText(it?.id || it?.expense_id) || '-'}
                  </div>
                </div>

                <div className="text-sm font-semibold">Rp {money(it?.amount)}</div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="mt-3 text-sm text-slate-600">Belum ada reimbursement.</div>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <Button
          type="button"
          variant="black"
          size="small"
          className="gap-2"
          disabled={!canApproveReimbursement || !!disabled}
          onClick={onApprove}
        >
          <CheckCircle2 className="h-4 w-4" /> Approve
        </Button>

        <Button
          type="button"
          variant="outline"
          size="small"
          className="gap-2"
          disabled={!canPayReimbursement || !!disabled}
          onClick={onPay}
        >
          <HandCoins className="h-4 w-4" /> Pay
        </Button>
      </div>
    </Card>
  );
}
