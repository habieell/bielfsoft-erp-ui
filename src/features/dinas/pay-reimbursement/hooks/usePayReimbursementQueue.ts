// ui-hris/src/features/dinas/pay-reimbursement/hooks/usePayReimbursementQueue.ts

'use client';

import useSWR from 'swr';
import axiosInstance, { endpoints } from '@/utils/axios';

export type FinanceQueueParams = {
  page?: number;
  per_page?: number;
  sort?: string;
  order?: 'asc' | 'desc';
};

export type ApiResponse<T> = {
  status: number;
  message: string;
  data: T;
  meta?: {
    page: number;
    per_page: number;
    total: number;
    total_pages: number;
    has_next: boolean;
    has_prev: boolean;
  };
};

export type PayTo = 'EMPLOYEE' | 'COMPANY';

export type UserLite = {
  id: string;
  nip?: string;
  first_name?: string;
  last_name?: string;
  auth_id?: string;
};

export type TripMember = {
  id: string; // pay_to_member_id (member.id)
  role: string; // PIC / MEMBER / etc
  user: UserLite;
  created_at?: string;
  updated_at?: string;
};

export type TripReimbursement = {
  id: string;
  request_id: string;
  total_amount: number;
  approved_amount: number;
  currency_code: string;
  pay_to: PayTo;
  status: string;
  note?: string;
  created_at?: string;
  updated_at?: string;
};

export type TypeInfo = {
  id: string;
  name: string;
  code: string;
  kind: string;
};

export type TripDetail = {
  id: string;
  request_id: string;

  trip_region?: string; // DOMESTIC / INTERNATIONAL (optional)
  trip_destination?: string;
  trip_distance_km?: number | null;

  requires_company_vehicle?: boolean;
  driver_user_id?: string | null;

  driver?: UserLite | null;

  transport?: string; // COMPANY_VEHICLE / PUBLIC / etc (optional)
  vehicle_plate?: string | null;

  note?: string;

  needs_cash_advance?: boolean;
  cash_advance_amount?: number | null;
  cash_advance_note?: string;

  created_at?: string;
  updated_at?: string;
};

export type FinanceQueueRow = {
  id: string; // request_id
  kind: string;
  type_id: string;

  requester_id: string;
  pic_user_id: string;

  start_date: string;
  end_date: string;
  start_time?: string;
  end_time?: string;
  minutes?: number;

  note?: string;
  status: string;

  requester?: UserLite;
  type_info?: TypeInfo;
  members?: TripMember[];
  trip_reimbursement?: TripReimbursement;

  // ✅ FIX: backend ngirim ini
  trip_detail?: TripDetail | null;

  created_at?: string;
  updated_at?: string;
};

function buildUrl(params: FinanceQueueParams) {
  const sp = new URLSearchParams();
  sp.set('type', 'reimbursement_payment_queue');
  sp.set('page', String(params.page ?? 1));
  sp.set('per_page', String(params.per_page ?? 10));
  sp.set('sort', params.sort ?? 'created_at');
  sp.set('order', params.order ?? 'desc');

  return `${endpoints.dinas.finance.list}?${sp.toString()}`;
}

async function fetcher(url: string) {
  const res = await axiosInstance.get(url);
  return res.data as ApiResponse<FinanceQueueRow[]>;
}

export function usePayReimbursementQueue(params: FinanceQueueParams = {}) {
  const url = buildUrl(params);

  const swr = useSWR<ApiResponse<FinanceQueueRow[]>>(url, fetcher, {
    revalidateOnFocus: false,
    keepPreviousData: true,
  });

  return {
    rows: (swr.data?.data || []) as FinanceQueueRow[],
    meta: swr.data?.meta,
    loading: !swr.data && !swr.error,
    error: swr.error,
    isValidating: swr.isValidating,
    mutate: swr.mutate,
  };
}
