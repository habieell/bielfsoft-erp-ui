'use client';

import { useMemo } from 'react';
import useSWR from 'swr';

import axiosInstance, { ApiError, endpoints } from '@/utils/axios';

/* ===================== Types ===================== */

export type FinanceQueueType =
  | 'payment_queue'
  | 'reimbursement_payment_queue'
  | 'realization_payment_queue';

export type FinancePembayaranDetailResponse = {
  status: number;
  message?: string;
  data?: any; // bisa array atau object
  meta?: any;
};

export type UseFinancePembayaranDetailReturn = {
  raw: FinancePembayaranDetailResponse | null;
  data: any | null;

  loading: boolean;
  isValidating: boolean;
  error: any;

  mutate: () => Promise<any>;
};

/* ===================== Helpers ===================== */

function safeText(v: any) {
  return String(v ?? '').trim();
}

function buildKey(type: FinanceQueueType, id: string) {
  const cleanId = safeText(id);
  if (!cleanId) return null;
  return ['finance-pembayaran-detail', `type=${type}`, `id=${cleanId}`].join('|');
}

function pickTripFromResponse(body: FinancePembayaranDetailResponse | null, id: string) {
  if (!body) return null;

  const cleanId = safeText(id);
  const d = body?.data;

  // BE kadang balikin object langsung
  if (d && typeof d === 'object' && !Array.isArray(d)) {
    // kalau object tapi punya data array nested
    if (Array.isArray((d as any)?.data)) {
      const arr = (d as any).data;
      return arr.find((x: any) => safeText(x?.id) === cleanId) ?? arr[0] ?? null;
    }
    return d;
  }

  // umum: data itu array
  if (Array.isArray(d)) {
    return d.find((x: any) => safeText(x?.id) === cleanId) ?? d[0] ?? null;
  }

  // kadang: { data: { data: [] } }
  if (Array.isArray((body as any)?.data?.data)) {
    const arr = (body as any).data.data;
    return arr.find((x: any) => safeText(x?.id) === cleanId) ?? arr[0] ?? null;
  }

  return null;
}

function getStatusFromAny(err: unknown): number | undefined {
  const e = err as any;
  return (e as ApiError)?.status ?? e?.response?.status ?? e?.response?.data?.status ?? undefined;
}

function isHard4xx(err: unknown) {
  const s = getStatusFromAny(err);
  return s === 400 || s === 401 || s === 403 || s === 404;
}

async function fetchFinancePembayaranDetail(
  type: FinanceQueueType,
  id: string
): Promise<FinancePembayaranDetailResponse> {
  const cleanId = safeText(id);
  if (!cleanId) throw new Error('ID tidak valid.');

  // ✅ jangan hardcode url, pakai endpoints
  const url = endpoints.dinas.finance.list; // 'v1/business-trip/finance'

  const { data } = await axiosInstance.get(url, {
    params: { type, id: cleanId },
  });

  return data as FinancePembayaranDetailResponse;
}

/* ===================== Hook ===================== */

export function useFinancePembayaranDetail(
  id?: string,
  type: FinanceQueueType = 'payment_queue'
): UseFinancePembayaranDetailReturn {
  const cleanId = safeText(id);
  const key = buildKey(type, cleanId);

  const swr = useSWR<FinancePembayaranDetailResponse>(
    key,
    () => fetchFinancePembayaranDetail(type, cleanId),
    {
      revalidateOnFocus: false,
      keepPreviousData: true,
      dedupingInterval: 10_000,

      // ✅ STOP infinite retry untuk error forbidden/bad request
      shouldRetryOnError: (err: unknown) => !isHard4xx(err),
      errorRetryCount: 0,
    }
  );

  const raw = swr.data ?? null;

  // ✅ normalize -> selalu single object (trip)
  const data = useMemo(() => pickTripFromResponse(raw, cleanId), [raw, cleanId]);

  const loading = !swr.error && !swr.data;
  const isValidating = !!swr.isValidating;

  return useMemo(
    () => ({
      raw,
      data,
      loading,
      isValidating,
      error: swr.error,
      mutate: async () => swr.mutate(),
    }),
    [raw, data, loading, isValidating, swr]
  );
}

export default useFinancePembayaranDetail;
