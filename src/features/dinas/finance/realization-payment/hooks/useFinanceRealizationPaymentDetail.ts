'use client';

import { useMemo } from 'react';
import useSWR from 'swr';

import { getFinanceBusinessTripDetail } from '@/api/dinas';

export function useFinanceRealizationPaymentDetail(tripId?: string) {
  const swrKey = tripId ? (['finance-realization-payment-detail', tripId] as const) : null;

  const { data, error, isLoading, isValidating, mutate } = useSWR(swrKey, async ([, id]) => {
    return getFinanceBusinessTripDetail(id);
  });

  const value = useMemo(() => {
    const trip = data || null;

    // advances biasanya array, dan pay-realization ngarah ke advance_id
    const advances = (trip as any)?.trip_advances || [];
    const primaryAdvance = Array.isArray(advances) ? advances?.[0] : null;

    // expenses yg is_realization (buat info selisih, dll)
    const expenses = (trip as any)?.trip_expenses || [];
    const realizationExpenses = Array.isArray(expenses)
      ? expenses.filter((e: any) => Boolean(e?.is_realization))
      : [];

    return { trip, primaryAdvance, realizationExpenses };
  }, [data]);

  return {
    ...value,
    detailLoading: isLoading,
    detailIsValidating: isValidating,
    detailError: error,
    detailMutate: mutate,
  };
}
