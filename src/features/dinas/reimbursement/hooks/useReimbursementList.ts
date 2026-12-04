// ui-hris/src/features/dinas/reimbursement/hooks/useReimbursementList.ts
'use client';

import { useCallback, useMemo } from 'react';
import useSWR from 'swr';
import { useAuthContext } from '@/auth/hooks';

import type {
  PageMeta,
  Reimbursement,
  ReimbursementListQuery,
  ReimbursementListResponse,
} from '@/types/reimbursement';

import {
  getMyBusinessTripReimbursements,
  getFinanceBusinessTripReimbursements,
} from '@/api/reimbursement';

function isFinanceRole(role?: string) {
  const r = String(role ?? '').toUpperCase();
  return r === 'FINANCE' || r === 'ADMIN' || r === 'HR';
}

function normalizeQuery(q?: ReimbursementListQuery): ReimbursementListQuery | undefined {
  if (!q) return undefined;

  // prevent accidental "undefined"/"null" string coming from URL params
  const safe = (v: any) => {
    const s = String(v ?? '').trim();
    if (!s || s === 'undefined' || s === 'null') return undefined;
    return s;
  };

  return {
    page: typeof q.page === 'number' ? q.page : q.page ? Number(q.page) : undefined,
    perPage: typeof q.perPage === 'number' ? q.perPage : q.perPage ? Number(q.perPage) : undefined,

    status: safe(q.status),
    search: safe(q.search),
    from: safe(q.from),
    to: safe(q.to),

    sort: safe(q.sort),
    // order is typed in your types; keep as-is but avoid junk
    order: (safe((q as any).order) as any) ?? (q as any).order,
  } as ReimbursementListQuery;
}

export function useReimbursementList(query?: ReimbursementListQuery) {
  const { user } = useAuthContext();

  const scope = useMemo<'finance' | 'employee'>(() => {
    return isFinanceRole(user?.role) ? 'finance' : 'employee';
  }, [user?.role]);

  const normalizedQuery = useMemo(() => normalizeQuery(query), [query]);

  // IMPORTANT:
  // - gate by user existence to avoid calling endpoint before auth is ready
  // - key must be stable: use normalizedQuery (or {}), not raw object that changes identity often
  const key = useMemo(() => {
    if (!user) return null;
    return ['reimbursement-list', scope, normalizedQuery ?? {}] as const;
  }, [user, scope, normalizedQuery]);

  const fetcher = useCallback(async (): Promise<ReimbursementListResponse> => {
    if (scope === 'finance') {
      return await getFinanceBusinessTripReimbursements(normalizedQuery);
    }
    return await getMyBusinessTripReimbursements(normalizedQuery);
  }, [scope, normalizedQuery]);

  const { data, error, isLoading, isValidating, mutate } = useSWR<ReimbursementListResponse>(
    key,
    fetcher,
    {
      revalidateOnFocus: false,
      keepPreviousData: true,
    }
  );

  const rows = (data?.data ?? []) as Reimbursement[];
  const meta = (data?.meta ?? undefined) as PageMeta | undefined;

  const refresh = useCallback(() => {
    void mutate();
  }, [mutate]);

  return {
    rows,
    meta,

    loading: Boolean(isLoading || !user),
    isValidating: Boolean(isValidating),
    error,

    refresh,
    mutate,
    scope,
  };
}

export default useReimbursementList;
