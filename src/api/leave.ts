// ui-hris/src/api/leave.ts
import useSWR from 'swr';
import axiosInstance, { fetcher, endpoints } from '@/utils/axios';
import { HRIS_CDN_BASE } from '@/config-global';
import type { Leave, Paginated, LeaveAttachment, LeaveTypeCode, ILeave } from '@/types/leave';
import { IUser } from '@/types/employee';

const URL_Leave = endpoints.leave.leave;
const URL_UsersByEmployee = endpoints.user.byemployee;

/* =========================================
 * Helpers
 * ========================================= */

// Normalisasi path → URL absolut (CDN)
export const fileUrl = (path?: string | null) => {
  if (!path) return '';

  const v = String(path).trim();
  if (!v) return '';

  if (/^https?:\/\//i.test(v)) return v;

  const clean = v.replace(/^\/+/, '');
  return `${HRIS_CDN_BASE}/${clean}`;
};

const swrOptions = {
  revalidateIfStale: true,
  revalidateOnFocus: false,
  revalidateOnReconnect: false,
} as const;

const normalizeLeaves = (rows: Leave[] = []): Leave[] =>
  rows.map((lv) => ({
    ...lv,
    attachments: (lv.attachments || []).map((a: LeaveAttachment) => ({
      ...a,
      full_url: fileUrl(a.url),
    })),
  }));

export type LeaveTypeRow = {
  id: string;
  code: string;
  name: string;
  kind?: string;
};

/* =========================================
 * Request Type (kind = LEAVE) — fetch ALL pages
 * ========================================= */
async function getAllRequestTypes(params?: Record<string, any>) {
  const all: any[] = [];
  let page = 1;
  const per_page = 100;

  while (true) {
    const { data } = await axiosInstance.get(endpoints.requestType.list, {
      params: { per_page, page, ...(params || {}) },
    });

    const rows = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];
    all.push(...rows);

    const meta = data?.meta;
    if (!meta || !meta.has_next) break;
    page += 1;
  }

  return all;
}

let __leaveTypeCache: LeaveTypeRow[] | null = null;

export async function getLeaveTypes(): Promise<LeaveTypeRow[]> {
  if (__leaveTypeCache) return __leaveTypeCache;

  const rows = await getAllRequestTypes({ kind: 'LEAVE' });
  __leaveTypeCache = rows.map((r: any) => ({
    id: String(r.id ?? r.type_id),
    code: String(r.code ?? r.type_code),
    name: String(r.name ?? r.type_name),
    kind: String(r.kind || 'LEAVE'),
  }));

  return __leaveTypeCache;
}

export function useLeaveTypes() {
  const { data, error, isLoading, mutate } = useSWR<LeaveTypeRow[]>(
    [endpoints.requestType.list, { kind: 'LEAVE' }],
    getLeaveTypes,
    swrOptions
  );
  return {
    types: data ?? [],
    typesLoading: isLoading,
    typesError: error as any,
    refreshTypes: () => {
      __leaveTypeCache = null;
      return mutate();
    },
  };
}

/* =========================================
 * Lists & Detail
 * ========================================= */
export type LeaveQuery = {
  page?: number;
  per_page?: number;
  sort?: string;
  order?: 'asc' | 'desc';
  status?: string;
};

export type LeaveListResponse = Paginated<Leave>;

export const getMyLeaves = async (params?: LeaveQuery): Promise<LeaveListResponse> => {
  const { data } = await axiosInstance.get(endpoints.leave.me, { params });
  return { data: normalizeLeaves(data?.data || []), meta: data?.meta };
};

export const getLeaveListAdmin = async (params?: LeaveQuery): Promise<LeaveListResponse> => {
  const { data } = await axiosInstance.get(endpoints.leave.list, {
    params: { ...(params || {}), kind: 'LEAVE' },
  });
  return { data: normalizeLeaves(data?.data || []), meta: data?.meta };
};

export const getMyRequestLeaves = async (
  params?: LeaveQuery & { only_pending?: boolean }
): Promise<Paginated<Leave>> => {
  const { data } = await axiosInstance.get(endpoints.leave.requestMe, { params });
  return { data: normalizeLeaves(data?.data || []), meta: data?.meta };
};

export const getLeave = async (id: string): Promise<Leave> => {
  const { data } = await axiosInstance.get(endpoints.leave.detail(id));
  const lv: Leave = data?.data;
  return {
    ...lv,
    attachments: (lv.attachments || []).map((a: LeaveAttachment) => ({
      ...a,
      full_url: fileUrl(a.url),
    })),
  };
};

export const useLeaveDetail = (id?: string) => {
  const key = id ? [endpoints.leave.detail(id)] : null;
  const { data, error, isLoading, mutate } = useSWR<Leave>(
    key as any,
    async () => {
      const { data } = await axiosInstance.get(endpoints.leave.detail(id!));
      const lv: Leave = data?.data;
      return {
        ...lv,
        attachments: (lv.attachments || []).map((a: LeaveAttachment) => ({
          ...a,
          full_url: fileUrl(a.url),
        })),
      };
    },
    { revalidateOnFocus: false }
  );

  return {
    leave: data,
    leaveLoading: isLoading,
    leaveError: error as any,
    refreshLeave: mutate,
  };
};

/* =========================================
 * Resolve type_code -> type_id
 * ========================================= */
async function ensureTypeIdForCode(code?: LeaveTypeCode): Promise<string | undefined> {
  if (!code) return undefined;
  const list = await getLeaveTypes();
  const norm = String(code).trim().toUpperCase().replace(/-/g, '_');
  return list.find((t) => String(t.code).toUpperCase() === norm)?.id;
}

const isBlobList = (val: unknown): val is (File | Blob)[] =>
  Array.isArray(val) &&
  val.length > 0 &&
  typeof Blob !== 'undefined' &&
  val.every((x) => x instanceof Blob);

/* =========================================
 * Create / Approve / Reject
 * ========================================= */
type CreateLeavePayload = {
  type_id?: string;
  type_code?: LeaveTypeCode;

  // ✅ NEW (selang-seling)
  dates?: string[];

  // ✅ OLD (range fallback)
  start_date?: string;
  end_date?: string;

  minutes?: number | null;
  note?: string;
  pic_user_id?: string;

  attachments?: (File | Blob)[];
};

export const createLeave = async (payload: CreateLeavePayload): Promise<Leave> => {
  let resolvedTypeId = (payload as any).type_id;
  if (!resolvedTypeId && (payload as any).type_code) {
    resolvedTypeId = await ensureTypeIdForCode((payload as any).type_code);
  }

  if (!resolvedTypeId) {
    const available = (await getLeaveTypes()).map((t) => t.code).join(', ');
    throw new Error(
      `type_id tidak diketahui. Pilih jenis cuti yang valid. (tersedia: ${available})`
    );
  }

  const fd = new FormData();
  fd.set('type_id', String(resolvedTypeId));

  const dates = Array.isArray(payload.dates) ? payload.dates.filter(Boolean) : [];
  if (dates.length > 0) {
    // ✅ sesuai BE: dates[]
    dates.forEach((d) => fd.append('dates[]', String(d)));
  } else {
    // fallback untuk BE lama (range)
    if (!payload.start_date || !payload.end_date) {
      throw new Error('Tanggal cuti belum diisi. Tambahkan minimal 1 tanggal cuti.');
    }
    fd.set('start_date', payload.start_date);
    fd.set('end_date', payload.end_date);
  }

  if (payload.minutes !== undefined && payload.minutes !== null) {
    fd.set('minutes', String(payload.minutes));
  }

  if (payload.note) fd.set('note', payload.note);
  if ((payload as any).pic_user_id) fd.set('pic_user_id', (payload as any).pic_user_id);

  const maybeFiles = (payload as any).attachments;
  if (isBlobList(maybeFiles)) {
    (maybeFiles as (File | Blob)[]).forEach((f) => fd.append('attachments', f));
  }

  const { data } = await axiosInstance.post(endpoints.leave.create, fd, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data?.data as Leave;
};

export const approveLeave = async (id: string, note?: string) => {
  const { data } = await axiosInstance.post(endpoints.leave.approve(id), { note });
  return data?.data as Leave;
};

export const rejectLeave = async (id: string, note?: string) => {
  const { data } = await axiosInstance.post(endpoints.leave.reject(id), { note });
  return data?.data as Leave;
};

/* =========================================
 * Lists via SWR
 * ========================================= */
export const useMyLeaves = (params?: LeaveQuery) => {
  const key = [endpoints.leave.me, { params }] as const;
  const { data, error, isLoading, mutate } = useSWR<Paginated<Leave>>(
    key as any,
    fetcher,
    swrOptions
  );
  return {
    leaves: normalizeLeaves(data?.data || []),
    meta: data?.meta,
    leavesLoading: isLoading,
    leavesError: error as any,
    refreshLeaves: mutate,
  };
};

export const useMyRequestLeaves = (params?: LeaveQuery & { only_pending?: boolean }) => {
  const key = [endpoints.leave.requestMe, { params }] as const;
  const { data, error, isLoading, mutate } = useSWR<Paginated<Leave>>(
    key as any,
    fetcher,
    swrOptions
  );
  return {
    requestLeaves: normalizeLeaves(data?.data || []),
    meta: data?.meta,
    requestLoading: isLoading,
    requestError: error as any,
    refreshRequests: mutate,
  };
};

export const useLeaveHistory = (params?: LeaveQuery) => {
  const key = [endpoints.leave.history, { params }] as const;
  const { data, error, isLoading, mutate } = useSWR<Paginated<Leave>>(
    key as any,
    fetcher,
    swrOptions
  );
  return {
    history: normalizeLeaves(data?.data || []),
    meta: data?.meta,
    historyLoading: isLoading,
    historyError: error as any,
    refreshHistory: mutate,
  };
};

/* =========================================
 * Persetujuan Manager (SWR)
 * ========================================= */
export const useMyLeaveApprovals = (params?: LeaveQuery & { only_pending?: boolean }) => {
  const key = [endpoints.leave.requestMe, { params }] as const;
  const { data, error, isLoading, mutate } = useSWR<Paginated<Leave>>(
    key as any,
    fetcher,
    swrOptions
  );

  return {
    approvals: normalizeLeaves(data?.data || []),
    meta: data?.meta,
    approvalsLoading: isLoading,
    approvalsError: error as any,
    refreshApprovals: mutate,
  };
};

//===============================================================================================
export function useGetOneLeave(id?: string) {
  const {
    data: leaveRes,
    error: leaveError,
    isLoading: leaveLoading,
  } = useSWR<{ data: ILeave }>(id ? `${URL_Leave}/${id}` : null, fetcher);

  const leave = leaveRes?.data ?? null;
  const requesterId = leave?.requester?.id;

  const {
    data: userRes,
    error: userError,
    isLoading: userLoading,
  } = useSWR<{ data: IUser }>(
    requesterId ? `${URL_UsersByEmployee}/${requesterId}` : null,
    fetcher
  );

  return {
    leaveOne: leave,
    userByEmployee: userRes?.data ?? null,
    leaveOneLoading: leaveLoading || userLoading,
    leaveOneError: !!leaveError || !!userError,
  };
}
