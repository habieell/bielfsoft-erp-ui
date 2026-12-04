// ui-hris/src/features/dinas/reimbursement/components/finance/FinanceReimbursementPayCard.tsx
'use client';

import { Loader2, Wallet } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

type Props = {
  approvedTotal: number;
  fmtIDR: (n: number) => string;

  paying: boolean;
  canPay: boolean;
  onPayClick: () => void;

  payMethod: string;
  onChangePayMethod: (v: string) => void;

  payDate: string;
  onChangePayDate: (v: string) => void;

  payRef: string;
  onChangePayRef: (v: string) => void;

  payTo: string;
  onChangePayTo: (v: string) => void;

  payToMemberId: string;
  onChangePayToMemberId: (v: string) => void;

  payNote: string;
  onChangePayNote: (v: string) => void;

  payAttachments: File[];
  onPickFiles: (files: FileList | null) => void;
  onRemoveFile: (idx: number) => void;
};

export default function FinanceReimbursementPayCard(props: Props) {
  const {
    approvedTotal,
    fmtIDR,

    paying,
    canPay,
    onPayClick,

    payMethod,
    onChangePayMethod,
    payDate,
    onChangePayDate,
    payRef,
    onChangePayRef,
    payTo,
    onChangePayTo,
    payToMemberId,
    onChangePayToMemberId,
    payNote,
    onChangePayNote,

    payAttachments,
    onPickFiles,
    onRemoveFile,
  } = props;

  return (
    <Card className="rounded-2xl p-5" data-hide-on-print>
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="text-sm font-semibold text-slate-900">Pay Reimbursement</div>
          <div className="text-xs text-slate-500">Amount otomatis ikut approved.</div>
        </div>

        <Button
          variant="black"
          onClick={onPayClick}
          disabled={!canPay || paying}
          className="rounded-xl"
        >
          {paying ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Wallet className="mr-2 h-4 w-4" />
          )}
          {paying ? 'Memproses…' : 'Pay'}
        </Button>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div>
          <div className="text-xs font-medium text-slate-700">Amount</div>
          <Input value={String(approvedTotal)} disabled className="mt-1 h-11 rounded-xl" />
          <div className="mt-1 text-[11px] text-slate-500">{fmtIDR(approvedTotal)}</div>
        </div>

        <div>
          <div className="text-xs font-medium text-slate-700">Payment Method</div>
          <Input
            value={payMethod}
            onChange={(e) => onChangePayMethod(e.target.value)}
            className="mt-1 h-11 rounded-xl"
            placeholder="TRANSFER / CASH"
          />
        </div>

        <div>
          <div className="text-xs font-medium text-slate-700">Payment Date</div>
          <Input
            type="date"
            value={payDate}
            onChange={(e) => onChangePayDate(e.target.value)}
            className="mt-1 h-11 rounded-xl"
          />
        </div>

        <div>
          <div className="text-xs font-medium text-slate-700">Payment Ref (opsional)</div>
          <Input
            value={payRef}
            onChange={(e) => onChangePayRef(e.target.value)}
            className="mt-1 h-11 rounded-xl"
            placeholder="Nomor referensi transfer"
          />
        </div>

        <div>
          <div className="text-xs font-medium text-slate-700">Pay To</div>
          <Input
            value={payTo}
            onChange={(e) => onChangePayTo(e.target.value)}
            className="mt-1 h-11 rounded-xl"
            placeholder="EMPLOYEE / COMPANY / VENDOR"
          />
        </div>

        <div>
          <div className="text-xs font-medium text-slate-700">Pay To Member ID (opsional)</div>
          <Input
            value={payToMemberId}
            onChange={(e) => onChangePayToMemberId(e.target.value)}
            className="mt-1 h-11 rounded-xl"
            placeholder="UUID member"
          />
        </div>
      </div>

      <div className="mt-3 grid gap-1.5">
        <div className="text-xs font-medium text-slate-700">Catatan payment (opsional)</div>
        <Textarea
          value={payNote}
          onChange={(e) => onChangePayNote(e.target.value)}
          placeholder="Catatan pembayaran..."
          className="min-h-[96px] rounded-xl"
        />
      </div>

      <div className="mt-4">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-sm">
          <span>Tambah Attachment Payment</span>
          <input
            type="file"
            accept="image/*,application/pdf"
            multiple
            className="hidden"
            onChange={(e) => onPickFiles(e.target.files)}
          />
        </label>

        <div className="mt-3 space-y-2">
          {payAttachments.length === 0 ? (
            <div className="rounded-xl border border-dashed p-4 text-sm text-slate-500">
              Belum ada file payment.
            </div>
          ) : (
            payAttachments.map((f, idx) => (
              <div
                key={`${f.name}-${idx}`}
                className="flex items-center justify-between gap-2 rounded-xl border p-3"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium text-slate-900">{f.name}</div>
                  <div className="text-[11px] text-slate-500">{(f.size / 1024).toFixed(1)} KB</div>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onRemoveFile(idx)}
                  className="h-9 rounded-xl px-3 text-xs"
                >
                  Hapus
                </Button>
              </div>
            ))
          )}
        </div>
      </div>
    </Card>
  );
}
