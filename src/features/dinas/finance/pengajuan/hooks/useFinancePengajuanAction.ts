// ui-hris/src/features/dinas/finance/pengajuan/hooks/useFinancePengajuanAction.tsa

'use client';

import { useCallback, useMemo, useState } from 'react';

import {
  approveBusinessTripAdvance,
  payBusinessTripAdvance,
  submitBusinessTripRealization,
  payBusinessTripRealization,
  approveBusinessTripReimbursement,
  payBusinessTripReimbursement,
  type FinanceApproveAdvancePayload,
  type FinancePayAdvancePayload,
  type FinanceRealizationPayload,
  type FinancePayRealizationPayload,
  type FinanceApproveReimbursementPayload,
  type FinancePayReimbursementPayload,
} from '@/api/dinas';

type ActionState = {
  loading: boolean;
  error: string | null;
  success: string | null;
};

function safeText(v: any) {
  return String(v ?? '').trim();
}

function toErrMessage(e: any) {
  return e?.response?.data?.message || e?.response?.data?.error || e?.message || 'Unknown error';
}

export function useFinancePengajuanAction() {
  const [state, setState] = useState<ActionState>({
    loading: false,
    error: null,
    success: null,
  });

  const reset = useCallback(() => {
    setState({ loading: false, error: null, success: null });
  }, []);

  const setLoading = (loading: boolean) => setState((s) => ({ ...s, loading }));
  const setError = (error: string | null) =>
    setState((s) => ({ ...s, error, success: null, loading: false }));
  const setSuccess = (success: string | null) =>
    setState((s) => ({ ...s, success, error: null, loading: false }));

  // APPROVE ADVANCE (JSON) - items WAJIB sesuai tipe kamu
  const approveAdvance = useCallback(
    async (advanceId: string, payload: FinanceApproveAdvancePayload) => {
      reset();
      setLoading(true);
      try {
        const res = await approveBusinessTripAdvance(advanceId, payload);
        setSuccess('Advance berhasil di-approve.');
        return res;
      } catch (e: any) {
        setError(safeText(toErrMessage(e)));
        throw e;
      }
    },
    [reset]
  );

  // PAY ADVANCE (multipart via api/dinas.ts)
  const payAdvance = useCallback(
    async (advanceId: string, payload: FinancePayAdvancePayload) => {
      reset();
      setLoading(true);
      try {
        const res = await payBusinessTripAdvance(advanceId, payload);
        setSuccess('Advance berhasil dibayar.');
        return res;
      } catch (e: any) {
        setError(safeText(toErrMessage(e)));
        throw e;
      }
    },
    [reset]
  );

  // SUBMIT REALIZATION (multipart via api/dinas.ts) - payload items WAJIB
  const submitRealization = useCallback(
    async (advanceId: string, payload: FinanceRealizationPayload) => {
      reset();
      setLoading(true);
      try {
        const res = await submitBusinessTripRealization(advanceId, payload);
        setSuccess('Realisasi berhasil dikirim.');
        return res;
      } catch (e: any) {
        setError(safeText(toErrMessage(e)));
        throw e;
      }
    },
    [reset]
  );

  // PAY REALIZATION (multipart via api/dinas.ts)
  const payRealization = useCallback(
    async (advanceId: string, payload: FinancePayRealizationPayload) => {
      reset();
      setLoading(true);
      try {
        const res = await payBusinessTripRealization(advanceId, payload);
        setSuccess('Pembayaran realisasi berhasil.');
        return res;
      } catch (e: any) {
        setError(safeText(toErrMessage(e)));
        throw e;
      }
    },
    [reset]
  );

  // APPROVE REIMBURSEMENT (JSON) - items WAJIB
  const approveReimbursement = useCallback(
    async (tripId: string, payload: FinanceApproveReimbursementPayload) => {
      reset();
      setLoading(true);
      try {
        const res = await approveBusinessTripReimbursement(tripId, payload);
        setSuccess('Reimbursement berhasil di-approve.');
        return res;
      } catch (e: any) {
        setError(safeText(toErrMessage(e)));
        throw e;
      }
    },
    [reset]
  );

  // PAY REIMBURSEMENT (multipart via api/dinas.ts)
  const payReimbursement = useCallback(
    async (tripId: string, payload: FinancePayReimbursementPayload) => {
      reset();
      setLoading(true);
      try {
        const res = await payBusinessTripReimbursement(tripId, payload);
        setSuccess('Reimbursement berhasil dibayar.');
        return res;
      } catch (e: any) {
        setError(safeText(toErrMessage(e)));
        throw e;
      }
    },
    [reset]
  );

  return useMemo(
    () => ({
      ...state,
      reset,
      approveAdvance,
      payAdvance,
      submitRealization,
      payRealization,
      approveReimbursement,
      payReimbursement,
    }),
    [
      state,
      reset,
      approveAdvance,
      payAdvance,
      submitRealization,
      payRealization,
      approveReimbursement,
      payReimbursement,
    ]
  );
}
