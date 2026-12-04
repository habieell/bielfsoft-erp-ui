// src/features/dinas/rekap/hooks/useRekapDinasFinanceDetail.ts

import useSWR from 'swr';

import axiosInstance, { endpoints } from '@/utils/axios';

import type { BusinessTrip } from '@/types/dinas';

/* ===================== Helpers ===================== */

function safeText(v: any) {
  return String(v ?? '').trim();
}

function resolveTrip(payload: any): BusinessTrip | null {
  const root = payload?.data ?? payload ?? {};
  const trip = root?.data ?? root;

  if (!trip || typeof trip !== 'object') return null;

  // must have at least id-ish
  const id = safeText((trip as any)?.id);
  if (!id) return trip as any;
  return trip as any;
}

async function fetchDetail(url: string): Promise<BusinessTrip | null> {
  const res = await axiosInstance.get(url);
  return resolveTrip(res);
}

/* ===================== Hook ===================== */

export function useRekapDinasFinanceDetail(id?: string | null) {
  const _id = safeText(id);
  const canFetch = !!_id;

  const endpointBuilder =
    (endpoints as any)?.dinas?.rekap?.financeById ||
    (endpoints as any)?.dinas?.finance?.rekapById ||
    (endpoints as any)?.dinas?.finance?.detail ||
    (endpoints as any)?.dinas?.detail ||
    null;

  const url =
    canFetch && endpointBuilder
      ? typeof endpointBuilder === 'function'
        ? endpointBuilder(_id)
        : `${safeText(endpointBuilder)}/${_id}`
      : canFetch
        ? `/dinas/finance/rekap/${_id}`
        : null;

  const { data, error, isLoading, isValidating, mutate } = useSWR(
    url ? ['rekap-dinas-finance-detail', url] : null,
    async (_key) => {
      const _url = Array.isArray(_key) ? _key[1] : String(_key);
      return fetchDetail(_url);
    },
    {
      revalidateOnFocus: false,
    }
  );

  return {
    data,
    loading: isLoading,
    isValidating,
    error,
    mutate,
  };
}

export default useRekapDinasFinanceDetail;
