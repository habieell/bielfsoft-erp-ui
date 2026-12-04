// ui-hris/src/features/dinas/finance/realization/hooks/useFinanceRealizationAction.ts
'use client';

import { useCallback, useState } from 'react';
import axiosInstance from '@/utils/axios';

/* ===================== Types ===================== */

export type SubmitRealizationItem = {
  id: string; // advance item id
  realized_amount: number;
};

export type SubmitRealizationPayload = {
  requestId: string; // trip request id
  advanceId?: string; // optional (kalau BE minta)
  note?: string;
  items: SubmitRealizationItem[];
  attachments?: File[];
};

export type SubmitRealizationResult = any;

/* ===================== Helpers ===================== */

function safeText(v: any) {
  return String(v ?? '').trim();
}

function toNum(v: any) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

export function useFinanceRealizationAction() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<any>(null);
  const [success, setSuccess] = useState<string>('');

  const submitRealization = useCallback(async (payload: SubmitRealizationPayload) => {
    const requestId = safeText(payload?.requestId);
    if (!requestId) throw new Error('requestId is required');

    const items = Array.isArray(payload?.items) ? payload.items : [];
    if (items.length === 0) throw new Error('items is required');

    const form = new FormData();

    if (safeText(payload?.note)) form.append('note', safeText(payload.note));
    if (safeText(payload?.advanceId)) form.append('advance_id', safeText(payload.advanceId));

    items.forEach((it, idx) => {
      form.append(`items[${idx}][id]`, safeText(it?.id));
      form.append(`items[${idx}][realized_amount]`, String(toNum(it?.realized_amount)));
    });

    const files = Array.isArray(payload?.attachments) ? payload.attachments : [];
    files.forEach((f) => {
      if (f) form.append('attachments', f);
    });

    setLoading(true);
    setError(null);
    setSuccess('');

    try {
      const { data } = await axiosInstance.post(
        `/v1/business-trip/finance/realization/${encodeURIComponent(requestId)}/submit`,
        form,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      );

      setLoading(false);
      setSuccess(safeText(data?.message) || 'Berhasil submit realisasi');
      return data as SubmitRealizationResult;
    } catch (e: any) {
      setLoading(false);
      setError(e);
      throw e;
    }
  }, []);

  return {
    loading,
    error,
    success,
    submitRealization,
  };
}

export default useFinanceRealizationAction;
