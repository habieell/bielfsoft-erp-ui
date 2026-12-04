// frontend/src/api/compensation.ts
import { useMemo } from 'react';
import useSWR, { mutate } from 'swr';

import { useAuthContext } from '@/auth/hooks';
import axios, { fetcher, endpoints } from '@/utils/axios';
import type { ApiResponse, BaseListParams } from '@/types/api';
import type { CompensationEvent, UpsertCompensationEventPayload } from '@/types/compensation';

const options = {
  revalidateIfStale: true,
  revalidateOnFocus: false,
  revalidateOnReconnect: false,
};

export function resolveCompensationBaseByRole(role?: string | null): string {
  const r = String(role ?? '')
    .trim()
    .toUpperCase();
  if (r === 'OWNER') return endpoints.compensation.owner.list;
  if (r === 'ADMIN' || r === 'HR') return endpoints.compensation.hr.list;
  return endpoints.compensation.employee.list;
}

function isCompensationCacheKey(key: unknown): boolean {
  if (typeof key !== 'string') return false;
  return (
    key.startsWith(endpoints.compensation.employee.list) ||
    key.startsWith(endpoints.compensation.hr.list) ||
    key.startsWith(endpoints.compensation.owner.list)
  );
}

/* =========================
   Hooks: List (paged)
========================= */

export type UseGetAllCompensationEventsParams = BaseListParams & {
  office_id?: string;
  from?: string; // YYYY-MM-DD
  to?: string; // YYYY-MM-DD
  sort?: string;
  order?: 'asc' | 'desc';
  roleOverride?: string;
};

export function useGetAllCompensationEvents({
  page = 1,
  perPage = 10,
  search = '',
  office_id,
  from,
  to,
  sort,
  order,
  roleOverride,
}: UseGetAllCompensationEventsParams) {
  const { user } = useAuthContext();
  const baseUrl = resolveCompensationBaseByRole(roleOverride ?? user?.role);

  const queryParams = useMemo(() => {
    const sp = new URLSearchParams();
    sp.set('page', String(page));
    sp.set('per_page', String(perPage));

    if (search) sp.set('search', search);
    if (office_id) sp.set('office_id', office_id);
    if (from) sp.set('from', from);
    if (to) sp.set('to', to);
    if (sort) sp.set('sort', sort);
    if (order) sp.set('order', order);

    return sp.toString();
  }, [page, perPage, search, office_id, from, to, sort, order]);

  const queryUrl = `${baseUrl}?${queryParams}`;

  const {
    data,
    error,
    isLoading,
    mutate: refresh,
  } = useSWR<ApiResponse<CompensationEvent[]>>(queryUrl, () => fetcher(queryUrl), options);

  return {
    compensationEvents: data?.data || [],
    meta: data?.meta,
    compensationEventsLoading: isLoading,
    compensationEventsError: error,
    refreshCompensationEvents: refresh,
  };
}

/* =========================
   Hooks: Detail
========================= */

export function useGetOneCompensationEvent(id?: string, roleOverride?: string) {
  const { user } = useAuthContext();
  const baseUrl = resolveCompensationBaseByRole(roleOverride ?? user?.role);
  const endpoint = id ? `${baseUrl}/${id}` : null;

  const { data, error, isLoading } = useSWR<{ data: CompensationEvent }>(endpoint, fetcher, {
    revalidateOnFocus: false,
    shouldRetryOnError: false,
  });

  return {
    compensationEvent: data?.data || null,
    compensationEventLoading: !!id && isLoading,
    compensationEventError: !!error,
  };
}

/* =========================
   Mutations: Create / Update / Delete / Decision
========================= */

export async function createCompensationEvent(data: Partial<UpsertCompensationEventPayload>) {
  try {
    const res = await axios.post(endpoints.compensation.employee.create, data);

    await mutate(isCompensationCacheKey);

    return res.data;
  } catch (error: any) {
    console.error('Error saat membuat compensation event:', error.response?.data || error.message);
    return false;
  }
}

export async function editCompensationEvent(
  id: string,
  data: Partial<UpsertCompensationEventPayload>
) {
  try {
    const res = await axios.put(endpoints.compensation.employee.update(id), data);

    await mutate(isCompensationCacheKey);

    return res.data;
  } catch (error: any) {
    console.error('Error saat mengedit compensation event:', error.response?.data || error.message);
    return false;
  }
}

export async function deleteCompensationEvent(id: string) {
  try {
    const res = await axios.delete(endpoints.compensation.employee.delete(id));

    await mutate(isCompensationCacheKey);

    return { success: true, data: res.data };
  } catch (error: any) {
    console.error(
      'Error saat menghapus compensation event:',
      error.response?.data || error.message
    );
    return {
      success: false,
      message:
        error.response?.data?.message || 'Terjadi kesalahan saat menghapus compensation event.',
    };
  }
}

export async function decideCompensationEvent(
  id: string,
  payload: Record<string, unknown>,
  role: 'OWNER' | 'HR' | 'ADMIN'
) {
  const url =
    role === 'OWNER'
      ? endpoints.compensation.owner.decision(id)
      : endpoints.compensation.hr.decision(id);

  const res = await axios.patch(url, payload);
  await mutate(isCompensationCacheKey);
  return res.data;
}
