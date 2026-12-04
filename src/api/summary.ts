// ui-hris\src\api\summary.ts
// utils
import useSWR from 'swr';
import type { AttendanceSummaryMeQuery, AttendanceSummaryMeResponse } from '@/types/summary';
import { useMemo } from 'react';
// utils
import axios, { fetcher, endpoints } from '@/utils/axios';
import { ISummaryUser, ISummaryCompany } from '@/types/summary';
import { useGetAllLeave, useGetAllPermit } from './attendance';
import { getBusinessTripsToApprove } from './dinas';

const URL_Summary_User = endpoints.summary.user;
const URL_Summary_Company = endpoints.summary.company;
const URL_Summary_Attendance = endpoints.summary.attendance;

export function useGetSummaryUser(startDate?: string, endDate?: string) {
  const params = new URLSearchParams();

  if (startDate) params.append('start_date', startDate);
  if (endDate) params.append('end_date', endDate);
  const url = `${URL_Summary_User}${params.toString() ? `?${params}` : ''}`;
  const { data, error, isLoading } = useSWR<{ data: ISummaryUser }>(url, fetcher);

  return {
    summaryUser: data?.data || null,
    summaryUserLoading: isLoading,
    summaryUserError: !!error,
  };
}

export function useGetSummaryCompany() {
  const { data, error, isLoading } = useSWR<{ data: ISummaryCompany }>(
    URL_Summary_Company,
    fetcher
  );

  return {
    summaryCompany: data?.data || null,
    summaryCompanyLoading: isLoading,
    summaryCompanyError: !!error,
  };
}

// GetAttendanceSummary
type SummaryAttendanceParams = {
  startDate?: string;
  endDate?: string;
  companyId?: string;
};

export function useGetSummaryAttendance(params?: SummaryAttendanceParams) {
  const searchParams = new URLSearchParams();

  if (params?.startDate) searchParams.append('start_date', params.startDate);
  if (params?.endDate) searchParams.append('end_date', params.endDate);
  if (params?.companyId) searchParams.append('company_id', params.companyId);

  const url = `${URL_Summary_Attendance}${
    searchParams.toString() ? `?${searchParams.toString()}` : ''
  }`;

  const { data, error, isLoading } = useSWR<{ data: ISummaryUser }>(url, fetcher);

  return {
    summaryAttendance: data?.data || null,
    summaryAttendanceLoading: isLoading,
    summaryAttendanceError: !!error,
  };
}

export async function getAttendanceSummaryMe(params?: AttendanceSummaryMeQuery) {
  // contoh: endpoints.summary.attendanceMe -> "/v1/summary/attendance/me"
  const url = (endpoints as any)?.summary?.attendanceMe || '/v1/summary/attendance/me';

  const res = await axios.get<AttendanceSummaryMeResponse>(url, { params });
  return res.data;
}

//=====================
type UseAttendanceReportParams = {
  month?: number;
  year?: number;
  company_id?: string;
  office_id?: string;
  department_id?: string;
  position_id?: string;
  user_id?: string;
};
export function useDownloadAttendanceReport() {
  const download = async (params?: UseAttendanceReportParams) => {
    try {
      const res = await axios.get(endpoints.summary.attendanceReport, {
        params,
        responseType: 'blob',
      });
      const contentDisposition = res.headers['content-disposition'];
      let fileName = `attendance-${params?.year ?? ''}-${params?.month ?? ''}.xlsx`;
      if (contentDisposition) {
        const match = contentDisposition.match(/filename="?(.+)"?/);
        if (match?.[1]) {
          fileName = match[1];
        }
      }
      const blob = new Blob([res.data]);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error(error);
      throw new Error('Gagal download attendance report');
    }
  };

  return { download };
}

//======================================
//pengajuan
export function useTodayPendingRequests() {
  const today = new Date().toLocaleDateString('en-CA');

  const { leave, leaveLoading } = useGetAllLeave({
    from: today,
    to: today,
  });

  const { permit, permitLoading } = useGetAllPermit({});

  const { data: tripData, isLoading: tripLoading } = useSWR('business-trip-approve', () =>
    getBusinessTripsToApprove()
  );

  const unified = useMemo(() => {
    const trips = tripData?.data ?? [];

    const isCreatedToday = (date?: string | null) => date?.slice(0, 10) === today;

    // 🔥 LEAVE
    const leaveMapped = leave
      .filter((l) => l.status === 'SUBMITTED' && isCreatedToday(l.created_at))
      .map((l) => {
        const dates = l.dates ?? [];
        const start = dates[0] ?? null;
        const end = dates[dates.length - 1] ?? null;

        return {
          id: l.id,
          name: `${l.requester.first_name} ${l.requester.last_name}`,
          type: 'LEAVE',
          startDate: start,
          endDate: end,
          totalDays: dates.length,
          startTime: null,
          endTime: null,
          createdAt: l.created_at,
        };
      });

    // 🔥 PERMIT
    const permitMapped = permit
      .filter((p) => p.status === 'SUBMITTED' && isCreatedToday(p.created_at))
      .map((p) => ({
        id: p.id,
        name: `${p.requester.first_name} ${p.requester.last_name}`,
        type: 'PERMIT',
        startDate: p.start_date,
        endDate: p.end_date,
        startTime: p.start_time,
        endTime: p.end_time,
        totalDays: null,
        createdAt: p.created_at,
      }));

    const tripMapped = trips
      .filter((t) => t.status === 'SUBMITTED' && isCreatedToday(t.created_at))
      .map((t) => ({
        id: t.id,
        name: t.requester ? `${t.requester.first_name} ${t.requester.last_name}` : 'Unknown',
        type: 'BUSINESS_TRIP',
        startDate: t.start_date ?? null,
        endDate: t.end_date ?? null,
        startTime: null,
        endTime: null,
        totalDays: null,
        createdAt: t.created_at ?? '',
      }));

    return [...leaveMapped, ...permitMapped, ...tripMapped]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5);
  }, [leave, permit, tripData, today]);

  return {
    data: unified,
    isLoading: leaveLoading || permitLoading || tripLoading,
  };
}
