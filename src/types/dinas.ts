import { HRIS_CDN_BASE } from '@/config-global';
// ui-hris/src/types/dinas.ts
import type { IUser } from '@/types/employee';

export type SortOrder = 'ASC' | 'DESC' | 'asc' | 'desc';

export type PageMeta = {
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
  sort: string | null;
  order: SortOrder | null;
};

export type BusinessTripListQuery = {
  page?: number;
  perPage?: number;

  search?: string;
  status?: string;

  fromDate?: string;
  toDate?: string;

  userId?: string;

  approverId?: string;
  onlyPending?: boolean;

  sort?: 'created_at' | 'updated_at' | 'start_date' | 'end_date' | string;
  order?: SortOrder;
};

export type FinanceBusinessTripListQuery = BusinessTripListQuery & {
  type?: 'request_me' | 'list' | 'history' | string;
};

export type BusinessTripListResponse = {
  data: BusinessTrip[];
  meta?: PageMeta;
};

export type BusinessTripStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'CANCELED'
  | 'DONE'
  | string;

export type TripTransportCode =
  | 'COMPANY_VEHICLE'
  | 'PRIVATE_VEHICLE'
  | 'PUBLIC_TRANSPORT'
  | 'OTHER'
  | string;

export type BusinessTripTypeInfo = {
  id?: string;
  code?: string;
  name?: string;
  kind?: string; //jenis request.
};

export type BusinessTripDetail = {
  id?: string | null;

  request_id?: string | null;
  trip_region?: string | null;
  trip_destination?: string | null;

  trip_distance_km?: number | null;

  requires_company_vehicle?: boolean | null;

  driver_user_id?: string | null;
  driver?: IUser | null;

  transport?: TripTransportCode | null;
  vehicle_plate?: string | null;

  note?: string | null;

  needs_cash_advance?: boolean | null;
  cash_advance_amount?: number | null;
  cash_advance_note?: string | null;

  /** beberapa BE pakai distance_km */
  distance_km?: number | null;

  /** backend kadang kirim grand_total */
  grand_total?: number | null;

  created_at?: string;
  updated_at?: string;
};

/** Member dinas: PIC / MEMBER / DRIVER dll */
export type BusinessTripMemberRole = 'PIC' | 'MEMBER' | 'DRIVER' | string;

export type BusinessTripMember = {
  id?: string;

  user_id?: string;
  user?: IUser | null;

  role?: BusinessTripMemberRole;

  created_at?: string;
  updated_at?: string;
};

/** Approval chain: manager/director/hr/finance etc */
export type BusinessTripApprovalStatus =
  | 'PENDING'
  | 'APPROVE'
  | 'REJECT'
  | 'APPROVED'
  | 'REJECTED'
  | 'SKIPPED'
  | string;

export type BusinessTripApproverLevel = 'MANAGER' | 'DIRECTOR' | 'HC' | 'HR' | 'FINANCE' | string;

export type BusinessTripApproval = {
  id?: string;

  step_order?: number | null;

  approver_level?: BusinessTripApproverLevel | null;

  approver_id?: string | null;
  approver?: IUser | null;

  status?: BusinessTripApprovalStatus | null;

  note?: string | null;

  /** BE kamu pakai decided_at */
  decided_at?: string | null;

  /** fallback (kalau ada) */
  action_at?: string | null;

  created_at?: string;
  updated_at?: string;
};

export type BusinessTripAttachment = {
  id: string;

  url: string;
  filename: string;
  created_at: string;
};

export type BusinessTripReport = {
  summary?: string | null;
  detail?: string | null;

  created_at?: string;
  updated_at?: string;
};

export type BusinessTripAdvanceItem = {
  id?: string;
  label?: string | null;

  amount?: number | null;
  approved_amount?: number | null;
  realized_amount?: number | null;

  created_at?: string;
  updated_at?: string;
};

export type BusinessTripAdvance = {
  id: string;

  requested_by?: string;

  amount?: number | null;
  approved_amount?: number | null;
  realized_amount?: number | null;
  difference_amount?: number | null;

  difference_direction?: 'UNDER' | 'OVER' | 'EXCESS' | string | null;

  currency_code?: string | null;

  reason?: string | null;

  status?: 'PENDING' | 'APPROVED' | 'PAID' | 'DISBURSED' | 'REALIZED' | 'REJECTED' | string;
  realization_status?: 'DRAFT' | 'SUBMITTED' | 'VERIFIED' | string;

  approved_by?: string | null;
  approved_at?: string | null;

  finance_verified_by?: string | null;
  finance_verified_at?: string | null;

  realization_submitted_at?: string | null;
  realization_verified_by?: string | null;
  realization_verified_at?: string | null;

  disbursed_at?: string | null;

  payment_method?: string | null;
  payment_ref?: string | null;

  items?: BusinessTripAdvanceItem[];

  created_at?: string;
  updated_at?: string;
};

export type BusinessTripExpense = {
  id?: string;
  request_id?: string;

  expense_category?: string | null;
  expense_amount?: number | null;
  approved_amount?: number | null;

  currency_code?: string | null;

  payer_type?: 'ADVANCE' | 'EMPLOYEE' | 'COMPANY' | string | null;
  pay_to?: 'EMPLOYEE' | 'COMPANY' | 'VENDOR' | string | null;

  receipt_url?: string | null;
  note?: string | null;

  is_realization?: boolean | null;

  tax_amount?: number | null;
  status?: 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'PAID' | 'REJECTED' | string;

  paid_at?: string | null;
  paid_by?: string | null;

  payment_method?: string | null;
  payment_ref?: string | null;

  created_at?: string;
  updated_at?: string;
};

export type BusinessTripFinancePaymentAttachment = {
  id: string;
  payment_id?: string;
  url: string;
  filename: string;
  note?: string | null;
  created_at: string;
};

export type BusinessTripFinancePayment = {
  id?: string;
  request_id?: string;

  advance_id?: string | null;
  expense_id?: string | null;

  kind?: 'ADVANCE' | 'REALIZATION' | 'REIMBURSEMENT' | string;
  pay_to?: 'EMPLOYEE' | 'COMPANY' | 'VENDOR' | string;

  amount?: number | null;
  currency_code?: string | null;

  payment_method?: string | null;
  payment_date?: string | null;
  payment_ref?: string | null;
  note?: string | null;

  created_by?: string | null;
  created_at?: string;

  attachments?: BusinessTripFinancePaymentAttachment[];
};

/* ===================== Trip Reimbursement (BE version) ===================== */

export type BusinessTripTripReimbursementItem = {
  expense_id: string;
  amount: number;
  approved_amount?: number | null;
  currency_code?: string | null;
  note?: string | null;
  receipt_url?: string | null;
  status?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type BusinessTripTripReimbursementAttachment = {
  id: string;
  reimbursement_id?: string;
  url: string;
  filename: string;
  note?: string | null;
  created_at: string;
};

export type BusinessTripTripReimbursement = {
  id: string;

  request_id?: string;
  requested_by?: string;

  total_amount?: number | null;
  approved_amount?: number | null;
  currency_code?: string | null;

  pay_to?: 'EMPLOYEE' | 'COMPANY' | 'VENDOR' | string | null;
  status?: 'PENDING' | 'APPROVED' | 'PAID' | 'REJECTED' | string;

  note?: string | null;

  items?: BusinessTripTripReimbursementItem[];
  attachments?: BusinessTripTripReimbursementAttachment[];

  created_at?: string;
  updated_at?: string;
};

/* ===================== Reimbursement (form/list yg employee create) ===================== */

export type BusinessTripReimbursementItem = {
  id?: string;
  label: string;
  amount: number;

  approved_amount?: number | null;
  realized_amount?: number | null;

  created_at?: string;
  updated_at?: string;
};

export type BusinessTripReimbursement = {
  id: string;

  trip_id?: string;

  note?: string | null;

  status?: 'PENDING' | 'APPROVED' | 'PAID' | 'REJECTED' | string;

  items?: BusinessTripReimbursementItem[];
  attachments?: BusinessTripAttachment[];

  created_at?: string;
  updated_at?: string;
};

export type BusinessTripReimbursementListQuery = {
  page?: number;
  perPage?: number;
  sort?: string;
  order?: SortOrder;

  from?: string;
  to?: string;

  status?: string;
  search?: string;
};

export type BusinessTripReimbursementListResponse = {
  data: BusinessTripReimbursement[];
  meta?: PageMeta;
};

/* ===================== Main entity ===================== */

export type BusinessTrip = {
  id: string;

  kind?: string;
  status?: BusinessTripStatus;

  requester_id?: string | null;
  requester?: IUser | null;

  user?: IUser | null;

  pic_user_id?: string | null;

  type_id?: string | null;
  type_info?: BusinessTripTypeInfo | null;

  start_date?: string | null;
  end_date?: string | null;
  start_time?: string | null;
  end_time?: string | null;

  minutes?: number | null;

  note?: string | null;

  is_canceled?: boolean;
  cancel_reason?: string | null;

  trip_detail?: BusinessTripDetail | null;

  members?: BusinessTripMember[];

  approvals?: BusinessTripApproval[];

  proofs?: BusinessTripAttachment[];
  attachments?: BusinessTripAttachment[];

  report?: BusinessTripReport | null;

  advance?: BusinessTripAdvance | null;
  advances?: BusinessTripAdvance[];
  trip_advances?: BusinessTripAdvance[];

  trip_expenses?: BusinessTripExpense[];
  trip_finance_payments?: BusinessTripFinancePayment[];

  trip_reimbursement?: BusinessTripTripReimbursement | null;

  updated_at?: string;
  created_at?: string;
};

export type BusinessTripApprovalActionPayload = {
  note?: string | null;
  action?: 'APPROVE' | 'REJECT' | string;
};

export type BusinessTripFinancePayPayload = {
  amount: number | string;
  payment_method: 'CASH' | 'TRANSFER' | string;
  payment_date: string; // YYYY-MM-DD
  payment_ref?: string | null;
  note?: string | null;
  pay_to?: 'EMPLOYEE' | 'COMPANY' | 'VENDOR' | string;
  pay_to_member_id?: string | null;
  attachments?: File[];
};

export type BusinessTripFormPayload = {
  type_id?: string;
  type_code?: string;

  start_date: string;
  end_date: string;
  start_time?: string;
  end_time?: string;

  destination: string;
  note: string;

  trip_note?: string;
  distance_km?: number;

  transport?: TripTransportCode;

  requires_company_vehicle?: boolean;
  needs_cash_advance?: boolean;

  pic_user_id?: string;
  member_ids?: string[];

  advance_items?: Array<{ label: string; amount: number }>;
  grand_total?: number;

  attachments?: File[];
};

export type BusinessTripReimbursementFormPayload = {
  note?: string | null;
  items: Array<{ label: string; amount: number }>;
  attachments?: File[];
};

const DINAS_SPACES_BASE =
  (process.env.NEXT_PUBLIC_DINAS_SPACES_BASE as string | undefined) || HRIS_CDN_BASE;

function isHttpUrl(v: string) {
  return /^https?:\/\//i.test(v);
}

export function buildBusinessTripAttachmentUrl(raw?: string | null): string {
  const v = String(raw ?? '').trim();
  if (!v) return '';
  if (isHttpUrl(v)) return v;

  // remove leading slashes biar aman
  const path = v.replace(/^\/+/, '');
  return `${DINAS_SPACES_BASE}/${path}`;
}

/* ===================== Small helpers ===================== */

export function readAttachmentUrl(a: BusinessTripAttachment | null | undefined): string {
  return buildBusinessTripAttachmentUrl(a?.url);
}

export function readAttachmentName(a: BusinessTripAttachment | null | undefined): string {
  return String(a?.filename || '').trim();
}

export function readTripProofs(trip?: BusinessTrip | null): BusinessTripAttachment[] {
  if (!trip) return [];
  const list =
    (Array.isArray(trip.proofs) && trip.proofs) ||
    (Array.isArray(trip.attachments) && trip.attachments) ||
    [];
  return list.filter(Boolean);
}

export type BusinessTripUpdateDestinationPayload = {
  destination: string;
  trip_note?: string | null;
};
