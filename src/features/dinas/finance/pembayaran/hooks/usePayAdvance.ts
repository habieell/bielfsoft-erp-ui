// ui-hris/src/features/dinas/finance/pembayaran/hooks/usePayAdvance.ts
'use client';

import { useMemo, useState } from 'react';
import axiosInstance from '@/utils/axios';

/* ===================== Types ===================== */

export type PayTo = 'EMPLOYEE' | 'COMPANY';
export type PaymentMethod = 'CASH' | 'TRANSFER';

export type PayAdvancePayload = {
  advanceId: string;
  amount: number | string;
  payment_method: PaymentMethod;
  payment_date: string;
  payment_ref?: string;
  note?: string;
  pay_to: PayTo;
  pay_to_member_id?: string;
  attachments?: File[];
};

export type PayAdvanceResponse = {
  status: number;
  message?: string;
  data?: any;
};

/* ===================== Helpers ===================== */

function safeText(v: any) {
  return String(v ?? '').trim();
}

function toStr(v: any) {
  return safeText(v);
}

function toAmountString(v: number | string) {
  if (typeof v === 'number') return String(v);
  return safeText(v);
}

/* ===================== API ===================== */

export async function postPayAdvance(payload: PayAdvancePayload): Promise<PayAdvanceResponse> {
  const advanceId = safeText(payload.advanceId);
  if (!advanceId) throw new Error('advanceId wajib diisi.');

  const form = new FormData();

  // wajib (sesuai Postman)
  form.append('amount', toAmountString(payload.amount));
  form.append('payment_method', toStr(payload.payment_method));
  form.append('payment_date', toStr(payload.payment_date));
  form.append('pay_to', toStr(payload.pay_to));

  // optional
  if (payload.payment_ref) form.append('payment_ref', toStr(payload.payment_ref));
  if (payload.note) form.append('note', toStr(payload.note));
  if (payload.pay_to_member_id) form.append('pay_to_member_id', toStr(payload.pay_to_member_id));

  // attachments (1..n) key: attachments
  const files = Array.isArray(payload.attachments) ? payload.attachments.filter(Boolean) : [];
  for (const f of files) form.append('attachments', f);

  const { data } = await axiosInstance.post(
    `/v1/business-trip/finance/advance/${encodeURIComponent(advanceId)}/pay`,
    form,
    { headers: { 'Content-Type': 'multipart/form-data' } }
  );

  return data as PayAdvanceResponse;
}

/* ===================== Hook Mutation ===================== */

export type UsePayAdvanceReturn = {
  payAdvance: (payload: PayAdvancePayload) => Promise<PayAdvanceResponse>;
  paying: boolean;
  error: any;
  last: PayAdvanceResponse | null;
  reset: () => void;
};

export function usePayAdvance(): UsePayAdvanceReturn {
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState<any>(null);
  const [last, setLast] = useState<PayAdvanceResponse | null>(null);

  async function payAdvance(payload: PayAdvancePayload) {
    try {
      setPaying(true);
      setError(null);
      const res = await postPayAdvance(payload);
      setLast(res);
      return res;
    } catch (e: any) {
      setError(e);
      throw e;
    } finally {
      setPaying(false);
    }
  }

  const reset = () => {
    setPaying(false);
    setError(null);
    setLast(null);
  };

  return useMemo(
    () => ({
      payAdvance,
      paying,
      error,
      last,
      reset,
    }),
    [paying, error, last]
  );
}

export default usePayAdvance;
