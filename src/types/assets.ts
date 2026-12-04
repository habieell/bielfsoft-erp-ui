import { ICompany } from './company';
import { IOffice } from './company';
import { IUser } from './employee';

// =========================
// ASSET CATEGORY
// =========================
export interface ICategories {
  id: string;
  company: ICompany;
  office: IOffice;
  name: string;
  description: string;
  is_active: boolean;
  asset_count: number;
  created_at: string;
  updated_at: string;
}

export interface ICreateCategories {
  company_id?: string;
  office_id?: string;
  name?: string;
  description?: string;
  is_active?: boolean;
}

export interface IUpdateCategories {
  id?: string;
  company_id?: string;
  office_id?: string;
  name?: string;
  description?: string;
  is_active?: boolean;
}

// =========================
// ASSET
// =========================
export interface IAsset {
  id: string;
  category: ICategories;
  company: ICompany;
  office: IOffice;
  tracking_mode: string;
  asset_code: string;
  serial_number: string;
  name: string;
  brand: string;
  model: string;
  description: string;
  condition: string;
  quantity_total: string;
  quantity_assigned: number;
  quantity_available: number;
  purchase_date: string;
  purchase_price: number;
  currency_code: string;
  warranty_expiry: string;
  supplier_name: string;
  available: boolean;
  active_assignments: IAssignment[];
  files: IAssetFile[];
  created_at: string;
  updated_at: string;
}

export interface ICreateAsset {
  category_id?: string;
  tracking_mode?: string;
  asset_code?: string;
  serial_number?: string;
  name?: string;
  brand?: string;
  model?: string;
  description?: string;
  condition?: string;
  quantity_total?: number;
  purchase_date?: string;
  purchase_price?: number;
  currency_code?: string;
  warranty_expiry?: string;
  supplier_name?: string;
}
export interface IUpdateAsset {
  id?: string;
  category_id?: string;
  tracking_mode?: string;
  asset_code?: string;
  serial_number?: string;
  name?: string;
  brand?: string;
  model?: string;
  description?: string;
  condition?: string;
  quantity_total?: string;
  purchase_date?: string;
  purchase_price?: number;
  currency_code?: string;
  warranty_expiry?: string;
  supplier_name?: string;
}

// =========================
// ASSET ASSIGNMENT
// =========================
export interface IAssignment {
  id: string;
  asset: IAsset | null;
  assignee_user: IUser | null;
  assigned_place?: string;
  assigned_date: string;
  expected_return_date: string | null;
  returned_date: string | null;
  quantity: number;
  condition_on_assign: string; // GOOD | MINOR_DAMAGE | DAMAGED | UNDER_REPAIR
  condition_on_return: string | null; // GOOD | MINOR_DAMAGE | DAMAGED | UNDER_REPAIR
  status: string; // ACTIVE | RETURNED | OVERDUE
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface ICreateAssignment {
  asset_id?: string;
  assignee_user_id?: string;
  assigned_place?: string;
  assigned_date?: string;
  expected_return_date?: string;
  quantity?: number;
  condition_on_assign?: string; // GOOD | MINOR_DAMAGE | DAMAGED | UNDER_REPAIR
  notes?: string;
}

export interface IUpdateAssignment {
  id?: string;
  asset_id?: string;
  assignee_user_id?: string;
  assigned_place?: string;
  assigned_date?: string;
  expected_return_date?: string;
  quantity?: number;
  condition_on_assign?: string; // GOOD | MINOR_DAMAGE | DAMAGED | UNDER_REPAIR
  notes?: string;
}

export interface IReturnAssignment {
  id: string;
  condition_on_return?: string; // GOOD | MINOR_DAMAGE | DAMAGED | UNDER_REPAIR
  returned_date?: string;
  notes?: string;
}

// =========================
// ASSET FILE
// =========================
export interface IAssetFile {
  id: string;
  asset: IAsset;
  file_type: string; // INVOICE / WARRANTY / HANDOVER_FORM / PHOTO / OTHER
  file_name: string;
  file_url: string;
  description: string;
  created_at: string;
  updated_at: string;
}

export interface ICreateAssetFile {
  asset_id?: string;
  file_type?: string;
  description?: string;
  file?: File;
}

export interface IUpdateAssetFile {
  id?: string;
  asset_id?: string;
  file_type?: string;
  description?: string;
  file_url?: string;
  file_name?: string;
  file?: File;
}

// =========================
// VEHICLE
// =========================
export interface IVehicle {
  id: string;
  company: baseArraySimple;
  office: baseArraySimple;
  kind: string;
  brand: string;
  model: string;
  plate_number: string;
  manufacture_year: number;
  color: string;
  active: true;
}

export interface ICreateVehicle {
  company_id?: string;
  office_id?: string;
  kind?: string;
  brand?: string;
  model?: string;
  plate_number?: string;
  manufacture_year?: number;
  color?: string;
  active?: true;
}

export interface IUpdateVehicle {
  id?: string;
  company_id?: string;
  office_id?: string;
  kind?: string;
  brand?: string;
  model?: string;
  plate_number?: string;
  manufacture_year?: number;
  color?: string;
  active?: true;
}

type baseArraySimple = {
  id: string;
  name: string;
};

export interface IAssetSummaryCompany {
  id: string;
  name: string;
  category_count: number;
  asset_count: number;
}
