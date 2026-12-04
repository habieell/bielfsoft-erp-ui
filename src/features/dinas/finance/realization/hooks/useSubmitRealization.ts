'use client';

import { useState } from 'react';
import axiosInstance from '@/utils/axios';

export type SubmitRealizationItem = {
  advance_item_id: string;
  realized_amount: number;
};

export type SubmitRealizationPayload = {
  advanceId: string;
  items: SubmitRealizationItem[];
  note?: string;
  attachments?: File[];
};

function safeText(v: any) {
  return String(v ?? '').trim();
}

export function useSubmitRealization() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<any>(null);
  const [success, setSuccess] = useState<string>('');

  const submitRealization = async (payload: SubmitRealizationPayload) => {
    setLoading(true);
    setError(null);
    setSuccess('');

    try {
      const advanceId = safeText(payload.advanceId);
      if (!advanceId) throw new Error('advanceId wajib diisi');

      const fd = new FormData();

      (payload.items || []).forEach((it, idx) => {
        fd.append(`items[${idx}].advance_item_id`, safeText(it.advance_item_id));
        fd.append(`items[${idx}].realized_amount`, String(Number(it.realized_amount || 0)));
      });

      if (safeText(payload.note)) fd.append('note', safeText(payload.note));

      (payload.attachments || []).forEach((f) => {
        fd.append('attachments', f);
      });

      const { data } = await axiosInstance.post(
        `/v1/business-trip/finance/advance/${advanceId}/realization`,
        fd,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      );

      setSuccess('OK');
      return data;
    } catch (e: any) {
      setError(e);
      throw e;
    } finally {
      setLoading(false);
    }
  };

  return { loading, error, success, submitRealization };
}

export default useSubmitRealization;
