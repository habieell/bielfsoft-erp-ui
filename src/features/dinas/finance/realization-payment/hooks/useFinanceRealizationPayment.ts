'use client';

import { useMemo } from 'react';
import useSWR from 'swr';

import { getFinanceBusinessTrips } from '@/api/dinas';
import type { FinanceBusinessTripListQuery } from '@/types/dinas';

export function useFinanceRealizationPayment(query?: Omit<FinanceBusinessTripListQuery, 'type'>) {
  const swrKey = useMemo(() => {
    return [
      'finance-realization-payment',
      {
        type: 'realization_payment_queue',
        page: query?.page ?? 1,
        perPage: query?.perPage ?? 10,
        sort: query?.sort ?? 'created_at',
        order: query?.order ?? 'desc',
        search: query?.search ?? '',
        fromDate: query?.fromDate ?? '',
        toDate: query?.toDate ?? '',
        status: (query as any)?.status ?? '',
        userId: (query as any)?.userId ?? '',
        approverId: (query as any)?.approverId ?? '',
        onlyPending: (query as any)?.onlyPending ?? false,
      },
    ] as const;
  }, [query]);

  const { data, error, isLoading, isValidating, mutate } = useSWR(swrKey, async ([, q]) => {
    return getFinanceBusinessTrips({
      ...(query || {}),
      type: 'realization_payment_queue',
      page: q.page,
      perPage: q.perPage,
      sort: q.sort,
      order: q.order as any,
    } as FinanceBusinessTripListQuery);
  });

  const value = useMemo(() => {
    return {
      realizationPaymentRows: data?.data || [],
      realizationPaymentMeta: data?.meta,
    };
  }, [data]);

  return {
    ...value,
    realizationPaymentLoading: isLoading,
    realizationPaymentIsValidating: isValidating,
    realizationPaymentError: error,
    realizationPaymentMutate: mutate,
  };
}
