// ui-hris/src/api/attendance.ts
import React, { useMemo } from 'react';
import useSWR, { mutate } from 'swr';

// utils
import axios, { fetcher, endpoints } from '@/utils/axios';
import type {
  ApiResponses,
  Attendance,
  IPermit,
  IRequestType,
  ILeave,
  IBusinessTrip,
  CreateRequestType,
  UpdateRequestType,
  IAnnualLeaveBalance,
  ICreateAnnualLeaveBalance,
  IUpdateAnnualLeaveBalance,
  IAttendance,
} from '@/types/attendance';
import { IContract } from '@/types/contract';
import { IUser } from '@/types/employee';
import { dataUrlToFile } from '@/utils/file';
import { format, startOfMonth, endOfMonth } from 'date-fns';
import { ApiResponse, BaseListParams } from '@/types/api';

const options = {
  revalidateIfStale: true,
  revalidateOnFocus: false,
  revalidateOnReconnect: false,
};

const URL_CheckIn = endpoints.attendance.checkIn;
const URL_CheckOut = endpoints.attendance.checkOut;
const URL_AttendanceMe = endpoints.attendance.me;
const URL_Attendance = endpoints.attendance.attendance;

const URL_UsersByEmployee = endpoints.user.byemployee;
const URL_Permit = endpoints.permit.permit;
const URL_RequestType = endpoints.attendance.requestType;

const URL_Leave = endpoints.attendance.leave;

const URL_BusinessTrip_Employee = endpoints.dinas.employee.list;
const URL_BusinessTrip_HR = endpoints.dinas.hr.list;
const URL_BusinessTrip_Finance = endpoints.dinas.finance.list;
const URL_BusinessTrip_history_admin = endpoints.dinas.admin;

const URL_Annual_Leave = endpoints.attendance.annualLeave;

const URL_Contract = endpoints.Contract;
const URL_Users = endpoints.user.users;

const URL_Summary_Attendance_Me = endpoints.summary.attendanceMe;

/* ───────────────────────── Utils ───────────────────────── */
const fmtYMD = (d: Date) => format(d, 'yyyy-MM-dd');
const withAuth = (token?: string) => (token ? { Authorization: `Bearer ${token}` } : {});

/** Koordinat WAJIB valid (bukan (0,0), finite, dalam rentang) */
function assertCoords(lat: number, lng: number) {
  const ok =
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180 &&
    !(Math.abs(lat) < 1e-6 && Math.abs(lng) < 1e-6);
  if (!ok) throw new Error('Lokasi belum terdeteksi. Aktifkan GPS dan coba lagi.');
}

/* ───────────────────── Normalizer ───────────────────── */
function normalizeAttendance(raw: any): Attendance {
  if (!raw || typeof raw !== 'object') return raw as Attendance;

  const userRaw = raw.user ?? null;
  const fullName = userRaw
    ? [userRaw.first_name, userRaw.last_name].filter(Boolean).join(' ')
    : undefined;
  const user = userRaw ? { ...userRaw, name: userRaw.name ?? fullName ?? undefined } : null;

  // backend kadang kirim snakeCase/camelCase
  const ci = raw.check_in ?? raw.checkIn ?? null;
  const co = raw.check_out ?? raw.checkOut ?? null;

  const dateSrc =
    raw.date ??
    (ci?.taken_at ? String(ci.taken_at).slice(0, 10) : undefined) ??
    (raw.created_at ? String(raw.created_at).slice(0, 10) : undefined) ??
    '';

  const normalized: any = {
    ...raw,
    user,
    user_id: raw.user_id ?? user?.id ?? null,
    date: typeof dateSrc === 'string' ? dateSrc.slice(0, 10) : dateSrc,
    status: raw.status ?? null,
    work_minutes: raw.work_minutes ?? raw.workMinutes ?? null,
    session_no: raw.session_no ?? raw.sessionNo ?? null,

    checkIn: ci
      ? {
          ...ci,
          taken_at: ci.taken_at ?? null,
          latitude_in: ci.latitude_in ?? ci.latitude ?? ci.lat ?? undefined,
          longitude_in: ci.longitude_in ?? ci.longitude ?? ci.lng ?? undefined,
          photo_in: ci.photo_in ?? ci.photo ?? null,
        }
      : undefined,

    checkOut: co
      ? {
          ...co,
          taken_at: co.taken_at ?? null,
          latitude_out: co.latitude_out ?? co.latitude ?? co.lat ?? undefined,
          longitude_out: co.longitude_out ?? co.longitude ?? co.lng ?? undefined,
          photo_out: co.photo_out ?? co.photo ?? null,
        }
      : undefined,
  };

  return normalized as Attendance;
}

/* ─────────────────────── Types ─────────────────────── */
export type AttendanceListParams = {
  page?: number;
  per_page?: number;
  user_id?: string; // untuk ADMIN/HR memfilter by user
  date_from?: string; // legacy alias
  date_to?: string; // legacy alias
  from?: string; // YYYY-MM-DD
  to?: string; // YYYY-MM-DD
  sort?: string;
  order?: 'asc' | 'desc';
  status?: string;
  signal?: AbortSignal;
};

/* ─────────────────── List APIs (CRUD R) ─────────────────── */
export async function getAttendances(params: AttendanceListParams = {}, token?: string) {
  const { signal, date_from, date_to, from, to, ...rest } = params;
  const finalParams: any = { ...rest };
  if (from || date_from) finalParams.from = from ?? date_from;
  if (to || date_to) finalParams.to = to ?? date_to;

  const { data } = await axios.get<ApiResponses<any[]>>(endpoints.attendance.list, {
    params: finalParams,
    signal,
    headers: { ...withAuth(token) },
  });

  const list = Array.isArray((data as any).data) ? (data as any).data : [];
  return list.map(normalizeAttendance) as Attendance[];
}

export async function getMyAttendances(params: AttendanceListParams = {}, token?: string) {
  const { signal, date_from, date_to, from, to, ...rest } = params;
  const finalParams: any = { ...rest };
  if (from || date_from) finalParams.from = from ?? date_from;
  if (to || date_to) finalParams.to = to ?? date_to;

  const { data } = await axios.get<ApiResponses<any[]>>(URL_AttendanceMe, {
    params: finalParams,
    signal,
    headers: { ...withAuth(token) },
  });

  const list = Array.isArray((data as any).data) ? (data as any).data : [];
  return list.map(normalizeAttendance) as Attendance[];
}

/** Convenience: list per-bulan, optional filter user_id (ADMIN/HR). */
export async function getAttendancesByMonth(args: {
  ym: string; // 'yyyy-MM'
  user_id?: string;
  per_page?: number;
  signal?: AbortSignal;
  token?: string;
}) {
  const [y, m] = args.ym.split('-').map(Number);
  const start = startOfMonth(new Date(y, m - 1, 1));
  const end = endOfMonth(start);

  return getAttendances(
    {
      page: 1,
      per_page: args.per_page ?? 1000,
      user_id: args.user_id,
      from: fmtYMD(start),
      to: fmtYMD(end),
      signal: args.signal,
    },
    args.token
  );
}

/** Convenience: untuk user login (tanpa user_id) per-bulan. */
export async function getAttendancesByMonthForMe(ym: string, token?: string) {
  const [y, m] = ym.split('-').map(Number);
  const start = startOfMonth(new Date(y, m - 1, 1));
  const end = endOfMonth(start);
  return getMyAttendances({ page: 1, per_page: 1000, from: fmtYMD(start), to: fmtYMD(end) }, token);
}

/** Detail by ID (aman: throw bila id kosong agar tidak call /attendance/undefined). */
export async function getAttendanceById(id: string, token?: string, signal?: AbortSignal) {
  if (!id || id === 'undefined' || id === 'null') {
    throw new Error('Invalid attendance ID');
  }
  const { data } = await axios.get<ApiResponses<any>>(endpoints.attendance.detail(id), {
    signal,
    headers: { ...withAuth(token) },
  });
  return normalizeAttendance((data as any).data);
}

/* ─────────────────── Check-in / Check-out ─────────────────── */
export async function checkIn(args: {
  photoDataUrl: string;
  lat: number;
  lng: number;
  token?: string;
}) {
  assertCoords(args.lat, args.lng);

  const fd = new FormData();
  fd.append('photo_in', dataUrlToFile(args.photoDataUrl, 'checkin.jpg'));
  fd.append('lat', String(args.lat));
  fd.append('lng', String(args.lng));

  const { data } = await axios.post<ApiResponses<any>>(URL_CheckIn, fd, {
    headers: { 'Content-Type': 'multipart/form-data', ...withAuth(args.token) },
  });

  const attendance = normalizeAttendance((data as any).data);

  await mutate(
    (key) => {
      if (typeof key === 'string') {
        return key.includes(URL_AttendanceMe) || key.includes(URL_Summary_Attendance_Me);
      }

      if (Array.isArray(key)) {
        return (
          typeof key[0] === 'string' &&
          (key[0].includes(URL_AttendanceMe) || key[0].includes(URL_Summary_Attendance_Me))
        );
      }

      return false;
    },
    undefined,
    { revalidate: true }
  );

  return attendance;
}

export async function checkOut(args: {
  id: string;
  photoDataUrl: string;
  lat: number;
  lng: number;
}) {
  if (!args.id) throw new Error('Invalid attendance ID');
  assertCoords(args.lat, args.lng);

  const fd = new FormData();
  fd.append('photo_out', dataUrlToFile(args.photoDataUrl, 'checkout.jpg'));
  fd.append('lat', String(args.lat));
  fd.append('lng', String(args.lng));

  const { data } = await axios.post<ApiResponses<any>>(URL_CheckOut(args.id), fd, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });

  const attendance = normalizeAttendance((data as any).data);

  await mutate(
    (key) => {
      if (typeof key === 'string') {
        return key.includes(URL_AttendanceMe) || key.includes(URL_Summary_Attendance_Me);
      }

      if (Array.isArray(key)) {
        return (
          typeof key[0] === 'string' &&
          (key[0].includes(URL_AttendanceMe) || key[0].includes(URL_Summary_Attendance_Me))
        );
      }

      return false;
    },
    undefined,
    { revalidate: true }
  );

  return attendance;
}

/** Update catatan (ADMIN/HR). */
export async function updateAttendanceNote(id: string, note: string, token?: string) {
  if (!id) throw new Error('Invalid attendance ID');
  const { data } = await axios.patch<ApiResponses<any>>(
    endpoints.attendance.updateNote(id),
    { note },
    { headers: { ...withAuth(token) } }
  );
  return normalizeAttendance((data as any).data);
}

/* ───────────────────── Monthly counts ───────────────────── */
export async function getMonthlyCounts(args: {
  ym: string;
  user_id?: string; // jika kosong & useMe=true → /me
  useMe?: boolean;
  per_page?: number;
  signal?: AbortSignal;
  token?: string;
}) {
  const [y, m] = args.ym.split('-').map(Number);
  const start = startOfMonth(new Date(y, m - 1, 1));
  const end = endOfMonth(start);

  const baseParams: AttendanceListParams = {
    page: 1,
    per_page: args.per_page ?? 1000,
    from: fmtYMD(start),
    to: fmtYMD(end),
    signal: args.signal,
  };

  const list =
    args.useMe || !args.user_id
      ? await getMyAttendances(baseParams, args.token)
      : await getAttendances({ ...baseParams, user_id: args.user_id }, args.token);

  let hadir = 0,
    izin = 0,
    sakit = 0,
    terlambat = 0;

  for (const a of list) {
    const s = String((a as any).status ?? '').toUpperCase();
    const isLate = s.includes('LATE') || s.includes('TERLAMBAT') || (a as any).is_late === true;
    const isSick = s.includes('SICK') || s.includes('SAKIT');
    const isLeavePermit = s.includes('LEAVE') || s.includes('PERMIT') || s.includes('IZIN');

    if (isLate) terlambat++;
    else if (isSick) sakit++;
    else if (isLeavePermit) izin++;
    else hadir++;
  }

  return { hadir, izin, sakit, terlambat };
}

export function useGetAttendanceMeToday() {
  const todayKey = format(new Date(), 'yyyy-MM-dd');
  const url = `${URL_AttendanceMe}?from=${todayKey}&to=${todayKey}&per_page=1`;

  const { data, error, isLoading, mutate } = useSWR<{ data: any[] }>(url, fetcher, {
    revalidateOnFocus: false,
  });

  const list = data?.data ?? [];
  const today = list.length > 0 ? list[0] : null;

  const sudahMasuk = !!today?.check_in;
  const sudahPulang = !!today?.check_out;

  const dayStatus = today?.day_status ?? null;
  const blockedByStatus =
    dayStatus === 'ON_TRIP' || dayStatus === 'ON_LEAVE' || dayStatus === 'HOLIDAY';

  return {
    today,
    attendanceId: today?.id ?? null,
    sudahMasuk,
    sudahPulang,
    disableMasuk: blockedByStatus || sudahMasuk,
    disablePulang: blockedByStatus || !sudahMasuk || sudahPulang,
    attendanceLoading: isLoading,
    attendanceError: !!error,
    refetchAttendanceToday: () => mutate(),
  };
}

//---------------------attendance---------------------------VERSI GUA----------------------------
type UseGetAllAttendanceParams = {
  from?: string;
  to?: string;
  employeeId?: string;
};

export function useGetAllAttendance(params?: UseGetAllAttendanceParams) {
  /* BUILD QUERY */
  const queryParams = new URLSearchParams();

  if (params?.from) queryParams.append('from', params.from);
  if (params?.to) queryParams.append('to', params.to);
  if (params?.employeeId) queryParams.append('user_id', params.employeeId);

  const url = queryParams.toString() ? `${URL_Attendance}?${queryParams}` : URL_Attendance;

  /* SWR */
  const { data, error, isLoading, isValidating } = useSWR<{ data: IAttendance[] }>(url, fetcher);

  /* RETURN */
  return {
    attendance: data?.data ?? [],
    attendanceLoading: isLoading,
    attendanceValidating: isValidating,
    attendanceError: error,
  };
}

export function useGetOneWeekMeAttendance(params?: string) {
  const { data, error, isLoading, isValidating } = useSWR<{ data: IAttendance[] }>(
    URL_AttendanceMe + (params ?? ''),
    fetcher,
    options
  );

  const memoized = useMemo(() => {
    const today = new Date();

    // 7 hari ke belakang dari hari ini
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(today.getDate() - 7);

    const filtered =
      (data?.data || []).filter((att) => {
        const attDate = new Date(att.date);
        return attDate >= sevenDaysAgo && attDate <= today;
      }) ?? [];

    // OPTIONAL: biar tetap urut terbaru di atas
    const sorted = filtered.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    return {
      oneWeekAttendance: sorted,
      oneWeekAttendanceLoading: isLoading,
      oneWeekAttendanceIsValidating: isValidating,
      oneWeekAttendanceError: error,
    };
  }, [data, isLoading, isValidating, error]);

  return memoized;
}
//---------------------PERMIT-------------------------------
export function useGetAllPermit(params?: UseGetAllAttendanceParams) {
  const queryParams = new URLSearchParams();

  if (params?.from) queryParams.append('from', params.from);
  if (params?.to) queryParams.append('to', params.to);

  const url = queryParams.toString() ? `${URL_Permit}?${queryParams.toString()}` : URL_Permit;

  const { data, error, isLoading, isValidating } = useSWR<{ data: IPermit[] }>(url, fetcher);

  return {
    permit: data?.data ?? [],
    permitLoading: isLoading,
    permitIsValidating: isValidating,
    permitError: error,
  };
}

export function useGetOnePermit(id?: string) {
  const { data, error, isLoading } = useSWR<{ data: IPermit }>(
    id ? `${URL_Permit}/${id}` : null,
    fetcher
  );
  return {
    permitOne: data?.data || null,
    permitOneLoading: isLoading,
    permitOneError: !!error,
  };
}

//---------------------LEAVE-------------------------------
export function useGetAllLeave(params?: UseGetAllAttendanceParams) {
  const queryParams = new URLSearchParams();

  if (params?.from) queryParams.append('from', params.from);
  if (params?.to) queryParams.append('to', params.to);

  const url = queryParams.toString() ? `${URL_Leave}?${queryParams.toString()}` : URL_Leave;

  const { data, error, isLoading, isValidating } = useSWR<{ data: ILeave[] }>(url, fetcher);

  return {
    leave: data?.data ?? [],
    leaveLoading: isLoading,
    leaveIsValidating: isValidating,
    leaveError: error,
  };
}

export function useGetOneLeave(id?: string) {
  const {
    data: leaveRes,
    error: leaveError,
    isLoading: leaveLoading,
  } = useSWR<{ data: ILeave }>(id ? `${URL_Leave}/${id}` : null, fetcher, {
    shouldRetryOnError: false,
    revalidateOnFocus: false,
  });

  const leave = leaveRes?.data ?? null;
  const requesterEmployeeId = leave?.requester_id;

  const {
    data: usersRes,
    error: usersError,
    isLoading: usersLoading,
  } = useSWR<{ data: IUser[] }>(requesterEmployeeId ? URL_UsersByEmployee : null, fetcher, {
    shouldRetryOnError: false,
    revalidateOnFocus: false,
  });

  const userByEmployee = Array.isArray(usersRes?.data)
    ? usersRes.data.find((u) => u.id === requesterEmployeeId)
    : null;

  return {
    leaveOne: leave,
    userByEmployee,
    leaveOneLoading: leaveLoading || usersLoading,
    leaveOneError: !!leaveError || !!usersError,
  };
}

// function toFormData(data: ICreatePermit): FormData {
//   const fd = new FormData();

//   fd.append('type_code', data.type_code);
//   fd.append('type_id', data.type_id);

//   if (data.start_date) fd.append('start_date', data.start_date.toISOString());
//   if (data.end_date) fd.append('end_date', data.end_date.toISOString());
//   if (data.start_time) fd.append('start_time', data.start_time);
//   if (data.end_time) fd.append('end_time', data.end_time);
//   if (data.note) fd.append('note', data.note);
//   if (data.pic_user_id) fd.append('pic_user_id', data.pic_user_id);

//   if (data.attachments instanceof File) {
//     fd.append('attachments', data.attachments);
//   }

//   return fd;
// }

// export async function createPermit(data: ICreatePermit) {
//   if (!data.type_id || !data.type_code) return false;

//   try {
//     const res = await axios.post(
//       endpoints.permit.create,
//       toFormData(data)
//     );

//     await Promise.all([
//       mutate(endpoints.permit.list),
//       mutate(endpoints.permit.me),
//     ]);

//     return res.data;
//   } catch (error: any) {
//     console.error(
//       'Error saat membuat izin:',
//       error?.response?.data || error?.message
//     );
//     return false;
//   }
// }

//---------------------REQUEST TYPE-------------------------------
export type RequestTypeFilter = {
  kind?: 'PERMIT' | 'LEAVE' | 'BUSINESS_TRIP';
  status?: 'ACTIVE' | 'INACTIVE';
};
export function useGetRequestTypes(filter?: RequestTypeFilter) {
  const query = useMemo(() => {
    if (!filter) return '';

    const params = new URLSearchParams();

    if (filter.kind) params.set('kind', filter.kind);
    if (filter.status) params.set('status', filter.status);

    return `?${params.toString()}`;
  }, [filter]);

  const { data, error, isLoading, isValidating } = useSWR<{
    data: IRequestType[];
  }>(URL_RequestType + query, fetcher, options);

  return useMemo(
    () => ({
      types: data?.data || [],
      loading: isLoading,
      validating: isValidating,
      error,
    }),
    [data, isLoading, isValidating, error]
  );
}
//-------------------------------------------------
export type UseGetAllPositionLevelParams = BaseListParams;
export function useGetAllRequestType({
  page = 1,
  perPage = 10,
  search = '',
}: UseGetAllPositionLevelParams) {
  const queryParams = new URLSearchParams({
    page: page.toString(),
    per_page: perPage.toString(),
  });
  if (search) queryParams.append('search', search);

  const queryUrl = `${URL_RequestType}?${queryParams.toString()}`;
  const { data, error, isLoading, mutate } = useSWR<ApiResponse<IRequestType[]>>(queryUrl, () =>
    fetcher(queryUrl)
  );

  return {
    requestType: data?.data || [],
    meta: data?.meta,
    requestTypeLoading: isLoading,
    requestTypeError: error,
    refreshPositionLevel: mutate,
  };
}

//----------------------------------------------------------
export async function createRequestType(data: Partial<CreateRequestType>) {
  try {
    const res = await axios.post(URL_RequestType, data);
    await mutate((key) => typeof key === 'string' && key.startsWith(URL_RequestType));
    return res.data;
  } catch (error: any) {
    console.error('Error saat membuat tipe request:', error.response?.data || error.message);
    return false;
  }
}

//----------------------------------------------------------
export async function EditRequestType(id: string, data: Partial<UpdateRequestType>) {
  try {
    const res = await axios.patch(`${URL_RequestType}/${id}`, data);
    mutate(
      URL_RequestType,
      (existing: any) => {
        if (!existing?.data) return { data: [res.data] };
        return {
          ...existing,
          data: existing.data.map((item: any) => (item.id === id ? { ...item, ...data } : item)),
        };
      },
      false
    );

    await mutate((key) => typeof key === 'string' && key.startsWith(URL_RequestType));
    return res.data;
  } catch (error) {
    console.error(error);
    return false;
  }
}
//-----------------------------------------------------------------
export async function deleteRequestType(id: string) {
  try {
    const res = await axios.delete(`${URL_RequestType}/${id}`);
    await Promise.all([
      mutate(`${URL_RequestType}/${id}`),
      mutate((key) => typeof key === 'string' && key.startsWith(URL_RequestType)),
    ]);

    return { success: true, data: res.data };
  } catch (error: any) {
    console.error('Error saat menghapus tipe reuqest:', error.response?.data || error.message);
    return {
      success: false,
      message: error.response?.data?.message || 'Terjadi kesalahan saat menghapus tipe request.',
    };
  }
}

//---------------------BUSINESS TRIP-------------------------------
export function useGetAllBusinessTripsAdmin(params?: string) {
  const { data, error, isLoading, isValidating } = useSWR(
    URL_BusinessTrip_history_admin + (params ?? ''),
    fetcher,
    options
  );

  return {
    businessTrips: data?.data || [],
    meta: data?.meta,
    businessTripLoading: isLoading,
    businessTripIsValidating: isValidating,
    businessTripError: error,
  };
}

export function useGetOneBusinessTrip(id?: string) {
  const {
    data: tripRes,
    error: tripError,
    isLoading: tripLoading,
  } = useSWR<{ data: IBusinessTrip }>(id ? `${URL_BusinessTrip_Employee}/${id}` : null, fetcher, {
    shouldRetryOnError: false,
    revalidateOnFocus: false,
  });

  const businessTrip = tripRes?.data ?? null;

  const requesterEmployeeId = businessTrip?.requester_id;

  const {
    data: usersRes,
    error: usersError,
    isLoading: usersLoading,
  } = useSWR<{ data: IUser[] }>(requesterEmployeeId ? URL_UsersByEmployee : null, fetcher, {
    shouldRetryOnError: false,
    revalidateOnFocus: false,
  });

  const requester =
    requesterEmployeeId && Array.isArray(usersRes?.data)
      ? (usersRes.data.find((u) => u.id === requesterEmployeeId) ?? null)
      : null;
  const managerEmployeeId = businessTrip?.approvals?.find(
    (a) => a.approver_level === 'MANAGER'
  )?.approver_id;

  const manager =
    managerEmployeeId && Array.isArray(usersRes?.data)
      ? (usersRes.data.find((u) => u.id === managerEmployeeId) ?? null)
      : null;
  const userByEmployee = requester
    ? {
        ...requester,
        manager: manager ?? null,
      }
    : null;
  return {
    businessTripOne: businessTrip,
    userByEmployee,
    businessTripOneLoading: tripLoading || usersLoading,
    businessTripOneError: !!tripError || !!usersError,
  };
}

export function useGetOneBusinessTripHr(id?: string) {
  /* ===== Fetch Business Trip Detail (HR API) ===== */
  const {
    data: tripRes,
    error: tripError,
    isLoading: tripLoading,
  } = useSWR<{ data: IBusinessTrip }>(id ? `${URL_BusinessTrip_HR}/${id}` : null, fetcher, {
    shouldRetryOnError: false,
    revalidateOnFocus: false,
  });

  const businessTrip = tripRes?.data ?? null;

  /* ===== Requester Employee ID ===== */
  const requesterEmployeeId = businessTrip?.requester_id;

  /* ===== Fetch Users by Employee ===== */
  const {
    data: usersRes,
    error: usersError,
    isLoading: usersLoading,
  } = useSWR<{ data: IUser[] }>(requesterEmployeeId ? URL_UsersByEmployee : null, fetcher, {
    shouldRetryOnError: false,
    revalidateOnFocus: false,
  });

  /* ===== Find requester ===== */
  const requester =
    requesterEmployeeId && Array.isArray(usersRes?.data)
      ? (usersRes.data.find((u) => u.id === requesterEmployeeId) ?? null)
      : null;

  /* ===== Find manager (SAMA DENGAN HOOK EMPLOYEE) ===== */
  const managerEmployeeId = businessTrip?.approvals?.find(
    (a) => a.approver_level === 'MANAGER'
  )?.approver_id;

  const manager =
    managerEmployeeId && Array.isArray(usersRes?.data)
      ? (usersRes.data.find((u) => u.id === managerEmployeeId) ?? null)
      : null;

  /* ===== FINAL SHAPE (IDENTIK DENGAN HOOK BIASA) ===== */
  const userByEmployee = requester
    ? {
        ...requester,
        manager: manager ?? null,
      }
    : null;

  return {
    businessTripOne: businessTrip,
    userByEmployee,
    businessTripOneLoading: tripLoading || usersLoading,
    businessTripOneError: !!tripError || !!usersError,
  };
}

export function useGetOneBusinessTripFinance(id?: string) {
  /* ===== Fetch Business Trip Detail (FINANCE API) ===== */
  const {
    data: tripRes,
    error: tripError,
    isLoading: tripLoading,
  } = useSWR<{ data: IBusinessTrip }>(id ? `${URL_BusinessTrip_Finance}/${id}` : null, fetcher, {
    shouldRetryOnError: false,
    revalidateOnFocus: false,
  });

  const businessTrip = tripRes?.data ?? null;

  /* ===== Requester Employee ID ===== */
  const requesterEmployeeId = businessTrip?.requester_id;

  /* ===== Fetch Users by Employee ===== */
  const {
    data: usersRes,
    error: usersError,
    isLoading: usersLoading,
  } = useSWR<{ data: IUser[] }>(requesterEmployeeId ? URL_UsersByEmployee : null, fetcher, {
    shouldRetryOnError: false,
    revalidateOnFocus: false,
  });

  /* ===== Find requester ===== */
  const requester =
    requesterEmployeeId && Array.isArray(usersRes?.data)
      ? (usersRes.data.find((u) => u.id === requesterEmployeeId) ?? null)
      : null;

  /* ===== Find manager (SAMA DENGAN HR & EMPLOYEE) ===== */
  const managerEmployeeId = businessTrip?.approvals?.find(
    (a) => a.approver_level === 'MANAGER'
  )?.approver_id;

  const manager =
    managerEmployeeId && Array.isArray(usersRes?.data)
      ? (usersRes.data.find((u) => u.id === managerEmployeeId) ?? null)
      : null;

  /* ===== FINAL SHAPE (IDENTIK) ===== */
  const userByEmployee = requester
    ? {
        ...requester,
        manager: manager ?? null,
      }
    : null;

  return {
    businessTripOne: businessTrip,
    userByEmployee,
    businessTripOneLoading: tripLoading || usersLoading,
    businessTripOneError: !!tripError || !!usersError,
  };
}

//---------------------ANNUAL BALANCE LEAVE-------------------------------
//getAll
type UseGetAllAnnualLeaveParams = {
  search?: string;
  year?: number;
};

export function useGetAllAnnualLeave({ search = '', year }: UseGetAllAnnualLeaveParams) {
  const queryParams = new URLSearchParams();

  if (search) queryParams.append('search', search);
  if (year) queryParams.append('year', year.toString());

  const queryUrl = `${URL_Annual_Leave}?${queryParams.toString()}`;

  const { data, error, isLoading, mutate } = useSWR<ApiResponse<IAnnualLeaveBalance[]>>(
    queryUrl,
    () => fetcher(queryUrl)
  );

  const annualLeave = data?.data || [];

  const totalAllocatedUsers = annualLeave.length;

  const uniqueUserCount = new Set(annualLeave.map((item) => item.user_id)).size;

  return {
    annualLeave,
    totalAllocatedUsers,
    uniqueUserCount,
    annualLeaveLoading: isLoading,
    annualLeaveError: error,
    refreshAnnualLeave: mutate,
  };
}

type UseGetAllEmployeeParams = {
  year: number;
};

export function useGetAllEmployee({ year }: UseGetAllEmployeeParams) {
  /* ===== USERS ===== */
  const {
    data: userRes,
    error: userError,
    isLoading: userLoading,
    mutate: refreshUsers,
  } = useSWR<ApiResponse<IUser[]>>(`${URL_Users}?year=${year}`, fetcher);

  /* ===== ANNUAL LEAVE ===== */
  const {
    data: leaveRes,
    error: leaveError,
    isLoading: leaveLoading,
    mutate: refreshAnnualLeave,
  } = useSWR<ApiResponse<IAnnualLeaveBalance[]>>(`${URL_Annual_Leave}?year=${year}`, fetcher);

  const employees = React.useMemo(() => {
    const rawUsers = userRes?.data ?? [];
    const annualLeaves = leaveRes?.data ?? [];

    /** Map user_id -> quota_days */
    const leaveQuotaMap = new Map<string, number>();

    annualLeaves.forEach((leave) => {
      leaveQuotaMap.set(String(leave.user_id), leave.quota_days);
    });

    return rawUsers
      .filter((user) => {
        if (!user.contract) return false;
        if (user.contract.status !== 'ACTIVE') return false;
        return true;
      })
      .map((user) => {
        const userId = String(user.id);
        const quotaDays = leaveQuotaMap.get(userId) ?? 0;

        return {
          ...user,
          id: userId,
          quota_days: quotaDays,
          hasAnnualLeave: quotaDays > 0,
        };
      });
  }, [userRes?.data, leaveRes?.data]);

  return {
    employees,
    totalEmployees: employees.length,

    employeesLoading: userLoading || leaveLoading,
    employeesError: userError || leaveError,

    refreshEmployees: () => {
      refreshUsers();
      refreshAnnualLeave();
    },
  };
}

export function useGetEmployeesWithActiveContract(year: number, options?: any) {
  /* ===== GET USERS ===== */
  const {
    data: empData,
    error: empError,
    isLoading: empLoading,
    isValidating: empValidating,
  } = useSWR<{ data: IUser[] }>(URL_Users, fetcher, options);

  /* ===== GET CONTRACTS ===== */
  const {
    data: contractData,
    error: contractError,
    isLoading: contractLoading,
  } = useSWR<{ data: IContract[] }>(URL_Contract, fetcher);

  /* ===== GET ANNUAL LEAVE BY YEAR ===== */
  const {
    data: annualLeaveData,
    error: annualLeaveError,
    isLoading: annualLeaveLoading,
  } = useSWR<{ data: IAnnualLeaveBalance[] }>(`${URL_Annual_Leave}?year=${year}`, fetcher);

  const memoized = useMemo(() => {
    const employees = empData?.data ?? [];
    const contracts = contractData?.data ?? [];
    const annualLeaves = annualLeaveData?.data ?? [];

    /** Map last contract per user */
    const lastContractMap = new Map<string, IContract>();

    for (const contract of contracts) {
      const userId = contract.user.id;
      const existing = lastContractMap.get(userId);

      if (!existing || new Date(contract.created_at) > new Date(existing.created_at)) {
        lastContractMap.set(userId, contract);
      }
    }

    /** Map annual leave per user (by year) */
    const annualLeaveMap = new Map<string, IAnnualLeaveBalance>();
    for (const leave of annualLeaves) {
      annualLeaveMap.set(leave.user_id, leave);
    }

    /** Employee aktif + mapping status cuti */
    const employeesWithActiveContract = employees
      .map((emp) => {
        const lastContract = lastContractMap.get(emp.id);
        if (!lastContract || lastContract.status !== 'ACTIVE') return null;

        const annualLeave = annualLeaveMap.get(emp.id);

        return {
          ...emp,
          active_contract: lastContract,
          contract_type: lastContract.end_date ? 'PKWT' : 'KARTAP',

          // 👇 tambahan penting
          hasAnnualLeave: Boolean(annualLeave),
          annualLeave, // optional (kalau UI butuh detail)
        };
      })
      .filter(Boolean) as Array<
      IUser & {
        active_contract: IContract;
        contract_type: 'KARTAP' | 'PKWT';
        hasAnnualLeave: boolean;
        annualLeave?: IAnnualLeaveBalance;
      }
    >;

    return {
      employees: employeesWithActiveContract,
      totalEmployees: employeesWithActiveContract.length,

      // meta
      employeesLoading: empLoading || contractLoading || annualLeaveLoading,
      employeesIsValidating: empValidating,
      employeesError: empError || contractError || annualLeaveError,
    };
  }, [
    empData,
    contractData,
    annualLeaveData,
    empLoading,
    contractLoading,
    annualLeaveLoading,
    empValidating,
    empError,
    contractError,
    annualLeaveError,
  ]);

  return memoized;
}

//create
// api/annual-leave.ts
export async function createAnnualLeave(data: ICreateAnnualLeaveBalance) {
  const res = await axios.post(URL_Annual_Leave, data);

  await mutate((key) => typeof key === 'string' && key.startsWith(URL_Annual_Leave));
  return res.data;
}

//edit
export async function editAnnualLeave(id: string, data: Partial<IUpdateAnnualLeaveBalance>) {
  try {
    const res = await axios.patch(`${URL_Annual_Leave}/${id}`, data);

    await mutate((key) => typeof key === 'string' && key.startsWith(URL_Annual_Leave));

    return res.data;
  } catch (error) {
    throw error;
  }
}

// api/annual-leave.ts
export async function upsertAnnualLeave(payload: ICreateAnnualLeaveBalance) {
  // 1. Ambil semua existing annual leave
  const res = await axios.get<{ data: any[] }>(URL_Annual_Leave);

  const existing = res.data.data.find(
    (x) =>
      (x.user_id === payload.user_id || x.user?.id === payload.user_id) && x.year === payload.year
  );

  // ===== BELUM ADA → CREATE =====
  if (!existing) {
    const created = await createAnnualLeave(payload);
    return { action: 'created', data: created };
  }

  // ===== SUDAH ADA → CEK APA SAMA =====
  const isSame =
    existing.quota_days === payload.quota_days &&
    existing.valid_from === payload.valid_from &&
    existing.valid_until === payload.valid_until &&
    existing.note === payload.note;

  if (isSame) {
    return { action: 'skipped', data: existing };
  }

  // ===== SUDAH ADA & BEDA → UPDATE =====
  const updated = await editAnnualLeave(existing.id, {
    quota_days: payload.quota_days,
    valid_from: payload.valid_from,
    valid_until: payload.valid_until,
    // jangan reset sisa cuti kalau ga perlu
    remaining_days: existing.remaining_days,
    note: payload.note,
  });

  return { action: 'updated', data: updated };
}

//delete
export async function deleteAnnualLeave(id: string) {
  try {
    const res = await axios.delete(`${URL_Annual_Leave}/${id}`);
    await Promise.all([
      mutate(`${URL_Annual_Leave}/${id}`),
      mutate((key) => typeof key === 'string' && key.startsWith(URL_Annual_Leave)),
    ]);
    return res.data;
  } catch (error) {
    throw error;
  }
}
