// useCompensationDynamic.ts
import useSWR from 'swr';
import { fetcher, endpoints } from '@/utils/axios';

export function useCompensationDynamic(id?: string) {
  const key = id ? `${endpoints.compensation.detail}/${id}` : null;

  const { data, isLoading } = useSWR(key, fetcher, {
    revalidateOnFocus: false,
  });

  return {
    section: data?.section ?? null,
    loading: !!id && isLoading,
  };
}
