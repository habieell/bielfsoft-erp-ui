// ui-hris/src/features/dinas/finance/pengajuan/hooks/useFinancePengajuanDetail.ts

'use client';

import useSWR from 'swr';
import { getFinanceBusinessTripDetail } from '@/api/dinas';
import type { BusinessTrip } from '@/types/dinas';

export type UseFinancePengajuanDetailResult = {
  data: BusinessTrip | null;
  loading: boolean;
  error: any;
  mutate: () => Promise<any>;
  isValidating: boolean;
};

export function useFinancePengajuanDetail(id?: string): UseFinancePengajuanDetailResult {
  const tripId = String(id ?? '').trim();

  const { data, error, mutate, isValidating } = useSWR(
    tripId ? ['finance-pengajuan-detail', tripId] : null,
    async () => await getFinanceBusinessTripDetail(tripId),
    { revalidateOnFocus: false, keepPreviousData: true as any }
  );

  return {
    data: (data ?? null) as BusinessTrip | null,
    loading: !!tripId && !data && !error,
    error,
    mutate: () => mutate(),
    isValidating,
  };
}
