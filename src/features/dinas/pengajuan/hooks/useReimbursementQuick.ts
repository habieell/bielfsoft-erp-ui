'use client';

import { useMemo } from 'react';
import useSWR from 'swr';

import type { BusinessTripReimbursement } from '@/types/dinas';
import { getMyBusinessTripReimbursementByTripId } from '@/api/dinas';

type UseReimbursementQuickArgs = {
  tripId: string;
  enabled?: boolean;
  perPage?: number;
};

export function useReimbursementQuick(args: UseReimbursementQuickArgs) {
  const tripId = String(args.tripId || '').trim();
  const enabled = args.enabled ?? true;

  const key = enabled && tripId ? (['reimbursement.quick', tripId] as const) : null;

  const { data, error, isLoading, isValidating, mutate } = useSWR<BusinessTripReimbursement | null>(
    key,
    async () => {
      return getMyBusinessTripReimbursementByTripId(tripId, { perPage: args.perPage ?? 50 });
    },
    {
      revalidateOnFocus: false,
      keepPreviousData: true,
    }
  );

  const reimbursement = useMemo(() => data ?? null, [data]);

  return {
    reimbursement,
    reimbursementLoading: isLoading,
    reimbursementIsValidating: isValidating,
    reimbursementError: error,
    reimbursementMutate: mutate,
  };
}
