// ui-hris/src/features/dinas/finance/pembayaran/hooks/useNeedToPayment.ts
'use client';

import { useMemo } from 'react';
import useSWR from 'swr';
import axiosInstance from '@/utils/axios';

/* ===================== Types ===================== */

export type PaginationMeta = {
  page: number;
  per_page: number;
  total: number;
  total_pages: number;
  has_next: boolean;
  has_prev: boolean;
};

export type NeedToPaymentItem = {
  id: string;
  kind: string;
  type_id: string;
  requester_id: string;
  pic_user_id?: string;

  start_date?: string;
  end_date?: string;

  start_time?: string;
  end_time?: string;

  minutes?: number;
  note?: string;

  status?: string;
  is_canceled?: boolean;
  cancel_reason?: any;

  requester?: {
    id: string;
    auth_id?: string;
    nip?: string;
    first_name?: string;
    last_name?: string;
    full_name?: string;
  };

  type_info?: {
    id: string;
    kind?: string;
    code?: string;
    name?: string;
  };

  approvals?: any[];
  attachments?: any[];
  members?: any[];

  trip_detail?: any;
  trip_costs?: any;

  trip_advances?: any[];

  trip_expenses?: any[];
  trip_reimbursement?: any;
  trip_finance_payments?: any[];
  trip_report?: any;
  trip_proofs?: any;

  created_at?: string;
  updated_at?: string;
};

export type NeedToPaymentResponse = {
  status: number;
  message?: string;
  data: NeedToPaymentItem[];
  meta?: PaginationMeta;
};

export type NeedToPaymentQuery = {
  page?: number;
  per_page?: number;
  sort?: string;
  order?: 'asc' | 'desc';
};

function safeNum(v: any, fallback: number) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function safeText(v: any) {
  return String(v ?? '').trim();
}

function normalizeOrder(v: any): 'asc' | 'desc' {
  return safeText(v).toLowerCase() === 'asc' ? 'asc' : 'desc';
}

function buildKey(q: NeedToPaymentQuery) {
  const page = safeNum(q.page, 1);
  const perPage = safeNum(q.per_page, 10);
  const sort = safeText(q.sort) || 'created_at';
  const order = normalizeOrder(q.order);

  // sesuai Postman: type=payment_queue
  return [
    'finance-need-to-payment',
    'type=payment_queue',
    `page=${page}`,
    `per_page=${perPage}`,
    `sort=${sort}`,
    `order=${order}`,
  ].join('|');
}

async function fetchNeedToPayment(q: NeedToPaymentQuery): Promise<NeedToPaymentResponse> {
  const page = safeNum(q.page, 1);
  const per_page = safeNum(q.per_page, 10);
  const sort = safeText(q.sort) || 'created_at';
  const order = normalizeOrder(q.order);

  const { data } = await axiosInstance.get('/v1/business-trip/finance', {
    params: {
      type: 'payment_queue',
      page,
      per_page,
      sort,
      order,
    },
  });

  return data as NeedToPaymentResponse;
}

/* ===================== Hook ===================== */

export type UseNeedToPaymentReturn = {
  data: NeedToPaymentResponse | null;

  items: NeedToPaymentItem[];
  meta: PaginationMeta;

  loading: boolean;
  isValidating: boolean;
  error: any;

  mutate: () => Promise<any>;
};

export function useNeedToPayment(query: NeedToPaymentQuery = {}): UseNeedToPaymentReturn {
  const key = buildKey(query);

  const swr = useSWR<NeedToPaymentResponse>(key, () => fetchNeedToPayment(query), {
    revalidateOnFocus: false,
    keepPreviousData: true,
  } as any);

  const data = swr.data ?? null;

  const items = useMemo(() => {
    const arr = (data?.data ?? []) as NeedToPaymentItem[];
    return Array.isArray(arr) ? arr : [];
  }, [data]);

  const meta = useMemo(() => {
    const m = data?.meta;
    return {
      page: safeNum(m?.page, 1),
      per_page: safeNum(m?.per_page, 10),
      total: safeNum(m?.total, 0),
      total_pages: safeNum(m?.total_pages, 1),
      has_next: !!m?.has_next,
      has_prev: !!m?.has_prev,
    } satisfies PaginationMeta;
  }, [data]);

  const loading = !swr.error && !swr.data;
  const isValidating = !!swr.isValidating;

  return useMemo(
    () => ({
      data,
      items,
      meta,
      loading,
      isValidating,
      error: swr.error,
      mutate: async () => swr.mutate(),
    }),
    [data, items, meta, loading, isValidating, swr]
  );
}

export default useNeedToPayment;
