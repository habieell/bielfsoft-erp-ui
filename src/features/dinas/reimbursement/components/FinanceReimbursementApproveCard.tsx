// ui-hris/src/features/dinas/reimbursement/components/finance/FinanceReimbursementApproveCard.tsx
'use client';

import { Loader2, Save } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

type ItemRow = {
  key: string;
  label: string;
  requested: number;
  approvedCurrent: number;
};

type Props = {
  items: ItemRow[];
  approveNote: string;
  onChangeNote: (v: string) => void;

  onChangeApproved: (itemKey: string, v: string) => void;

  approving: boolean;
  canApprove: boolean;

  onApproveClick: () => void;

  fmtIDR: (n: number) => string;
};

export default function FinanceReimbursementApproveCard(props: Props) {
  const {
    items,
    approveNote,
    onChangeNote,
    onChangeApproved,
    approving,
    canApprove,
    onApproveClick,
    fmtIDR,
  } = props;

  return (
    <Card className="rounded-2xl p-5" data-hide-on-print>
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="text-sm font-semibold text-slate-900">Approve Reimbursement</div>
          <div className="text-xs text-slate-500">Isi approved amount per item (opsional).</div>
        </div>

        <Button
          variant="black"
          onClick={onApproveClick}
          disabled={!canApprove || approving}
          className="rounded-xl"
        >
          {approving ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Save className="mr-2 h-4 w-4" />
          )}
          {approving ? 'Menyimpan…' : 'Approve'}
        </Button>
      </div>

      <div className="mt-4 space-y-3">
        {items.length === 0 ? (
          <div className="rounded-xl border border-dashed p-4 text-sm text-slate-500">
            Tidak ada item.
          </div>
        ) : (
          items.map((it) => (
            <div key={it.key} className="rounded-2xl border bg-white p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium text-slate-900">{it.label}</div>
                  <div className="mt-1 text-xs text-slate-500">
                    Requested: <span className="font-semibold">{fmtIDR(it.requested)}</span>
                  </div>
                </div>

                <div className="w-full sm:w-[240px]">
                  <div className="text-xs font-medium text-slate-700">Approved Amount</div>
                  <Input
                    type="text"
                    inputMode="numeric"
                    className="mt-1 h-11 rounded-xl"
                    value={String(it.approvedCurrent)}
                    onChange={(e) => onChangeApproved(it.key, e.target.value)}
                    placeholder="0"
                  />
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="mt-4 grid gap-1.5">
        <div className="text-xs font-medium text-slate-700">Catatan finance (opsional)</div>
        <Textarea
          value={approveNote}
          onChange={(e) => onChangeNote(e.target.value)}
          placeholder="Catatan approval..."
          className="min-h-[96px] rounded-xl"
        />
      </div>
    </Card>
  );
}
