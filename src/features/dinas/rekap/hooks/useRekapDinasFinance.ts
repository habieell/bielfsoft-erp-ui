'use client';

import useSWR from 'swr';
import type { FinanceBusinessTripListQuery, BusinessTripListResponse } from '@/types/dinas';
import { getFinanceBusinessTripsHistory } from '@/api/dinas';

function makeKey(query?: FinanceBusinessTripListQuery) {
  if (!query) return null;
  return [
    'dinas-finance-history',
    query.page,
    query.perPage,
    query.status,
    query.search,
    query.sort,
    query.order,
  ];
}

export function useRekapDinasFinance(query?: FinanceBusinessTripListQuery) {
  const { data, error, mutate, isValidating } = useSWR<BusinessTripListResponse>(
    makeKey(query),
    async () => {
      return await getFinanceBusinessTripsHistory(query);
    },
    {
      revalidateOnFocus: false,
      keepPreviousData: true,
    }
  );

  const loading = !data && !error;

  return {
    data,
    error,
    loading,
    mutate,
    isValidating,
  };
}
