// ui-hris/src/api/reimbursement.ts
import axiosInstance, { endpoints } from '@/utils/axios';
import type {
  Reimbursement,
  ReimbursementListQuery,
  ReimbursementListResponse,
  ReimbursementCreatePayload,
  FinanceApproveReimbursementPayload,
  FinancePayReimbursementPayload,
  PageMeta,
  SortOrder,
} from '@/types/reimbursement';

/**
 * Finance list API butuh query param `type`.
 * Contoh:
 * /v1/business-trip/finance?type=reimbursement_queue
 * /v1/business-trip/finance?type=reimbursement_payment_queue
 */
export type FinanceReimbursementType =
  | 'reimbursement_queue'
  | 'reimbursement_payment_queue'
  | string;

type RawMeta = {
  total?: number;
  page?: number;
  per_page?: number;
  total_pages?: number;
  current_page?: number;
  last_page?: number;
  sort?: string | null;
  order?: SortOrder | null;
  dir?: SortOrder | null;
};

function mapMeta(raw?: RawMeta): PageMeta {
  return {
    total: raw?.total ?? 0,
    page: raw?.page ?? raw?.current_page ?? 1,
    perPage: raw?.per_page ?? 10,
    totalPages: raw?.total_pages ?? raw?.last_page ?? 1,
    sort: raw?.sort ?? null,
    order: (raw?.order ?? raw?.dir ?? null) as any,
  };
}

function pickArray<T = any>(body: any): T[] {
  if (!body) return [];
  if (Array.isArray(body?.data)) return body.data as T[];
  if (Array.isArray(body?.items)) return body.items as T[];
  if (Array.isArray(body?.rows)) return body.rows as T[];
  if (Array.isArray(body?.records)) return body.records as T[];
  if (Array.isArray(body?.data?.data)) return body.data.data as T[];
  if (Array.isArray(body?.data?.items)) return body.data.items as T[];
  if (Array.isArray(body?.data?.rows)) return body.data.rows as T[];
  if (Array.isArray(body?.data?.records)) return body.data.records as T[];
  if (Array.isArray(body)) return body as T[];
  return [];
}

function pickMeta(body: any): RawMeta | undefined {
  if (!body) return undefined;
  if (body?.meta) return body.meta as RawMeta;
  if (body?.data?.meta) return body.data.meta as RawMeta;
  return undefined;
}

function pickObject<T = any>(body: any): T | null {
  if (!body) return null;

  if (body && typeof body === 'object' && !('data' in body) && !('item' in body)) {
    return body as T;
  }

  if (body && typeof body === 'object' && 'data' in body) {
    const v = (body as any).data;
    if (v && typeof v === 'object' && 'data' in v) return (v.data ?? null) as T | null;
    if (v && typeof v === 'object' && 'item' in v) return (v.item ?? null) as T | null;
    return (v ?? null) as T | null;
  }

  if (body && typeof body === 'object' && 'item' in body) {
    return ((body as any).item ?? null) as T | null;
  }

  return null;
}

function safe(v: any) {
  return String(v ?? '').trim();
}

function isFile(v: any) {
  return typeof File !== 'undefined' && v instanceof File;
}

function mapReimbursementQueryToParams(q?: ReimbursementListQuery) {
  if (!q) return undefined;

  // NOTE: ini masih generic, dipakai employee & finance
  return {
    page: q.page,
    per_page: q.perPage,
    sort: q.sort,
    order: q.order,
    from: q.from,
    to: q.to,
    status: q.status,
    search: q.search,
  };
}

/** ✅ normalizer biar UI punya created_at di level reimbursement */
function normalizeReimbursement(r: any): Reimbursement {
  const items = Array.isArray(r?.items) ? r.items : [];

  const createdAtFromItem =
    items.find((x: any) => x?.created_at)?.created_at ??
    items.find((x: any) => x?.createdAt)?.createdAt ??
    null;

  return {
    ...r,
    items,
    created_at: r?.created_at ?? r?.createdAt ?? createdAtFromItem ?? undefined,
    updated_at:
      r?.updated_at ??
      r?.updatedAt ??
      items.find((x: any) => x?.updated_at)?.updated_at ??
      undefined,
  };
}

/* ===================== FormData builders ===================== */

function buildReimbursementCreateFormData(payload: ReimbursementCreatePayload) {
  const fd = new FormData();

  if (payload.note != null) fd.append('note', safe(payload.note));

  const items = Array.isArray(payload.reimbursement_items) ? payload.reimbursement_items : [];
  items.forEach((it, idx) => {
    const label = safe(it?.label);
    const amount = safe(it?.amount);
    if (!label || Number(amount) <= 0) return;

    fd.append(`reimbursement_items[${idx}].label`, label);
    fd.append(`reimbursement_items[${idx}].amount`, amount);
  });

  const atts = Array.isArray(payload.attachments) ? payload.attachments : [];
  atts.forEach((f) => {
    if (isFile(f)) fd.append('attachments', f);
  });

  return fd;
}

function buildFinancePayReimbursementFormData(payload: FinancePayReimbursementPayload) {
  const fd = new FormData();

  if (payload.kind != null) fd.append('kind', safe(payload.kind));
  if (payload.amount != null) fd.append('amount', safe(payload.amount));

  fd.append('payment_method', safe(payload.payment_method));
  fd.append('payment_date', safe(payload.payment_date));

  if (payload.payment_ref != null) fd.append('payment_ref', safe(payload.payment_ref));
  if (payload.note != null) fd.append('note', safe(payload.note));
  if (payload.pay_to != null) fd.append('pay_to', safe(payload.pay_to));
  if (payload.pay_to_member_id != null)
    fd.append('pay_to_member_id', safe(payload.pay_to_member_id));

  const atts = Array.isArray(payload.attachments) ? payload.attachments : [];
  atts.forEach((f) => {
    if (isFile(f)) fd.append('attachments', f);
  });

  return fd;
}

/* ===================== EMPLOYEE ===================== */

export async function createBusinessTripReimbursement(payload: ReimbursementCreatePayload) {
  const form = buildReimbursementCreateFormData(payload);

  const { data } = await axiosInstance.post<any>(
    endpoints.dinas.employee.reimbursementCreate(payload.tripId),
    form,
    { headers: {} }
  );

  const obj = pickObject<Reimbursement>(data);
  return normalizeReimbursement(obj ?? (data as Reimbursement));
}

export async function getMyBusinessTripReimbursements(
  query?: ReimbursementListQuery
): Promise<ReimbursementListResponse> {
  const { data } = await axiosInstance.get<any>(endpoints.dinas.employee.reimbursementListMe, {
    params: mapReimbursementQueryToParams(query),
  });

  const rawList = pickArray<any>(data);
  const list = rawList.map(normalizeReimbursement);

  const meta = pickMeta(data);
  return { data: list, meta: meta ? mapMeta(meta) : undefined };
}

export async function getMyBusinessTripReimbursementById(reimbursementId: string) {
  const { data } = await axiosInstance.get<any>(
    endpoints.dinas.employee.reimbursementDetail(reimbursementId)
  );

  const obj = pickObject<Reimbursement>(data);
  if (!obj) throw new Error('Detail reimbursement tidak ditemukan');

  return normalizeReimbursement(obj);
}

/* ===================== FINANCE ===================== */

/**
 * ✅ FIX UTAMA:
 * backend butuh `type=reimbursement_queue` untuk page Reimbursement
 * dan `type=reimbursement_payment_queue` untuk page Need Pay Reimbursement.
 */
export async function getFinanceBusinessTripReimbursements(
  query?: ReimbursementListQuery,
  type: FinanceReimbursementType = 'reimbursement_queue'
): Promise<ReimbursementListResponse> {
  const params = {
    ...(mapReimbursementQueryToParams(query) || {}),
    type, // <--- INI YANG SELAMA INI KURANG
  };

  const { data } = await axiosInstance.get<any>(endpoints.dinas.finance.list, { params });

  const rawList = pickArray<any>(data);
  const list = rawList.map(normalizeReimbursement);

  const meta = pickMeta(data);
  return { data: list, meta: meta ? mapMeta(meta) : undefined };
}

export async function getFinanceBusinessTripReimbursementById(reimbursementId: string) {
  const { data } = await axiosInstance.get<any>(endpoints.dinas.finance.detail(reimbursementId));

  const obj = pickObject<Reimbursement>(data);
  if (!obj) throw new Error('Detail reimbursement tidak ditemukan');

  return normalizeReimbursement(obj);
}

export async function approveBusinessTripReimbursement(
  reimbursementId: string,
  payload: FinanceApproveReimbursementPayload
) {
  const { data } = await axiosInstance.post(
    endpoints.dinas.finance.approveReimbursement(reimbursementId),
    payload
  );
  return data;
}

export async function payBusinessTripReimbursement(
  reimbursementId: string,
  payload: FinancePayReimbursementPayload
) {
  const form = buildFinancePayReimbursementFormData(payload);

  const { data } = await axiosInstance.post(
    endpoints.dinas.finance.reimbursementPayment(reimbursementId),
    form,
    { headers: {} }
  );

  return data;
}
