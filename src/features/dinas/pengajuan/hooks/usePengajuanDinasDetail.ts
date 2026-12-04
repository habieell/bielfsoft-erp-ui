// ui-hris/src/features/dinas/pengajuan/hooks/usePengajuanDinasDetail.ts

'use client';

import useSWR from 'swr';
import type { BusinessTrip } from '@/types/dinas';
import { getMyBusinessTripById } from '@/api/dinas';

type Args = {
  id?: string;
  mode?: 'employee';
};

export function usePengajuanDinasDetail(args?: Args) {
  const id = String(args?.id || '').trim();

  const swr = useSWR<BusinessTrip>(
    id ? ['dinas.employee.detail', id] : null,
    () => getMyBusinessTripById(id),
    { revalidateOnFocus: false }
  );

  return {
    data: swr.data,
    loading: swr.isLoading,
    error: swr.error,
    mutate: swr.mutate,
  };
}
