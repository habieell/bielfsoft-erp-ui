// 📁 types/api.ts
export interface Meta {
  page: number;
  per_page: number;
  total: number;
  total_pages: number;
  sort?: string;
  dir?: string;
  search?: string;
  fromCache?: boolean;
  company_id?: string;
  office_id?: string;
}

export interface MetaComponentType {
  page: number;
  perPage: number;
  total: number;
  totalPages: number;

  sort?: string;
  dir?: string;
  search?: string;

  displayGroup?: string;
  code?: string;
}

export interface ApiResponse<T> {
  data: T;
  meta?: Meta;
  code?: number;
  status?: string;
  message?: string;
}

export interface BaseListParams {
  page?: number;
  perPage?: number;
  search?: string;
  sort?: string;
  dir?: 'asc' | 'desc';
  companyId?: string;
  officeId?: string;
}
