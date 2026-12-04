// ui-hris/src/features/dinas/finance/realization/hooks/useFinanceRealization.ts

'use client';

import useSWR from 'swr';
import axiosInstance from '@/utils/axios';

/* ===================== Types (loose) ===================== */

export type FinanceRealizationListItem = any;

export type FinanceRealizationListResponse = {
  status?: number;
  message?: string;
  data?: any;
  meta?: any;
};

type Params = {
  page?: number;
  perPage?: number;
  search?: string;
  sort?: string;
  order?: 'asc' | 'desc';
  fromDate?: string; // optional kalau BE support
  toDate?: string; // optional kalau BE support
};

/* ===================== Helpers ===================== */

function safeText(v: any) {
  return String(v ?? '').trim();
}

function buildQuery(params?: Params) {
  const p = params || {};

  const q: Record<string, any> = {
    // ini yang bikin Postman kamu sukses
    type: 'realization_queue',

    page: p.page ?? 1,
    per_page: p.perPage ?? 10,

    // default sesuai postman
    sort: safeText(p.sort) || 'created_at',
    order: (safeText(p.order) as any) || 'desc',
  };

  if (safeText(p.search)) q.search = safeText(p.search);

  // kalau BE pakai from_date / to_date (di screenshot postman kamu ada)
  if (safeText((p as any).fromDate)) q.from_date = safeText((p as any).fromDate);
  if (safeText((p as any).toDate)) q.to_date = safeText((p as any).toDate);

  return q;
}

function pickItems(raw: any): any[] {
  if (!raw) return [];

  // paling sesuai response Postman: { status, message, data: [...] }
  if (Array.isArray(raw?.data)) return raw.data;

  // variasi lain yang kadang muncul
  if (Array.isArray(raw?.data?.data)) return raw.data.data;
  if (Array.isArray(raw?.items)) return raw.items;
  if (Array.isArray(raw?.data?.items)) return raw.data.items;

  return [];
}

function pickMeta(raw: any): any | null {
  if (!raw) return null;
  return raw?.meta ?? raw?.data?.meta ?? raw?.pagination ?? raw?.data?.pagination ?? null;
}

/* ===================== Hook ===================== */

export function useFinanceRealization(params?: Params) {
  const swr = useSWR(
    [
      // ✅ endpoint list yang benar
      '/v1/business-trip/finance',
      params?.page ?? 1,
      params?.perPage ?? 10,
      params?.search ?? '',
      params?.sort ?? 'created_at',
      params?.order ?? 'desc',
      (params as any)?.fromDate ?? '',
      (params as any)?.toDate ?? '',
    ],
    async ([url]) => {
      const { data } = await axiosInstance.get(url, { params: buildQuery(params) });
      return data as FinanceRealizationListResponse;
    },
    {
      revalidateOnFocus: false,
      keepPreviousData: true,
    }
  );

  const raw = swr.data;

  return {
    data: raw,
    items: pickItems(raw) as FinanceRealizationListItem[],
    meta: pickMeta(raw),
    loading: !swr.data && !swr.error,
    error: swr.error,
    mutate: swr.mutate,
    isValidating: swr.isValidating,
  };
}

export default useFinanceRealization;
