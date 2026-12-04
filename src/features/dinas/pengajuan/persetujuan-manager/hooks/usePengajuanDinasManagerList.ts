// ui-hris/src/features/dinas/pengajuan/persetujuan-manager/hooks/usePengajuanDinasManagerList.ts
'use client';

import useSWR from 'swr';
import axiosInstance, { endpoints } from '@/utils/axios';

export type ManagerApprovalListParams = {
  page?: number;
  perPage?: number;
  sort?: string;
  order?: 'asc' | 'desc';
  search?: string;
};

function pickList(res: any) {
  return res?.data?.data?.data ?? res?.data?.data ?? res?.data ?? [];
}

function pickMeta(res: any) {
  return res?.data?.data?.meta ?? res?.data?.meta ?? res?.meta ?? null;
}

export function usePengajuanDinasManagerList(enabled = true, params?: ManagerApprovalListParams) {
  const p = {
    page: params?.page ?? 1,
    per_page: params?.perPage ?? 10,
    sort: params?.sort ?? 'created_at',
    order: params?.order ?? 'desc',
    search: params?.search ?? '',
  };

  const swr = useSWR(
    enabled ? ['dinas.manager.requestMe', p] : null,
    async () => {
      const url =
        (endpoints as any)?.dinas?.employee?.requestMe ?? '/v1/business-trip/employee/request-me';

      const res = await axiosInstance.get(url, { params: p });
      return { rows: pickList(res), meta: pickMeta(res) };
    },
    { revalidateOnFocus: false }
  );

  return {
    rows: (swr.data?.rows ?? []) as any[],
    meta: swr.data?.meta,
    loading: swr.isLoading,
    error: swr.error,
    mutate: swr.mutate,
  };
}

export default usePengajuanDinasManagerList;
