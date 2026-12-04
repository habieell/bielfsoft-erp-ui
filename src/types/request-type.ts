// src/types/request-type.ts

export type RequestTypeStatus = 'ACTIVE' | 'INACTIVE' | string;

export type RequestTypeKind = 'BUSINESS_TRIP' | 'LEAVE' | 'PERMIT' | string;

export type RequestType = {
  id: string | number;

  kind: RequestTypeKind;

  code: string;
  name: string;

  description?: string | null;
  category?: string | null;
  status?: RequestTypeStatus;

  created_at?: string;
  updated_at?: string;
};

export type RequestTypeListMeta = {
  page: number;
  per_page: number;
  total: number;
  total_pages: number;
  has_next: boolean;
  has_prev: boolean;
};

export type RequestTypeListResponse = {
  data: RequestType[];
  meta?: RequestTypeListMeta;
};

export type RequestTypeDetailResponse = {
  data: RequestType;
};

export type RequestTypeCreateBody = {
  code: string;
  name: string;
  description?: string | null;
  category?: string | null;
  status?: RequestTypeStatus;
};

export type RequestTypeUpdateBody = Partial<RequestTypeCreateBody>;
