// ui-hris/src/features/dinas/finance/pengajuan/components/FinanceCashAdvanceCard.tsx
'use client';

import * as React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { formatIDR } from '@/utils/format';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

/* ===================== Types ===================== */

type AdvanceItem = {
  id: string;
  label?: string | null;
  amount?: number | string | null; // requested
  approved_amount?: number | string | null;
  realized_amount?: number | string | null;
};

export type FinanceCashAdvanceCardProps = {
  advanceExists: boolean;

  advanceStatusLabel: string;
  advanceStatusClassName?: string;

  requestedAmount?: number | string | null;
  approvedAmount?: number | string | null;
  realizedAmount?: number | string | null;

  advanceItems?: AdvanceItem[];

  // input state (khusus approve)
  approvedInput: Record<string, string>;
  onChangeApprovedInput: (itemId: string, value: string) => void;

  money: (v: any) => string;
  safeText: (v: any) => string;

  canApproveAdvance: boolean;
  canPayAdvance: boolean;
  canSubmitRealization: boolean;
  canPayRealization: boolean;

  disabled?: boolean;

  onApprove: () => void;
  onPayAdvance: () => void;
  onSubmitRealization: () => void;
  onPayRealization: () => void;
};

/* ===================== Helpers ===================== */

function n(v: any) {
  const x = Number(v);
  return Number.isFinite(x) ? x : 0;
}

/** input numeric -> string digits only */
function digitsOnly(v: any) {
  return String(v ?? '').replace(/[^\d]/g, '');
}

/* ===================== Component ===================== */

export default function FinanceCashAdvanceCard(props: FinanceCashAdvanceCardProps) {
  const {
    advanceExists,
    advanceStatusLabel,
    advanceStatusClassName,

    requestedAmount,
    approvedAmount,
    realizedAmount,

    advanceItems = [],

    approvedInput,
    onChangeApprovedInput,

    money,
    safeText,

    canApproveAdvance,
    canPayAdvance,
    canSubmitRealization,
    canPayRealization,

    disabled = false,

    onApprove,
    onPayAdvance,
    onSubmitRealization,
    onPayRealization,
  } = props;

  // pembayaran page = read-only item, approve page = editable
  const isReadOnlyItems = !canApproveAdvance;

  return (
    <Card className="border-slate-200 p-4 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-sm font-semibold text-slate-900">Cash Advance</div>
          <div className="text-xs text-slate-500">Approve / Pay / Realization</div>
        </div>

        <div className={advanceStatusClassName || 'text-xs font-semibold text-slate-700'}>
          {safeText(advanceStatusLabel)}
        </div>
      </div>

      {!advanceExists ? (
        <div className="mt-4 text-sm text-slate-600">Tidak ada cash advance.</div>
      ) : (
        <>
          <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
            <div className="text-slate-600">Requested</div>
            <div className="text-right font-medium">Rp {money(requestedAmount)}</div>

            <div className="text-slate-600">Approved</div>
            <div className="text-right font-medium">Rp {money(approvedAmount)}</div>

            <div className="text-slate-600">Realized</div>
            <div className="text-right font-medium">Rp {money(realizedAmount)}</div>
          </div>

          {/* Items */}
          {advanceItems.length > 0 && (
            <div className="mt-4 rounded-xl border border-slate-200 p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="text-sm font-semibold text-slate-900">Items</div>
              </div>

              <div className="space-y-3">
                {advanceItems.map((it) => {
                  const id = safeText(it?.id);
                  const label = safeText(it?.label) || '-';

                  const req = n(it?.amount);
                  const appr = n(it?.approved_amount);

                  const editableValue = approvedInput[id] ?? String(appr || 0);

                  return (
                    <div key={id} className="rounded-xl border border-slate-200 p-3">
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0">
                          <div className="text-base font-semibold text-slate-900">{label}</div>

                          <div className="mt-1 text-sm text-slate-700">
                            Requested: <span className="font-medium">Rp {money(req)}</span>
                          </div>
                        </div>

                        {isReadOnlyItems ? (
                          <div className="text-right">
                            <div className="text-xs text-slate-500">Approved</div>
                            <div className="mt-1 text-lg font-semibold text-slate-900">
                              Rp {money(appr)}
                            </div>
                          </div>
                        ) : (
                          <div className="w-full sm:w-[220px]">
                            <div className="text-xs text-slate-500">Approved</div>
                            <Input
                              value={formatIDR(editableValue)}
                              onChange={(e) =>
                                onChangeApprovedInput(id, digitsOnly(e.target.value))
                              }
                              inputMode="numeric"
                              placeholder="Rp 0"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="mt-4 flex flex-wrap gap-2">
            <Button disabled={disabled || !canApproveAdvance} variant="black" onClick={onApprove}>
              <CheckCircle2 className="h-4 w-4" />
              Approve
            </Button>

            <Button
              disabled={disabled || !canPayAdvance}
              variant="outline-general"
              onClick={onPayAdvance}
            >
              Pay Advance
            </Button>

            <Button
              disabled={disabled || !canSubmitRealization}
              variant="outline-general"
              onClick={onSubmitRealization}
            >
              Submit Realization
            </Button>

            <Button
              disabled={disabled || !canPayRealization}
              variant="outline-general"
              onClick={onPayRealization}
            >
              Pay Realization
            </Button>
          </div>
        </>
      )}
    </Card>
  );
}
