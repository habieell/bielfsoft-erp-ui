'use client';

import useSWR from 'swr';
import axiosInstance from '@/utils/axios';

export type FinanceQueueType = 'realization_queue';

export type FinanceRealizationDetailResponse = {
  status?: number;
  message?: string;
  data?: any;
};

function pickDetail(raw: any) {
  if (!raw) return null;
  // paling umum: { status, message, data: {...} }
  if (raw?.data && !Array.isArray(raw.data)) return raw.data;

  // variasi: { data: { data: {...} } }
  if (raw?.data?.data && !Array.isArray(raw.data.data)) return raw.data.data;

  return null;
}

export function useFinanceRealizationDetail(
  id?: string,
  type: FinanceQueueType = 'realization_queue'
) {
  const key = id ? [`/v1/business-trip/finance/${id}`, type] : null;

  const swr = useSWR(
    key,
    async ([url, t]) => {
      const { data } = await axiosInstance.get(url, { params: { type: t } });
      return data as FinanceRealizationDetailResponse;
    },
    { revalidateOnFocus: false }
  );

  const raw = swr.data;
  const detail = pickDetail(raw);

  return {
    raw,
    data: detail,
    loading: !swr.data && !swr.error,
    error: swr.error,
    mutate: swr.mutate,
    isValidating: swr.isValidating,
  };
}

export default useFinanceRealizationDetail;
