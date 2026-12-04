// src/types/vehicle.ts

export type ApiMeta = {
  page: number;
  per_page: number;
  total: number;
  total_pages: number;
  has_next: boolean;
  has_prev: boolean;
};

export type ApiListResponse<T> = {
  status: number;
  message: string;
  data: T[];
  meta: ApiMeta;
};

export type ApiDetailResponse<T> = {
  status: number;
  message: string;
  data: T;
};

export type CompanyMini = { id: string; name: string };
export type OfficeMini = { id: string; name: string };

export type VehicleKind = 'CAR' | 'MOTORCYCLE' | 'TRUCK' | 'BUS' | 'OTHER';

export type Vehicle = {
  id: string;
  company?: CompanyMini | null;
  office?: OfficeMini | null;

  kind: VehicleKind;
  brand: string;
  model: string;
  plate_number: string;

  manufacture_year?: number | null;
  color?: string | null;

  active: boolean;
  available?: boolean;

  updated_at?: string;
  created_at?: string;
};

export type GetVehiclesParams = {
  page?: number;
  per_page?: number;
  sort?: string;
  order?: 'asc' | 'desc';

  search?: string;
  company_id?: string;
  office_id?: string;
  vehicle_type?: string; // kalau backend kamu pakai field ini (opsional)
  owner_type?: string; // COMPANY / EMPLOYEE (opsional)
  is_active?: boolean;
};

export type VehicleCreatePayload = {
  company_id: string;
  office_id: string;
  kind: VehicleKind;
  brand: string;
  model: string;
  plate_number: string;
  manufacture_year?: number | null;
  color?: string | null;
  active?: boolean;
};

export type VehicleUpdatePayload = Partial<VehicleCreatePayload>;
