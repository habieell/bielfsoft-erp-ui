// ui-hris/src/features/dinas/pengajuan/hooks/useEmployeeSearch.ts

'use client';

import { useCallback, useMemo } from 'react';
import useSWR from 'swr';
import axiosInstance from '@/utils/axios';
import type { IUser } from '@/types/employee';

type ApiList<T> = {
  data?: {
    data?: T[];
    meta?: any;
  };
  meta?: any;
};

type Options = {
  minChars?: number;
  page?: number;
  perPage?: number;
};

export function useEmployeeSearch(query: string, enabled = true, opts: Options = {}) {
  const q = String(query || '').trim();
  const minChars = opts.minChars ?? 1;
  const page = opts.page ?? 1;
  const perPage = opts.perPage ?? 10;

  const canRun = !!enabled && q.length >= minChars;

  const key = canRun ? ['employee-by-employee', q, page, perPage] : null;

  const { data, error, isLoading, mutate } = useSWR<ApiList<IUser>>(
    key,
    async () => {
      const res = await axiosInstance.get('/v1/user/by-employee', {
        params: { search: q, page, per_page: perPage },
      });
      return res.data;
    },
    { revalidateOnFocus: false }
  );

  const users = useMemo(() => {
    const list = data?.data?.data ?? (data as any)?.data ?? [];
    return Array.isArray(list) ? (list as IUser[]) : [];
  }, [data]);

  const refresh = useCallback(() => mutate(), [mutate]);

  return {
    users,
    loading: !!canRun && isLoading,
    error: error ? String((error as any)?.message || error) : null,
    refresh,
  };
}
