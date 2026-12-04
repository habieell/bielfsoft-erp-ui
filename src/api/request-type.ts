// src/api/request-type.ts
import axiosInstance, { endpoints } from '@/utils/axios';
import type {
  RequestType,
  RequestTypeListResponse,
  RequestTypeDetailResponse,
  RequestTypeCreateBody,
  RequestTypeUpdateBody,
} from '@/types/request-type';

function normalizeList(raw: any): RequestTypeListResponse {
  // case: langsung array
  if (Array.isArray(raw)) {
    return {
      data: raw as RequestType[],
      meta: {
        page: 1,
        per_page: raw.length,
        total: raw.length,
        total_pages: 1,
        has_next: false,
        has_prev: false,
      },
    };
  }

  // ✅ case: backend lu { status, message, data: [], meta }
  if (Array.isArray(raw?.data)) {
    return {
      data: raw.data as RequestType[],
      meta: raw?.meta,
    };
  }

  // fallback: nested formats
  const base = raw?.data ?? raw;
  const list =
    base?.data || base?.items || base?.rows || base?.records || base?.result || base?.content || [];

  return {
    data: (Array.isArray(list) ? list : []) as RequestType[],
    meta: base?.meta ?? raw?.meta,
  };
}

/** List semua request type (permit, cuti, dll) */
export async function getRequestTypeList(params?: {
  page?: number;
  per_page?: number;
  status?: string;
  category?: string;
  q?: string;
}): Promise<RequestTypeListResponse> {
  const { data } = await axiosInstance.get(endpoints.requestType.list, { params });
  return normalizeList(data);
}

/** Ambil detail satu request type by ID */
export async function getRequestTypeDetail(
  id: string | number
): Promise<RequestTypeDetailResponse> {
  const { data } = await axiosInstance.get(
    endpoints.requestType.detail(encodeURIComponent(String(id)))
  );
  return data;
}

/** Create – biasanya cuma dipakai di panel admin master data */
export async function createRequestType(
  body: RequestTypeCreateBody
): Promise<RequestTypeDetailResponse> {
  const { data } = await axiosInstance.post(endpoints.requestType.create, body);
  return data;
}

/** Update */
export async function updateRequestType(
  id: string | number,
  body: RequestTypeUpdateBody
): Promise<RequestTypeDetailResponse> {
  const { data } = await axiosInstance.put(
    endpoints.requestType.update(encodeURIComponent(String(id))),
    body
  );
  return data;
}

/** Delete */
export async function deleteRequestType(id: string | number): Promise<void> {
  await axiosInstance.delete(endpoints.requestType.delete(encodeURIComponent(String(id))));
}
