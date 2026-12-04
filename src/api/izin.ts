// ui-hris/src/api/izin.ts
import axiosInstance from '@/utils/axios';
import type { AxiosProgressEvent } from 'axios';
import type {
  Izin,
  IzinListParams,
  IzinListResponse,
  IzinDetailResponse,
  IzinCreateResponse,
  IzinActionResponse,
  CreateIzinBody,
} from '@/types/izin';

function defaultMeta(len: number) {
  return {
    page: 1,
    per_page: len,
    total: len,
    total_pages: 1,
    has_next: false,
    has_prev: false,
  };
}

function normalizeListPayload(raw: any): { data: Izin[]; meta: any } {
  // array langsung
  if (Array.isArray(raw)) return { data: raw, meta: defaultMeta(raw.length) };

  const listKeys = ['data', 'items', 'rows', 'records', 'result', 'content'] as const;
  for (const k of listKeys) {
    if (Array.isArray(raw?.[k])) {
      const arr = raw[k];
      return { data: arr, meta: raw?.meta ?? defaultMeta(arr.length) };
    }
  }

  // nested 1x: { data: { items/rows/records/data } }
  if (raw?.data && typeof raw.data === 'object') {
    for (const k of [...listKeys, 'data'] as const) {
      const arr = raw.data?.[k];
      if (Array.isArray(arr)) {
        return { data: arr, meta: raw.data?.meta ?? raw.meta ?? defaultMeta(arr.length) };
      }
    }
  }

  // nested 2x: { data: { data: { items: [] } } }
  if (raw?.data?.data && typeof raw.data.data === 'object') {
    for (const k of [...listKeys, 'data'] as const) {
      const arr = raw.data.data?.[k];
      if (Array.isArray(arr)) {
        return {
          data: arr,
          meta: raw.data.data?.meta ?? raw.data?.meta ?? raw.meta ?? defaultMeta(arr.length),
        };
      }
    }
  }

  return { data: [], meta: defaultMeta(0) };
}

/** Buang param undefined/kosong supaya query clean */
function normalizeListParams(p?: IzinListParams) {
  if (!p) return undefined;
  const out: Record<string, string | number> = {};
  (
    ['page', 'per_page', 'status', 'jenis', 'sort', 'order', 'q', 'start_date', 'end_date'] as const
  ).forEach((k) => {
    const v = p[k];
    if (v !== undefined && v !== null && v !== '' && v !== 'ALL') out[k] = v as any;
  });
  return out;
}

/* =======================================
 * LISTS (Employee scope = /me)
 * =======================================
 */

/** List izin milik user login */
export async function getIzinMe(params?: IzinListParams): Promise<IzinListResponse> {
  const { data: raw } = await axiosInstance.get(`v1/permit/me`, {
    params: normalizeListParams(params),
  });
  const { data, meta } = normalizeListPayload(raw);
  return { data, meta };
}

export async function getIzinListAdmin(params?: IzinListParams): Promise<IzinListResponse> {
  const { data: raw } = await axiosInstance.get(`v1/permit`, {
    params: normalizeListParams(params),
  });
  const { data, meta } = normalizeListPayload(raw);
  return { data, meta };
}

/** Opsional: list yang “diminta oleh saya” jika BE menyediakan */
export async function getIzinRequestMe(params?: IzinListParams): Promise<IzinListResponse> {
  const { data: raw } = await axiosInstance.get(`v1/permit/request-me`, {
    params: normalizeListParams(params),
  });
  const { data, meta } = normalizeListPayload(raw);
  return { data, meta };
}

/** Opsional: riwayat izin saya */
export async function getIzinHistory(params?: IzinListParams): Promise<IzinListResponse> {
  const { data: raw } = await axiosInstance.get(`v1/permit/history`, {
    params: normalizeListParams(params),
  });
  const { data, meta } = normalizeListPayload(raw);
  return { data, meta };
}

export async function getIzinDetail(id: string): Promise<IzinDetailResponse> {
  const safeId = encodeURIComponent(id);
  try {
    const { data } = await axiosInstance.get<IzinDetailResponse>(`/v1/permit/${safeId}`);
    return data;
  } catch (err: any) {
    const status = err?.status || err?.response?.status;
    if (status === 403 || status === 404) {
      const { data } = await axiosInstance.get<IzinDetailResponse>(`/v1/permit/${safeId}`);
      return data;
    }
    throw err;
  }
}

export async function createIzin(
  payload: CreateIzinBody,
  opts?: { onUploadProgress?: (pe: AxiosProgressEvent) => void }
): Promise<IzinCreateResponse>;
export async function createIzin(
  payload: FormData,
  opts?: { onUploadProgress?: (pe: AxiosProgressEvent) => void }
): Promise<IzinCreateResponse>;
export async function createIzin(
  payload: CreateIzinBody | FormData,
  opts?: { onUploadProgress?: (pe: AxiosProgressEvent) => void }
): Promise<IzinCreateResponse> {
  const fd = payload instanceof FormData ? payload : buildFormData(payload);
  const { data } = await axiosInstance.post<IzinCreateResponse>(`/v1/permit`, fd, {
    headers: {}, // biar axios auto-set boundary
    withCredentials: true,
    onUploadProgress: opts?.onUploadProgress,
  });
  return data;
}

/* =======================================
 * ACTIONS (biasanya admin/HR)
 * =======================================
 */
export async function approveIzin(id: string, note?: string) {
  const payload = note?.trim() ? { note: note.trim() } : undefined;

  const { data } = await axiosInstance.post<IzinActionResponse>(
    `/v1/permit/${encodeURIComponent(id)}/approve`,
    payload
  );

  return data;
}

export async function rejectIzin(id: string, reason?: string) {
  const { data } = await axiosInstance.post<IzinActionResponse>(
    `/v1/permit/${encodeURIComponent(id)}/reject`,
    { reason }
  );
  return data;
}

/* =======================================
 * Helpers
 * =======================================
 */
function buildFormData(b: CreateIzinBody) {
  const fd = new FormData();
  fd.append('type_code', b.type_code);

  if (b.type_id !== undefined && b.type_id !== null) {
    fd.append('type_id', String(b.type_id));
  }

  fd.append('start_date', b.start_date);
  fd.append('end_date', b.end_date);
  if (b.start_time) fd.append('start_time', b.start_time);
  if (b.end_time) fd.append('end_time', b.end_time);
  if (b.note) fd.append('note', b.note);
  if (b.pic_user_id) fd.append('pic_user_id', b.pic_user_id);
  if (b.attachments?.length) for (const f of b.attachments) fd.append('attachments', f);
  return fd;
}
