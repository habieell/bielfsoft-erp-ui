'use client';
import useSWR from 'swr';
import axios from '@/utils/axios';
import { useAuthContext } from '@/auth/hooks';
import { RequestKind, WorkRequest, normalizeRequest } from './workflow';
export function useWorkRequests(kind: RequestKind, inbox = false, page = 1, status = '') {
  const { user } = useAuthContext();
  // Actor belongs in the client cache key. Server authorization remains authoritative.
  const { data, error, isLoading, mutate } = useSWR(
    user?.id ? ['erp-requests', user.id, kind, inbox, page, status] : null,
    async () => {
      const res = await axios.get(`/v1/${kind}/${inbox ? 'request-me' : 'me'}`, {
        params: {
          page,
          per_page: 10,
          only_pending: inbox ? 'true' : undefined,
          status: status || undefined,
        },
      });
      return { ...res.data, data: (res.data.data || []).map(normalizeRequest) } as {
        data: WorkRequest[];
        meta: { total: number; total_pages: number; has_next: boolean };
      };
    },
    { revalidateOnFocus: true }
  );
  return { rows: data?.data || [], meta: data?.meta, error, loading: isLoading, refresh: mutate };
}
