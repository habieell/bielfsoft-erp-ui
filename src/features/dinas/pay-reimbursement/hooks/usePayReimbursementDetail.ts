'use client';

import useSWR from 'swr';
import axios from 'axios';
import type { ApiResponse, FinanceQueueRow } from './usePayReimbursementQueue';

const API_BASE = process.env.NEXT_PUBLIC_HOST_API || process.env.NEXT_PUBLIC_API_URL || '';

async function fetcher(url: string) {
  const res = await axios.get(url, { baseURL: API_BASE });
  return res.data as ApiResponse<FinanceQueueRow>;
}

export function usePayReimbursementDetail(requestId?: string) {
  const key = requestId ? `/v1/business-trip/finance/${requestId}` : null;

  const swr = useSWR<ApiResponse<FinanceQueueRow>>(key, fetcher, {
    revalidateOnFocus: false,
  });

  return {
    detail: swr.data?.data,
    loading: !!requestId && !swr.data && !swr.error,
    error: swr.error,
    isValidating: swr.isValidating,
    mutate: swr.mutate,
  };
}
