// ui-hris/src/features/dinas/reimbursement/hooks/useReimbursement.ts

'use client';

import { useMemo } from 'react';
import useSWR from 'swr';
import { useAuthContext } from '@/auth/hooks';

import type {
  Reimbursement,
  ReimbursementListQuery,
  ReimbursementListResponse,
} from '@/types/reimbursement';
import {
  getMyBusinessTripReimbursements,
  getFinanceBusinessTripReimbursements,
} from '@/api/reimbursement';

export type ReimbursementScope = 'finance' | 'employee';

function isFinanceRole(role?: string) {
  const r = String(role ?? '').toUpperCase();
  return r === 'FINANCE' || r === 'ADMIN' || r === 'HR';
}

function safeStr(v: any) {
  const s = String(v ?? '').trim();
  if (!s || s === 'undefined' || s === 'null') return '';
  return s;
}

function normalizeQuery(q?: ReimbursementListQuery): ReimbursementListQuery | undefined {
  if (!q) return undefined;

  const safe = (v: any) => {
    const s = safeStr(v);
    return s ? s : undefined;
  };

  return {
    page: typeof q.page === 'number' ? q.page : q.page ? Number(q.page) : undefined,
    perPage: typeof q.perPage === 'number' ? q.perPage : q.perPage ? Number(q.perPage) : undefined,

    status: safe(q.status),
    search: safe(q.search),
    from: safe(q.from),
    to: safe(q.to),

    sort: safe(q.sort),
    order: (safe((q as any).order) as any) ?? (q as any).order,
  };
}

/**
 * ✅ CORE FIX:
 * Backend reimbursement ga punya created_at di root,
 * tapi items[] punya created_at. Jadi kita “angkat” ke root biar UI gampang.
 */
function normalizeReimbursementRow(r: any): Reimbursement {
  const items = Array.isArray(r?.items) ? r.items : [];

  // pilih created_at paling awal/pertama yang valid
  const itemCreated =
    items
      .map((x: any) => x?.created_at || x?.createdAt)
      .filter(Boolean)
      .sort()[0] ?? undefined;

  const itemUpdated =
    items
      .map((x: any) => x?.updated_at || x?.updatedAt)
      .filter(Boolean)
      .sort()
      .slice(-1)[0] ?? undefined;

  return {
    ...r,
    items,
    created_at: r?.created_at ?? r?.createdAt ?? itemCreated,
    updated_at: r?.updated_at ?? r?.updatedAt ?? itemUpdated,
  };
}

function normalizeListResponse(res: ReimbursementListResponse): ReimbursementListResponse {
  const rows = Array.isArray(res?.data) ? res.data : [];
  return {
    ...res,
    data: rows.map(normalizeReimbursementRow),
  };
}

/* =========================
   Public hook: scope resolver
========================= */

export function useReimbursement() {
  const { user } = useAuthContext();

  const scope = useMemo<ReimbursementScope>(() => {
    return isFinanceRole(user?.role) ? 'finance' : 'employee';
  }, [user?.role]);

  return {
    user,
    scope,
    loading: !user,
  };
}

/* =========================
   List hook: ME (employee)
========================= */

export function useReimbursementListMe(query?: ReimbursementListQuery) {
  const { user } = useAuthContext();
  const normalizedQuery = useMemo(() => normalizeQuery(query), [query]);

  const key = useMemo(() => {
    if (!user) return null;
    return ['reimbursement:list:me', normalizedQuery ?? {}] as const;
  }, [user, normalizedQuery]);

  const fetcher = async (): Promise<ReimbursementListResponse> => {
    const res = await getMyBusinessTripReimbursements(normalizedQuery);
    return normalizeListResponse(res);
  };

  const { data, error, isLoading, isValidating, mutate } = useSWR<ReimbursementListResponse>(
    key,
    fetcher,
    { revalidateOnFocus: false, keepPreviousData: true }
  );

  return {
    rows: (data?.data ?? []) as Reimbursement[],
    meta: data?.meta,
    loading: Boolean(isLoading || !user),
    isValidating: Boolean(isValidating),
    error,
    refresh: () => void mutate(),
    mutate,
    scope: 'employee' as const,
  };
}

/* =========================
   List hook: FINANCE
========================= */

export function useReimbursementListFinance(query?: ReimbursementListQuery) {
  const { user } = useAuthContext();
  const normalizedQuery = useMemo(() => normalizeQuery(query), [query]);

  const key = useMemo(() => {
    if (!user) return null;
    return ['reimbursement:list:finance', normalizedQuery ?? {}] as const;
  }, [user, normalizedQuery]);

  const fetcher = async (): Promise<ReimbursementListResponse> => {
    const res = await getFinanceBusinessTripReimbursements(normalizedQuery);
    return normalizeListResponse(res);
  };

  const { data, error, isLoading, isValidating, mutate } = useSWR<ReimbursementListResponse>(
    key,
    fetcher,
    { revalidateOnFocus: false, keepPreviousData: true }
  );

  return {
    rows: (data?.data ?? []) as Reimbursement[],
    meta: data?.meta,
    loading: Boolean(isLoading || !user),
    isValidating: Boolean(isValidating),
    error,
    refresh: () => void mutate(),
    mutate,
    scope: 'finance' as const,
  };
}

export default useReimbursement;
