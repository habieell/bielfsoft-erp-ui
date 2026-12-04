// ui-hris/src/features/dinas/reimbursement/hooks/useReimbursementDetail.ts
'use client';

import { useCallback, useMemo } from 'react';
import useSWR from 'swr';

import useReimbursement from './useReimbursement';

import {
  getMyBusinessTripReimbursementById,
  getFinanceBusinessTripReimbursementById,
} from '@/api/reimbursement';

import type { Reimbursement } from '@/types/reimbursement';

type Return = {
  data: Reimbursement | null;
  loading: boolean;
  error: any;

  scope: 'finance' | 'employee';

  refresh: () => void;
  mutate: () => Promise<Reimbursement | null | undefined>;
};

function safeId(v?: string) {
  const s = String(v ?? '').trim();
  if (!s || s === 'undefined' || s === 'null') return '';
  return s;
}

export function useReimbursementDetail(reimbursementId?: string): Return {
  const { scope, loading: authLoading } = useReimbursement();

  const id = useMemo(() => safeId(reimbursementId), [reimbursementId]);

  const key = useMemo(() => {
    if (authLoading) return null;
    if (!id) return null;
    return ['reimbursement:detail', scope, id] as const;
  }, [authLoading, id, scope]);

  const fetcher = useCallback(async () => {
    if (!id) return null;
    if (scope === 'finance') return await getFinanceBusinessTripReimbursementById(id);
    return await getMyBusinessTripReimbursementById(id);
  }, [id, scope]);

  const { data, error, isLoading, mutate } = useSWR<Reimbursement | null>(key, fetcher, {
    revalidateOnFocus: false,
  });

  const refresh = useCallback(() => {
    void mutate();
  }, [mutate]);

  return {
    data: data ?? null,
    loading: Boolean(authLoading || isLoading),
    error,

    scope,

    refresh,
    mutate: () => mutate(),
  };
}

export default useReimbursementDetail;
