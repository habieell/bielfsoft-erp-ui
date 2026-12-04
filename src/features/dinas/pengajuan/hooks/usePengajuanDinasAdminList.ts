// ui-hris/src/features/dinas/pengajuan/hooks/usePengajuanDinasAdminList.ts
'use client';

import useSWR from 'swr';
import axiosInstance, { endpoints } from '@/utils/axios';

import type { BusinessTrip, BusinessTripListQuery, PageMeta, SortOrder } from '@/types/dinas';

type RawMeta = {
  total?: number;
  page?: number;
  per_page?: number;
  total_pages?: number;

  current_page?: number;
  last_page?: number;

  sort?: string | null;
  order?: SortOrder | null;
};

type RawListResponse<T> = {
  data: T[];
  meta?: RawMeta;
};

function mapMeta(raw?: RawMeta): PageMeta {
  return {
    total: raw?.total ?? 0,
    page: raw?.page ?? raw?.current_page ?? 1,
    perPage: raw?.per_page ?? 10,
    totalPages: raw?.total_pages ?? raw?.last_page ?? 1,
    sort: raw?.sort ?? null,
    order: raw?.order ?? null,
  };
}

function buildParams(q?: BusinessTripListQuery) {
  if (!q) return undefined;

  return {
    search: q.search,
    user_id: q.userId,
    status: q.status,
    from: q.fromDate,
    to: q.toDate,
    approver_id: q.approverId,
    only_pending: q.onlyPending ? 1 : undefined,
    page: q.page,
    per_page: q.perPage,
    sort: q.sort,
    order: q.order,
  };
}

export type PengajuanDinasAdminListArgs = {
  page: number;
  perPage: number;
  status?: string;
  search?: string;
  onlyPending?: boolean;
  sort?: BusinessTripListQuery['sort'];
  order?: SortOrder;
};

export function usePengajuanDinasAdminList(args: PengajuanDinasAdminListArgs) {
  const query: BusinessTripListQuery = {
    page: args.page,
    perPage: args.perPage,
    status: args.status,
    search: args.search,
    onlyPending: args.onlyPending,
    sort: args.sort ?? 'created_at',
    order: args.order ?? 'DESC',
  };

  const key = [endpoints.dinas.hr.requestMe, buildParams(query)] as const;

  const { data, error, mutate, isValidating } = useSWR<RawListResponse<BusinessTrip>>(
    key,
    async ([url, params]) => {
      const res = await axiosInstance.get<RawListResponse<BusinessTrip>>(url, { params });
      return res.data;
    }
  );

  return {
    rows: data?.data ?? [],
    meta: mapMeta(data?.meta),
    loading: !data && !error,
    error,
    isValidating,
    refetch: () => mutate(),
  };
}
