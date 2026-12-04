'use client';

import { useMemo } from 'react';
import useSWR from 'swr';

import { getRequestTypeList } from '@/api/request-type';
import type { RequestType } from '@/types/request-type';

type UseBusinessTripTypesResult = {
  tripTypes: RequestType[];
  tripTypesLoading: boolean;
  tripTypesError: any;
  refreshTripTypes: () => void;
};

function pickList(raw: any): any[] {
  if (!raw) return [];
  if (Array.isArray(raw?.data)) return raw.data;
  if (Array.isArray(raw)) return raw;
  const base = raw?.data ?? raw;
  if (Array.isArray(base?.items)) return base.items;
  if (Array.isArray(base?.rows)) return base.rows;
  return [];
}

export function useBusinessTripTypes(enabled = true): UseBusinessTripTypesResult {
  const key = enabled ? ['request-type', 'BUSINESS_TRIP', 'v1'] : null;

  const { data, error, isLoading, mutate } = useSWR(
    key,
    async () => await getRequestTypeList({ page: 1, per_page: 200 } as any),
    { revalidateOnFocus: false, dedupingInterval: 30_000 }
  );

  const tripTypes = useMemo(() => {
    const list = pickList(data);

    const filtered = list.filter((x) => String(x?.kind || '').toUpperCase() === 'BUSINESS_TRIP');

    const strict = filtered.filter((x) =>
      String(x?.code || '')
        .toUpperCase()
        .startsWith('BUSINESS_TRIP_')
    );

    strict.sort((a, b) => String(a?.name || '').localeCompare(String(b?.name || '')));

    return strict as RequestType[];
  }, [data]);

  return {
    tripTypes,
    tripTypesLoading: !!enabled && isLoading,
    tripTypesError: error,
    refreshTripTypes: () => mutate(),
  };
}
