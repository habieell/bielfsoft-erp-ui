'use client';

import { useCallback, useState } from 'react';
import axiosInstance, { endpoints } from '@/utils/axios';
import type { PayTo } from './usePayReimbursementQueue';

export type PayReimbursementPayload = {
  kind: 'REIMBURSEMENT';
  amount: number;
  payment_method: string;
  payment_date: string;
  payment_ref?: string;
  note?: string;
  pay_to: PayTo;
  pay_to_member_id?: string;
  attachments?: File | null;
};

type ActionState<T> = {
  loading: boolean;
  success: boolean;
  error: string | null;
  data: T | null;
};

export function usePayReimbursementAction<TResponse = any>(requestId: string) {
  const [state, setState] = useState<ActionState<TResponse>>({
    loading: false,
    success: false,
    error: null,
    data: null,
  });

  const reset = useCallback(() => {
    setState({ loading: false, success: false, error: null, data: null });
  }, []);

  const pay = useCallback(
    async (payload: PayReimbursementPayload) => {
      setState((s) => ({ ...s, loading: true, success: false, error: null }));

      try {
        // --- validate minimal ---
        if (!payload.amount || Number.isNaN(payload.amount)) {
          throw new Error('amount wajib diisi');
        }
        if (!payload.payment_method) {
          throw new Error('payment_method wajib diisi');
        }
        if (!payload.payment_date) {
          throw new Error('payment_date wajib diisi');
        }
        if (!payload.pay_to) {
          throw new Error('pay_to wajib diisi');
        }
        if (payload.pay_to === 'EMPLOYEE' && !payload.pay_to_member_id) {
          throw new Error('pay_to_member_id wajib diisi ketika pay_to=EMPLOYEE');
        }

        const fd = new FormData();
        fd.set('kind', payload.kind);
        fd.set('amount', String(payload.amount));
        fd.set('payment_method', payload.payment_method);
        fd.set('payment_date', payload.payment_date);

        if (payload.payment_ref) fd.set('payment_ref', payload.payment_ref);
        if (payload.note) fd.set('note', payload.note);

        fd.set('pay_to', payload.pay_to);

        if (payload.pay_to === 'EMPLOYEE' && payload.pay_to_member_id) {
          fd.set('pay_to_member_id', payload.pay_to_member_id);
        }

        if (payload.attachments) {
          fd.append('attachments', payload.attachments);
        }

        // ✅ endpoint yang lu sebut: /v1/business-trip/finance/:id/payment (id=request_id)
        const url = endpoints.dinas.finance.reimbursementPayment(requestId);

        const res = await axiosInstance.post(url, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });

        setState({ loading: false, success: true, error: null, data: res.data as TResponse });
        return res.data as TResponse;
      } catch (e: any) {
        const msg = e?.message ? String(e.message) : 'Terjadi kesalahan';
        setState({ loading: false, success: false, error: msg, data: null });
        throw e;
      }
    },
    [requestId]
  );

  return {
    submit: pay,
    pay,
    reset,
    loading: state.loading,
    success: state.success,
    error: state.error,
    data: state.data,
  };
}
