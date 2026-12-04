'use client';

import { payBusinessTripRealization } from '@/api/dinas';
import type { FinancePayRealizationPayload } from '@/api/dinas';

export type PayRealizationFormPayload = {
  advanceId: string;

  amount: number | string;
  payment_method: 'CASH' | 'TRANSFER' | string;
  payment_date: string; // YYYY-MM-DD

  payment_ref?: string | null;
  note?: string | null;

  pay_to?: 'EMPLOYEE' | 'COMPANY' | 'VENDOR' | string;
  pay_to_member_id?: string | null;

  attachments?: File[]; // repeat key "attachments"
};

export function useFinanceRealizationPaymentAction() {
  const payRealization = async (payload: PayRealizationFormPayload) => {
    const body: FinancePayRealizationPayload = {
      amount: payload.amount,
      payment_method: payload.payment_method,
      payment_date: payload.payment_date,
      payment_ref: payload.payment_ref ?? null,
      note: payload.note ?? null,
      pay_to: payload.pay_to ?? 'COMPANY',
      pay_to_member_id: payload.pay_to_member_id ?? null,
      attachments: payload.attachments || [],
    };

    return payBusinessTripRealization(payload.advanceId, body);
  };

  return { payRealization };
}
