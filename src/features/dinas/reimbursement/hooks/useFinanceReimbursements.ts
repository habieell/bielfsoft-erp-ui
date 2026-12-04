// src/features/dinas/reimbursement/hooks/useFinanceReimbursements.ts
import useSWR from 'swr';
import type { AxiosRequestConfig } from 'axios';

import { endpoints, fetcher } from '@/utils/axios';
import type { ReimbursementListQuery, ReimbursementListResponse } from '@/types/reimbursement';
import { mapFinanceReimbursementListResponse } from '../lib/mapFinanceReimbursement';

export type FinanceReimbursementQueueType = 'reimbursement_queue' | 'reimbursement_payment_queue';

function buildParams(type: FinanceReimbursementQueueType, q: ReimbursementListQuery) {
  return {
    type,
    page: q.page ?? 1,
    per_page: q.perPage ?? 10,
    sort: q.sort ?? 'created_at',
    order: q.order ?? 'desc',
    from: q.from,
    to: q.to,
    status: q.status,
    search: q.search,
  };
}

export function useFinanceReimbursements(
  type: FinanceReimbursementQueueType,
  query: ReimbursementListQuery
) {
  const config: AxiosRequestConfig = { params: buildParams(type, query) };

  // SWR key pakai tuple -> fetcher lo udah support ini
  const key: [string, AxiosRequestConfig] = [endpoints.dinas.finance.list, config];

  const { data, error, isValidating, mutate } = useSWR(key, fetcher);

  const mapped: ReimbursementListResponse = mapFinanceReimbursementListResponse(data);

  return {
    data: mapped.data,
    meta: mapped.meta,
    error,
    isValidating,
    loading: !data && !error,
    refresh: () => mutate(),
  };
}
