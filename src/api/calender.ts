import { useMemo } from 'react';
import useSWR, { mutate } from 'swr';

// utils
import axios, { fetcher, endpoints } from '@/utils/axios';
import { CalendarDay, UpdateCalendarForm } from '@/types/calendar';

/* ================= TYPES ================= */

interface Meta {
  page: number;
  per_page: number;
  total: number;
}

interface ApiResponse {
  data: CalendarDay[];
  meta: Meta;
}
/* ================= PARAMS ================= */
interface UseGetCalendarDaysParams {
  page?: number;
  perPage?: number;
  year: number;
  month: number; // 1-12
  sort?: 'date';
  order?: 'asc' | 'desc';
}

const URL_Calender = endpoints.Calendar.calendar;
const URL_CalenderReset = endpoints.Calendar.reset;
const URL_CalenderYear = endpoints.Calendar.generateYear;

export function useGetCalendarDays({
  page = 1,
  perPage = 31,
  year,
  month,
  sort = 'date',
  order = 'asc',
}: UseGetCalendarDaysParams) {
  const queryParams = new URLSearchParams({
    page: page.toString(),
    per_page: perPage.toString(),
    year: year.toString(),
    month: month.toString(),
    sort,
    order,
  });

  const queryUrl = `${URL_Calender}?${queryParams.toString()}`;
  const queryKey = ['calendar-days', page, perPage, year, month, sort, order];

  const { data, error, isLoading, isValidating, mutate } = useSWR<ApiResponse>(
    queryKey,
    () => fetcher(queryUrl),
    {
      revalidateOnFocus: false,
      dedupingInterval: 10_000,
    }
  );

  const memoized = useMemo(() => {
    return {
      days: (data?.data || []) as CalendarDay[],
      meta: data?.meta,
      daysLoading: isLoading,
      daysIsValidating: isValidating,
      daysError: error,
      refreshDays: mutate,
    };
  }, [data, isLoading, isValidating, error, mutate]);

  return memoized;
}

interface UseGetCalendarRangeParams {
  from?: string;
  to?: string;
}

export function useGetCalendarRange({ from, to }: UseGetCalendarRangeParams) {
  const queryParams = new URLSearchParams({
    sort: 'date',
    order: 'asc',
  });

  if (from) queryParams.append('from', from);
  if (to) queryParams.append('to', to);

  const queryUrl = `${URL_Calender}?${queryParams.toString()}`;

  const queryKey = ['calendar-range', from, to];

  const { data, error, isLoading, isValidating, mutate } = useSWR<ApiResponse>(
    queryKey,
    () => fetcher(queryUrl),
    {
      revalidateOnFocus: false,
      dedupingInterval: 10_000,
    }
  );

  const memoized = useMemo(() => {
    return {
      calendarDays: (data?.data || []) as CalendarDay[],
      meta: data?.meta,
      calendarLoading: isLoading,
      calendarIsValidating: isValidating,
      calendarError: error,
      refreshCalendar: mutate,
    };
  }, [data, isLoading, isValidating, error, mutate]);

  return memoized;
}

export async function updateSingle(date: string, data: Partial<UpdateCalendarForm>) {
  try {
    const res = await axios.patch(`${URL_Calender}/${date}`, data);
    await Promise.all([mutate(`${URL_Calender}/${date}`)]);
    return res.data;
  } catch (error: any) {
    console.error('Error saat mengedit tanggal:', error.response?.data || error.message);
    return false;
  }
}

export async function generateCalendarYear(year: number) {
  try {
    const res = await axios.post(`${URL_CalenderYear}/${year}/generate`);

    // refresh semua calendar-days (bulan apapun)
    await mutate((key) => Array.isArray(key) && key[0] === 'calendar-days');

    return { success: true, data: res.data };
  } catch (error: any) {
    console.error('Generate year error:', error.response?.data || error.message);

    return {
      success: false,
      message: error.response?.data?.message || 'Gagal generate kalender tahun',
    };
  }
}
export async function resetCalendarDates(payload: {
  items: {
    date: string;
    is_holiday: boolean;
    is_national_holiday: boolean;
    is_joint_leave: boolean;
    description?: string;
    source: 'SYSTEM' | 'COMPANY';
    ref?: string;
  }[];
}) {
  try {
    const res = await axios.patch(`${URL_CalenderReset}`, payload);

    await mutate((key) => Array.isArray(key) && key[0] === 'calendar-days');

    return { success: true, data: res.data };
  } catch (error: any) {
    console.error('Bulk update error:', error.response?.data || error.message);

    return {
      success: false,
      message: error.response?.data?.message || 'Gagal melakukan bulk update',
    };
  }
}
