// ui-hris/src/features/dinas/pengajuan/persetujuan-manager/hooks/usePengajuanDinasManagerDetail.ts
'use client';

import useSWR from 'swr';
import axiosInstance, { endpoints } from '@/utils/axios';

function pickOne(res: any) {
  return res?.data?.data ?? res?.data ?? res;
}

export function usePengajuanDinasManagerDetail(id?: string) {
  const tripId = String(id ?? '').trim();

  const swr = useSWR(
    tripId ? ['dinas.manager.detail', tripId] : null,
    async () => {
      // detail tetap: /v1/business-trip/employee/:id
      const url =
        (endpoints as any)?.dinas?.employee?.detail?.(tripId) ??
        `/v1/business-trip/employee/${encodeURIComponent(tripId)}`;

      const res = await axiosInstance.get(url);
      return pickOne(res);
    },
    { revalidateOnFocus: false }
  );

  return {
    data: swr.data as any,
    loading: swr.isLoading,
    error: swr.error,
    mutate: swr.mutate,
  };
}

export default usePengajuanDinasManagerDetail;
