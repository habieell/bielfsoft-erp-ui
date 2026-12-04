// ui-hris/src/features/dinas/finance/pengajuan/hooks/useFinancePengajuan.ts
'use client';

import useSWR from 'swr';

import type {
  BusinessTripListResponse,
  FinanceBusinessTripListQuery,
  SortOrder,
} from '@/types/dinas';
import { getFinanceBusinessTrips } from '@/api/dinas';

export type UseFinancePengajuanResult = {
  data: BusinessTripListResponse | undefined;
  loading: boolean;
  error: any;
  mutate: () => Promise<any>;
  isValidating: boolean;
};

function normalizeOrder(v: any): SortOrder {
  const up = String(v || '').toUpperCase();
  return up === 'ASC' ? 'ASC' : 'DESC';
}

function stableKey(query?: FinanceBusinessTripListQuery) {
  const q = query || {};
  const type = (q as any)?.type;

  // IMPORTANT:
  // - mode list: JANGAN kirim type (biar BE ga ngamuk "type tidak valid")
  // - mode request_me: kirim type='request_me'
  const normalizedType: 'request_me' | undefined = type === 'request_me' ? 'request_me' : undefined;

  return {
    page: q.page ?? 1,
    perPage: q.perPage ?? 10,
    search: q.search ?? undefined,
    status: q.status ?? undefined,
    fromDate: q.fromDate ?? undefined,
    toDate: q.toDate ?? undefined,
    userId: q.userId ?? undefined,
    approverId: q.approverId ?? undefined,
    onlyPending: q.onlyPending ?? undefined,
    sort: q.sort ?? 'created_at',
    order: normalizeOrder(q.order),
    type: normalizedType,
  };
}

export function useFinancePengajuan(
  query?: FinanceBusinessTripListQuery
): UseFinancePengajuanResult {
  const keyObj = stableKey(query);
  const swrKey = ['finance-pengajuan', keyObj] as const;

  const fetcher = async () => {
    return await getFinanceBusinessTrips({
      page: keyObj.page,
      perPage: keyObj.perPage,
      search: keyObj.search,
      status: keyObj.status,
      fromDate: keyObj.fromDate,
      toDate: keyObj.toDate,
      userId: keyObj.userId,
      approverId: keyObj.approverId,
      onlyPending: keyObj.onlyPending,
      sort: keyObj.sort,
      order: keyObj.order,
      // only pass when request_me
      ...(keyObj.type ? { type: keyObj.type } : {}),
    } as FinanceBusinessTripListQuery);
  };

  const { data, error, mutate, isValidating } = useSWR(swrKey, fetcher, {
    revalidateOnFocus: false,
    keepPreviousData: true as any,
  });

  return {
    data,
    loading: !data && !error,
    error,
    mutate: () => mutate(),
    isValidating,
  };
}
