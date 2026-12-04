// ui-hris/src/types/reimbursement.ts

export type SortOrder = 'asc' | 'desc';

export type PageMeta = {
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
  sort?: string | null;
  order?: SortOrder | null;
};

export type ReimbursementListQuery = {
  page?: number;
  perPage?: number;
  sort?: string;
  order?: SortOrder;
  from?: string;
  to?: string;
  status?: string;
  search?: string;
};

export type ReimbursementItem = {
  id: string;
  label: string;
  amount: number;
  approved_amount?: number | null;
};

export type ReimbursementAttachment = {
  url?: string;
  file_url?: string;
  filename?: string;
  name?: string;
  mime?: string;
  mime_type?: string;
};

export type Reimbursement = {
  id: string;

  trip_id?: string;
  business_trip_id?: string;

  status?: string;
  note?: string | null;

  created_at?: string;
  updated_at?: string;

  items?: ReimbursementItem[];
  attachments?: ReimbursementAttachment[];

  trip?: any;
  business_trip?: any;
};

export type ReimbursementListResponse = {
  data: Reimbursement[];
  meta?: PageMeta;
};

export type ReimbursementCreatePayload = {
  tripId: string;
  note?: string | null;
  reimbursement_items: Array<{ label: string; amount: number | string }>;
  attachments?: File[];
};

export type FinanceApproveReimbursementPayload = {
  note?: string | null;
  items: Array<{ expense_id: string; approved_amount: number | string }>;
};

export type FinancePayReimbursementPayload = {
  kind?: 'REIMBURSEMENT' | string;
  amount: number | string;

  payment_method: 'CASH' | 'TRANSFER' | string;
  payment_date: string;
  payment_ref?: string | null;
  note?: string | null;
  pay_to?: 'EMPLOYEE' | 'COMPANY' | 'VENDOR' | string;
  pay_to_member_id?: string | null;
  attachments?: File[];
};
