// src/types/vehicle-usage.ts

import type { ApiListResponse, ApiMeta, Vehicle, CompanyMini, OfficeMini } from './vehicle';

export type VehicleUsage = {
  id: string;

  vehicle_id: string;
  vehicle?: Vehicle;

  user_id: string;
  driver_id: string;

  business_trip_id?: string | null;

  purpose?: string | null;
  origin?: string | null;
  destination?: string | null;

  start_time: string; // ISO string
  end_time: string; // ISO string

  odometer_start?: number | null;
  odometer_end?: number | null;

  created_at?: string;
  updated_at?: string;
};

export type VehicleUsageCreatePayload = {
  vehicle_id: string;
  user_id: string;
  driver_id: string;

  business_trip_id?: string | null;

  purpose?: string | null;
  origin?: string | null;
  destination?: string | null;

  start_time: string; // ISO
  end_time: string; // ISO

  odometer_start?: number | null;
};

export type VehicleUsageUpdatePayload = Partial<VehicleUsageCreatePayload> & {
  odometer_end?: number | null;
};

export type GetVehicleUsageParams = {
  page?: number;
  per_page?: number;
  sort?: string; // start_time
  order?: 'asc' | 'desc';

  search?: string;
  vehicle_id?: string;
  user_id?: string;
  business_trip_id?: string;
};

export type VehicleAvailabilityRow = {
  vehicle_id: string;
  vehicle: Pick<Vehicle, 'id' | 'kind' | 'brand' | 'model' | 'plate_number'>;

  company?: CompanyMini | null;
  office?: OfficeMini | null;

  available: boolean;
  usages: any[]; // kalau backend ngembaliin list usages detail, kamu bisa ketatkan lagi nanti

  period_from: string; // ISO
  period_to: string; // ISO
};

export type GetVehicleAvailabilityParams = {
  page?: number;
  per_page?: number;

  vehicle_id?: string;
  company_id?: string;
  office_id?: string;

  start_time: string; // ISO
  end_time: string; // ISO
};

export type GetVehicleAvailabilityResponse = {
  status: number;
  message: string;
  data: VehicleAvailabilityRow[];
  meta: ApiMeta;
};

export type DriverRow = {
  id: string;
  first_name?: string | null;
  last_name?: string | null;
  full_name?: string | null;
  email?: string | null;
  nip?: string | null;
};

export type GetDriversParams = {
  page?: number;
  per_page?: number;
  sort?: string; // first_name
  order?: 'asc' | 'desc';

  office_id?: string;
  start_date?: string; // YYYY-MM-DD
  end_date?: string; // YYYY-MM-DD
  start_time?: string; // HH:mm
  end_time?: string; // HH:mm
};

export type GetDriversResponse = ApiListResponse<DriverRow>;
