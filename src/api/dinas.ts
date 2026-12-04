// ui-hris/src/api/dinas.ts
import axiosInstance, { endpoints } from '@/utils/axios';

import type {
  BusinessTrip,
  BusinessTripListQuery,
  BusinessTripListResponse,
  BusinessTripAttachment,
  BusinessTripReport,
  BusinessTripApprovalActionPayload,
  FinanceBusinessTripListQuery,
  BusinessTripFinancePayPayload, // legacy (kalau masih dipakai)
  BusinessTripReimbursement,
  BusinessTripReimbursementFormPayload,
  BusinessTripReimbursementListQuery,
  BusinessTripReimbursementListResponse,
  PageMeta,
  SortOrder,
  BusinessTripUpdateDestinationPayload,
} from '@/types/dinas';

type RawMeta = {
  total?: number;
  page?: number;
  per_page?: number;
  total_pages?: number;

  current_page?: number;
  last_page?: number;

  sort?: string | null;
  order?: SortOrder | null;

  // some APIs use dir
  dir?: SortOrder | null;

  // optional (BE kadang ada)
  has_next?: boolean;
  has_prev?: boolean;
};

/* ================== Meta mapper ================== */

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

function mapListQueryToParams(q?: BusinessTripListQuery) {
  if (!q) return undefined;
  return {
    search: q.search,
    user_id: q.userId,
    status: q.status,
    from: q.fromDate,
    to: q.toDate,
    approver_id: q.approverId,
    only_pending: q.onlyPending ? 1 : undefined,
    page: q.page,
    per_page: q.perPage,
    sort: q.sort,
    order: q.order,
  };
}

function mapReimbursementQueryToParams(q?: BusinessTripReimbursementListQuery) {
  if (!q) return undefined;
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

function pickArray<T = any>(body: any): T[] {
  if (!body) return [];

  // direct
  if (Array.isArray(body?.data)) return body.data as T[];
  if (Array.isArray(body?.items)) return body.items as T[];
  if (Array.isArray(body?.rows)) return body.rows as T[];
  if (Array.isArray(body?.records)) return body.records as T[];

  // nested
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

  // direct object (no wrapper)
  if (body && typeof body === 'object' && !('data' in body) && !('item' in body)) {
    return body as T;
  }

  // { data: ... }
  if (body && typeof body === 'object' && 'data' in body) {
    const v = (body as any).data;

    // { data: { data: {...} } }
    if (v && typeof v === 'object' && 'data' in v) return (v.data ?? null) as T | null;

    // { data: { item: {...} } }
    if (v && typeof v === 'object' && 'item' in v) return (v.item ?? null) as T | null;

    // { data: {...} }
    return (v ?? null) as T | null;
  }

  // { item: {...} }
  if (body && typeof body === 'object' && 'item' in body) {
    return ((body as any).item ?? null) as T | null;
  }

  return null;
}

/* ================== Small helpers ================== */

function safe(v: any) {
  return String(v ?? '').trim();
}

function toNumberSafe(v: any) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function isFile(v: any) {
  return typeof File !== 'undefined' && v instanceof File;
}

/* ================== FormData builders ================== */

function buildBusinessTripFormData(payload: any) {
  const fd = new FormData();

  // base
  if (payload?.type_id) fd.append('type_id', safe(payload.type_id));
  if (payload?.type_code) fd.append('type_code', safe(payload.type_code));

  if (payload?.start_date) fd.append('start_date', safe(payload.start_date));
  if (payload?.end_date) fd.append('end_date', safe(payload.end_date));
  if (payload?.start_time) fd.append('start_time', safe(payload.start_time));
  if (payload?.end_time) fd.append('end_time', safe(payload.end_time));

  if (payload?.destination != null) fd.append('destination', safe(payload.destination));
  if (payload?.note != null) fd.append('note', safe(payload.note));

  if (payload?.trip_note != null) fd.append('trip_note', safe(payload.trip_note));
  if (payload?.distance_km != null)
    fd.append('distance_km', String(toNumberSafe(payload.distance_km)));

  if (payload?.transport != null) fd.append('transport', safe(payload.transport));
  if (payload?.requires_company_vehicle != null)
    fd.append('requires_company_vehicle', String(!!payload.requires_company_vehicle));

  if (payload?.needs_cash_advance != null)
    fd.append('needs_cash_advance', String(!!payload.needs_cash_advance));

  if (payload?.grand_total != null)
    fd.append('grand_total', String(toNumberSafe(payload.grand_total)));

  if (payload?.pic_user_id) fd.append('pic_user_id', safe(payload.pic_user_id));

  // member_ids (repeat key)
  const memberIds = Array.isArray(payload?.member_ids) ? payload.member_ids : [];
  memberIds.forEach((id: any) => {
    const x = safe(id);
    if (x) fd.append('member_ids', x);
  });

  // advance_items
  const items = Array.isArray(payload?.advance_items) ? payload.advance_items : [];
  items.forEach((it: any, idx: number) => {
    const label = safe(it?.label);
    const amount = toNumberSafe(it?.amount);
    if (!label || amount <= 0) return;
    fd.append(`advance_items[${idx}][label]`, label);
    fd.append(`advance_items[${idx}][amount]`, String(amount));
  });

  // attachments (repeat key)
  const files = Array.isArray(payload?.attachments) ? payload.attachments : [];
  files.forEach((f: any) => {
    if (isFile(f)) fd.append('attachments', f);
  });

  return fd;
}

/* ================== Finance payloads ================== */

export type FinanceApproveAdvancePayload = {
  note?: string | null;
  items: Array<{ item_id: string; approved_amount: number | string }>;
};

export type FinancePayAdvancePayload = {
  amount: number | string;
  payment_method: 'CASH' | 'TRANSFER' | string;
  payment_date: string; // YYYY-MM-DD
  payment_ref?: string | null;
  note?: string | null;
  pay_to?: 'EMPLOYEE' | 'COMPANY' | 'VENDOR' | string;
  pay_to_member_id?: string | null;
  attachments?: File[];
};

export type FinanceRealizationPayload = {
  note?: string | null;
  items: Array<{ advance_item_id: string; realized_amount: number | string }>;
  attachments?: File[];
};

export type FinancePayRealizationPayload = {
  amount: number | string;
  payment_method: 'CASH' | 'TRANSFER' | string;
  payment_date: string; // YYYY-MM-DD
  payment_ref?: string | null;
  note?: string | null;
  pay_to?: 'EMPLOYEE' | 'COMPANY' | 'VENDOR' | string;
  pay_to_member_id?: string | null;
  attachments?: File[];
};

export type FinanceApproveReimbursementPayload = {
  note?: string | null;
  items: Array<{ expense_id: string; approved_amount: number | string }>;
};

export type FinancePayReimbursementPayload = {
  kind?: 'REIMBURSEMENT' | 'ADVANCE' | 'REALIZATION' | string;
  amount: number | string;
  payment_method: 'CASH' | 'TRANSFER' | string;
  payment_date: string; // YYYY-MM-DD
  payment_ref?: string | null;
  note?: string | null;
  pay_to?: 'EMPLOYEE' | 'COMPANY' | 'VENDOR' | string;
  pay_to_member_id?: string | null;
  attachments?: File[];
};

function buildFinancePayFormData(
  payload: FinancePayAdvancePayload | FinancePayRealizationPayload | FinancePayReimbursementPayload
) {
  const fd = new FormData();

  if ((payload as any)?.kind != null) fd.append('kind', safe((payload as any).kind));

  fd.append('amount', safe((payload as any).amount));
  fd.append('payment_method', safe((payload as any).payment_method));
  fd.append('payment_date', safe((payload as any).payment_date));

  if ((payload as any)?.payment_ref != null)
    fd.append('payment_ref', safe((payload as any).payment_ref));
  if ((payload as any)?.note != null) fd.append('note', safe((payload as any).note));

  if ((payload as any)?.pay_to != null) fd.append('pay_to', safe((payload as any).pay_to));
  if ((payload as any)?.pay_to_member_id != null)
    fd.append('pay_to_member_id', safe((payload as any).pay_to_member_id));

  const atts = Array.isArray((payload as any)?.attachments) ? (payload as any).attachments : [];
  atts.forEach((f: any) => {
    if (isFile(f)) fd.append('attachments', f);
  });

  return fd;
}

function buildFinanceRealizationFormData(payload: FinanceRealizationPayload) {
  const fd = new FormData();

  if (payload.note != null) fd.append('note', safe(payload.note));

  payload.items.forEach((it, idx) => {
    fd.append(`items[${idx}][advance_item_id]`, safe(it.advance_item_id));
    fd.append(`items[${idx}][realized_amount]`, safe(it.realized_amount));
  });

  const atts = Array.isArray(payload.attachments) ? payload.attachments : [];
  atts.forEach((f) => {
    if (isFile(f)) fd.append('attachments', f);
  });

  return fd;
}

/* ===========================================================
   EMPLOYEE
=========================================================== */

export async function getMyBusinessTrips(
  query?: BusinessTripListQuery
): Promise<BusinessTripListResponse> {
  const { data } = await axiosInstance.get<any>(endpoints.dinas.employee.me, {
    params: mapListQueryToParams(query),
  });

  const list = pickArray<BusinessTrip>(data);
  const meta = pickMeta(data);

  return { data: list, meta: meta ? mapMeta(meta) : undefined };
}

export async function getMyBusinessTripById(id: string): Promise<BusinessTrip> {
  const { data } = await axiosInstance.get<any>(endpoints.dinas.employee.detail(id));
  const obj = pickObject<BusinessTrip>(data);
  if (!obj) throw new Error('Data dinas tidak ditemukan');
  return obj;
}

export async function createBusinessTrip(payload: any) {
  const hasFiles =
    Array.isArray(payload?.attachments) &&
    payload.attachments.length > 0 &&
    payload.attachments.some((x: any) => isFile(x));

  const isFD = payload instanceof FormData;
  const bodyToSend = isFD ? payload : hasFiles ? buildBusinessTripFormData(payload) : payload;

  const { data } = await axiosInstance.post(endpoints.dinas.employee.create, bodyToSend, {
    headers: {},
  });
  return data;
}

export async function approveBusinessTripAsEmployee(
  id: string,
  payload: BusinessTripApprovalActionPayload
) {
  const { data } = await axiosInstance.post(endpoints.dinas.employee.approve(id), payload);
  return data;
}

export async function rejectBusinessTripAsEmployee(
  id: string,
  payload: BusinessTripApprovalActionPayload
) {
  const { data } = await axiosInstance.post(endpoints.dinas.employee.reject(id), payload);
  return data;
}

export async function cancelBusinessTripAsEmployee(
  id: string,
  payload: { reason?: string | null } = {}
) {
  const { data } = await axiosInstance.post(endpoints.dinas.employee.cancel(id), payload);
  return data;
}

/* ===== Proofs / Report ===== */

export async function getBusinessTripProofs(tripId: string): Promise<BusinessTripAttachment[]> {
  const { data } = await axiosInstance.get<any>(endpoints.dinas.employee.proofs(tripId));
  return pickArray<BusinessTripAttachment>(data);
}

export async function getBusinessTripReport(tripId: string): Promise<BusinessTripReport | null> {
  const { data } = await axiosInstance.get<any>(endpoints.dinas.employee.report(tripId));
  return pickObject<BusinessTripReport>(data);
}

/* ===========================================================
   HR (Approver)
=========================================================== */

export async function getBusinessTripsToApprove(
  query?: BusinessTripListQuery
): Promise<BusinessTripListResponse> {
  const { data } = await axiosInstance.get<any>(endpoints.dinas.hr.requestMe, {
    params: mapListQueryToParams(query),
  });

  const list = pickArray<BusinessTrip>(data);
  const meta = pickMeta(data);

  return { data: list, meta: meta ? mapMeta(meta) : undefined };
}

export async function getBusinessTripApprovalDetail(id: string): Promise<BusinessTrip> {
  const { data } = await axiosInstance.get<any>(endpoints.dinas.hr.detail(id));
  const obj = pickObject<BusinessTrip>(data);
  if (!obj) throw new Error('Detail dinas tidak ditemukan');
  return obj;
}

export async function getBusinessTripApprovalDetailFull(id: string): Promise<BusinessTrip> {
  const base = await getBusinessTripApprovalDetail(id);

  const [proofsRes, reportRes] = await Promise.allSettled([
    getBusinessTripProofs(id),
    getBusinessTripReport(id),
  ]);

  const proofs = proofsRes.status === 'fulfilled' ? proofsRes.value : [];
  const report = reportRes.status === 'fulfilled' ? (reportRes.value ?? null) : null;

  return {
    ...base,
    proofs,
    report,
    attachments: Array.isArray((base as any)?.attachments)
      ? (base as any).attachments
      : (base as any)?.proofs || (base as any)?.attachments || [],
  };
}

export async function approveBusinessTripAsHR(id: string, payload: any) {
  const { data } = await axiosInstance.post(endpoints.dinas.hr.approve(id), payload);
  return data;
}

export async function rejectBusinessTripAsHR(
  id: string,
  payload: BusinessTripApprovalActionPayload
) {
  const { data } = await axiosInstance.post(endpoints.dinas.hr.reject(id), payload);
  return data;
}

export async function updateBusinessTripDestinationAsHC(
  id: string,
  payload: BusinessTripUpdateDestinationPayload
): Promise<BusinessTrip> {
  const { data } = await axiosInstance.put<any>(endpoints.dinas.hr.updateDestination(id), payload);

  const obj = pickObject<BusinessTrip>(data);
  if (!obj) throw new Error('Gagal memperbarui destinasi dinas');
  return obj;
}

/* ===========================================================
   FINANCE
=========================================================== */

export async function getFinanceBusinessTrips(
  query?: FinanceBusinessTripListQuery
): Promise<BusinessTripListResponse> {
  const { data } = await axiosInstance.get<any>(endpoints.dinas.finance.list, {
    params: { ...mapListQueryToParams(query), type: query?.type },
  });

  const list = pickArray<BusinessTrip>(data);
  const meta = pickMeta(data);

  return { data: list, meta: meta ? mapMeta(meta) : undefined };
}

export async function getFinanceBusinessTripDetail(id: string): Promise<BusinessTrip> {
  const { data } = await axiosInstance.get<any>(endpoints.dinas.finance.detail(id));
  const obj = pickObject<BusinessTrip>(data);
  if (!obj) throw new Error('Detail finance dinas tidak ditemukan');
  return obj;
}

/** ✅ rekap/riwayat dinas finance (type=history) */
export async function getFinanceBusinessTripsHistory(
  query?: FinanceBusinessTripListQuery
): Promise<BusinessTripListResponse> {
  const { data } = await axiosInstance.get<any>(endpoints.dinas.finance.list, {
    params: { ...mapListQueryToParams(query), type: 'history' },
  });

  const list = pickArray<BusinessTrip>(data);
  const meta = pickMeta(data);

  return { data: list, meta: meta ? mapMeta(meta) : undefined };
}

export async function approveBusinessTripAdvance(
  advanceId: string,
  payload: FinanceApproveAdvancePayload
) {
  const { data } = await axiosInstance.post(
    endpoints.dinas.finance.approveAdvance(advanceId),
    payload
  );
  return data;
}

export async function payBusinessTripAdvance(advanceId: string, payload: FinancePayAdvancePayload) {
  const form = buildFinancePayFormData(payload);
  const { data } = await axiosInstance.post(endpoints.dinas.finance.payAdvance(advanceId), form, {
    headers: {},
  });
  return data;
}

export async function submitBusinessTripRealization(
  advanceId: string,
  payload: FinanceRealizationPayload | FormData
) {
  const form = payload instanceof FormData ? payload : buildFinanceRealizationFormData(payload);
  const { data } = await axiosInstance.post(endpoints.dinas.finance.realization(advanceId), form, {
    headers: {},
  });
  return data;
}

export async function payBusinessTripRealization(
  advanceId: string,
  payload: FinancePayRealizationPayload
) {
  const form = buildFinancePayFormData(payload);
  const { data } = await axiosInstance.post(
    endpoints.dinas.finance.payRealization(advanceId),
    form,
    {
      headers: {},
    }
  );
  return data;
}

/* ===========================================================
   REIMBURSEMENT
=========================================================== */

export async function createBusinessTripReimbursement(
  tripId: string,
  payload: BusinessTripReimbursementFormPayload
): Promise<BusinessTripReimbursement> {
  const form = new FormData();

  if (payload.note != null) form.append('note', payload.note);

  payload.items.forEach((item, index) => {
    form.append(`items[${index}][label]`, item.label);
    form.append(`items[${index}][amount]`, String(item.amount));
  });

  // attachments repeat key
  payload.attachments?.forEach((file) => {
    form.append('attachments', file);
  });

  const { data } = await axiosInstance.post<any>(
    endpoints.dinas.employee.reimbursementCreate(tripId),
    form,
    {
      headers: {},
    }
  );

  const obj = pickObject<BusinessTripReimbursement>(data);
  if (!obj) throw new Error('Gagal membuat reimbursement');
  return obj;
}

export async function getMyBusinessTripReimbursements(
  query?: BusinessTripReimbursementListQuery
): Promise<BusinessTripReimbursementListResponse> {
  const { data } = await axiosInstance.get<any>(endpoints.dinas.employee.reimbursementListMe, {
    params: mapReimbursementQueryToParams(query),
  });

  const list = pickArray<BusinessTripReimbursement>(data);
  const meta = pickMeta(data);

  return { data: list, meta: meta ? mapMeta(meta) : undefined };
}

export async function getMyBusinessTripReimbursementById(
  reimbursementId: string
): Promise<BusinessTripReimbursement> {
  const { data } = await axiosInstance.get<any>(
    endpoints.dinas.employee.reimbursementDetail(reimbursementId)
  );
  const obj = pickObject<BusinessTripReimbursement>(data);
  if (!obj) throw new Error('Detail reimbursement tidak ditemukan');
  return obj;
}

export async function getMyBusinessTripReimbursementByTripId(
  tripId: string,
  opts?: { perPage?: number }
): Promise<BusinessTripReimbursement | null> {
  const id = safe(tripId);
  if (!id) return null;

  const { data } = await axiosInstance.get<any>(endpoints.dinas.employee.reimbursementListMe, {
    params: mapReimbursementQueryToParams({
      page: 1,
      perPage: opts?.perPage ?? 50,
      sort: 'created_at',
      order: 'desc',
    } as any),
  });

  const list = pickArray<BusinessTripReimbursement>(data);

  const hit =
    list.find((r: any) => {
      const t =
        safe((r as any)?.trip_id) ||
        safe((r as any)?.business_trip_id) ||
        safe((r as any)?.tripId) ||
        safe((r as any)?.trip?.id);
      return t === id;
    }) ?? null;

  return hit;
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

export async function payBusinessTripReimbursement(
  reimbursementId: string,
  payload: FinancePayReimbursementPayload
) {
  const form = buildFinancePayReimbursementFormData(payload);

  const { data } = await axiosInstance.post(
    endpoints.dinas.finance.reimbursementPayment(reimbursementId),
    form,
    {
      headers: {},
    }
  );

  return data;
}

/* ================== Aliases ================== */

export const approveAdvance = approveBusinessTripAdvance;
export const payAdvance = payBusinessTripAdvance;
export const submitRealization = submitBusinessTripRealization;
export const payRealization = payBusinessTripRealization;

export const approveReimbursement = approveBusinessTripReimbursement;
export const payReimbursement = payBusinessTripReimbursement;

export type { BusinessTripFinancePayPayload };
