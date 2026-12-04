// src/hooks/useAttendanceSummaryMe.ts
'use client';

import useSWR from 'swr';
import { getAttendanceSummaryMe } from '@/api/summary';
import type { AttendanceSummaryMeQuery, AttendanceSummaryMeResponse } from '@/types/summary';
import { endpoints } from '@/utils/axios';

type Return = {
  summary: AttendanceSummaryMeResponse['data'] | null;
  summaryLoading: boolean;
  summaryIsValidating: boolean;
  summaryError: any;
};
const URL_Summary_Attendance_Me = endpoints.summary.attendanceMe;

export function useAttendanceSummaryMe(query?: AttendanceSummaryMeQuery): Return {
  const start = query?.start_date || '';
  const end = query?.end_date || '';

  const shouldFetch = Boolean(start && end);
  const key = shouldFetch ? ([URL_Summary_Attendance_Me, start, end] as const) : null;

  const { data, error, isLoading, isValidating } = useSWR(
    key,
    async () => {
      const res = await getAttendanceSummaryMe(query);
      return res?.data ?? null;
    },
    { revalidateOnFocus: false, keepPreviousData: true }
  );

  return {
    summary: (data ?? null) as any,
    summaryLoading: isLoading,
    summaryIsValidating: isValidating,
    summaryError: error,
  };
}
