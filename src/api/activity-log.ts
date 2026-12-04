// utils
import useSWR from 'swr';

// utils
import { fetcher, endpoints } from '@/utils/axios';
import { IActivityLog } from '@/types/activity-log';

const URL_Activity_Log = endpoints.activityLog;

export function useGetDashboardActivityLog() {
  const params = new URLSearchParams({
    page: '1',
    per_page: '5',
    sort: 'created_at',
    order: 'desc',
  });

  const url = `${URL_Activity_Log}?${params.toString()}`;

  const { data, error, isLoading } = useSWR<{ data: IActivityLog[] }>(url, fetcher);

  return {
    activityLog: data?.data || [],
    activityLogLoading: isLoading,
    activityLogError: !!error,
  };
}

export function useGetAllActivityLog(params?: {
  startDate?: string;
  endDate?: string;
  category?: string;
  search?: string;
}) {
  const searchParams = new URLSearchParams({
    sort: 'created_at',
    order: 'desc',
  });

  if (params?.startDate) searchParams.append('start_date', params.startDate);
  if (params?.endDate) searchParams.append('end_date', params.endDate);
  if (params?.category) searchParams.append('category', params.category);
  if (params?.search) searchParams.append('search', params.search);

  const url = `${URL_Activity_Log}?${searchParams.toString()}`;

  const { data, error, isLoading } = useSWR<{ data: IActivityLog[] }>(url, fetcher);

  return {
    activityLog: data?.data || [],
    activityLogLoading: isLoading,
    activityLogError: !!error,
  };
}
