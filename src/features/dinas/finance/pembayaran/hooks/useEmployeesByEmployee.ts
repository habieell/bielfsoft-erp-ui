// ui-hris/src/features/dinas/finance/pembayaran/hooks/useEmployeesByEmployee.ts
'use client';

import useSWR from 'swr';
import axiosInstance from '@/utils/axios';

type AnyObj = Record<string, any>;

function parseList(resData: any): any[] {
  const d = resData?.data ?? resData;
  const arr =
    (Array.isArray(d?.data?.data) && d.data.data) ||
    (Array.isArray(d?.data) && d.data) ||
    (Array.isArray(d) && d) ||
    [];

  return arr.filter(Boolean);
}

async function fetcher(url: string) {
  const res = await axiosInstance.get(url, {
    params: { page: 1, per_page: 5000 },
  });
  return parseList(res.data);
}

export function useEmployeesByEmployee() {
  const key = '/v1/user/by-employee';

  const swr = useSWR<any[]>(key, fetcher, {
    revalidateOnFocus: false,
    shouldRetryOnError: false,
    keepPreviousData: true,
  });

  return {
    data: (swr.data || []) as AnyObj[],
    error: swr.error,
    isValidating: swr.isValidating,
    mutate: swr.mutate,
  };
}
