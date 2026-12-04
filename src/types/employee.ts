/* ===========================
 *  Core enums / union types
 * =========================== */
export type Gender = 'Laki-laki' | 'Perempuan' | 'Lainnya';
export type BloodType = 'A' | 'B' | 'AB' | 'O' | 'Tidak diketahui';
export type EmploymentStatus = 'Tetap' | 'Kontrak' | 'Magang' | 'Probation' | 'PKWT' | 'KARTAP';
export type TaxMaritalStatus = 'TK' | 'K0' | 'K1' | 'K2' | 'K3';
export type Presence = 'online' | 'offline';
export type TMaritalStatus = 'SINGLE' | 'MARRIED' | 'DIVORCED' | 'WIDOWED';

import { IContract } from './contract';

/* ==========================================
 *  Bentuk data lengkap (detail pusat data)
 * ========================================== */

export interface IUser {
  id: string;
  nip: string;
  first_name: string;
  last_name: string;
  nickname?: string | null;
  gender?: string | null;
  birth_place?: string | null;
  birth_date?: string | null;
  blood_type?: string | null;
  height?: number | null;
  weight?: number | null;
  photo_url?: string | null;
  password: string;
  email: string;
  role: 'ADMIN' | 'HR' | 'FINANCE' | 'EMPLOYEE';
  marital_status: string;

  company: ICompany;
  office: IOffice;
  department: IDepartment;
  position: IPosition;
  position_level?: {
    id: string;
    name: string;
  };
  auth: IAuth;
  statuses: IStatus;
  contacts: IContact;

  addresses: IAddress[];
  educations: IEducation[];
  documents: IDocument[];
  families: IFamily[];
  contract: IContract;
  contracts?: IContract[];

  work_schedule: IWorkSchedule;

  manager?: {
    first_name: string;
    last_name: string;
    department: IDepartment;
    position: IPosition;
    company: ICompany;
  } | null;
  asset_assignments?: unknown | null;
  created_at: string;
  updated_at: string;
}

export interface IComboUser {
  id: string;
  first_name: string;
  last_name?: string;
  nip: string;
  contract_type: string;
}

export type IWorkSchedule = {
  id: string;
  name: string;
};

export type ICreateUserForm = {
  email: string;
  password: string;
  role: 'ADMIN' | 'HR' | 'FINANCE' | 'EMPLOYEE';

  nip: string;
  first_name: string;
  last_name: string;
  nickname?: string | null;

  gender: 'M' | 'F';
  birth_place: string;
  birth_date: string | null; // format ISO string, contoh: "2000-12-31"

  blood_type: 'A' | 'B' | 'AB' | 'O';
  height: number | null;
  weight: number | null;

  photo_url?: string | null;
};

/* ---------- Sub-Interfaces ---------- */

export interface ICompany {
  id: string;
  name: string;
}

export interface IOffice {
  id: string;
  name: string;
}

export interface IDepartment {
  id: string;
  name: string;
}

export interface IPosition {
  id: string;
  name: string;
  level: {
    id: string;
    name: string;
  };
  schedule: {
    id: string;
    name: string;
  };
}

export interface IAuth {
  id: string;
  email: string;
  role: 'ADMIN' | 'HR' | 'EMPLOYEE' | string;
  is_active: boolean;
  last_login: string | null;
}

export type TaxStatus = 'TK/0' | 'TK/1' | 'TK/2' | 'TK/3' | 'K/0' | 'K/1' | 'K/2' | 'K/3';

export interface IStatus {
  id: string;
  user_id: string;
  marital_status: 'SINGLE' | 'MARRIED';
  tax_status?: TaxStatus | null;
  created_at: string;
  updated_at: string;
}

export interface ICreateStatus {
  user_id?: string;
  marital_status: 'SINGLE' | 'MARRIED';
  tax_status?: TaxStatus | null;
}

export interface IUpdateStatus {
  id?: string;
  user_id?: string;
  marital_status?: 'SINGLE' | 'MARRIED';
  tax_status?: TaxStatus | null;
}

export interface IContact {
  id: string;
  user_id: string;
  primary_mail: string;
  secondary_mail?: string | null;
  primary_phone?: string | null;
  secondary_phone?: string | null;
  home_phone?: string | null;
  emergency_contact_1?: string | null;
  emergency_contact_2?: string | null;
  emergency_contact_3?: string | null;
  created_at: string;
  updated_at: string;
}

export interface ICreateContact {
  user_id?: string;
  primary_mail?: string;
  secondary_mail?: string | null;
  primary_phone?: string | null;
  secondary_phone?: string | null;
  home_phone?: string | null;
  emergency_contact_1?: string | null;
  emergency_contact_2?: string | null;
  emergency_contact_3?: string | null;
}

export interface IUpdateContact {
  id?: string;
  user_id?: string;
  primary_mail?: string;
  secondary_mail?: string | null;
  primary_phone?: string | null;
  secondary_phone?: string | null;
  home_phone?: string | null;
  emergency_contact_1?: string | null;
  emergency_contact_2?: string | null;
  emergency_contact_3?: string | null;
}

export interface IAddress {
  id: string;
  user_id: string;
  address_type: string;
  street: string;
  rt?: string | null;
  rw?: string | null;
  village?: string | null;
  sub_district?: string | null;
  city: string;
  province: string;
  country: string;
  postal_code: string;
  created_at: string;
  updated_at: string;
}

export interface ICreateAddress {
  user_id?: string;
  address_type: string;
  street: string;
  rt?: string | null;
  rw?: string | null;
  village?: string | null;
  sub_district?: string | null;
  city: string;
  province: string;
  country: string;
  postal_code: string | null;
}

export interface IUpdateAddress {
  id?: string; // wajib ada untuk update
  user_id?: string;
  address_type?: string;
  street?: string;
  rt?: string | null;
  rw?: string | null;
  village?: string | null;
  sub_district?: string | null;
  city?: string;
  province?: string;
  country?: string | null;
  postal_code?: string | null;
}

export type LevelEducation =
  | 'PRIMARY'
  | 'LOWER_SECONDARY'
  | 'UPPER_SECONDARY'
  | 'VOCATIONAL'
  | 'DIPLOMA'
  | 'BACHELOR'
  | 'MASTER'
  | 'DOCTORATE'
  | 'OTHER';

export const levelLabel: Record<LevelEducation, string> = {
  PRIMARY: 'Sekolah Dasar',
  LOWER_SECONDARY: 'SMP / Sederajat',
  UPPER_SECONDARY: 'SMA / Sederajat',
  VOCATIONAL: 'SMK / Vokasi',
  DIPLOMA: 'Diploma',
  BACHELOR: 'Sarjana',
  MASTER: 'Magister',
  DOCTORATE: 'Doktor',
  OTHER: 'Lainnya',
};

export interface IEducation {
  id: string;
  user_id: string;
  level: LevelEducation;
  institution: string;
  location?: string | null;
  major?: string | null;
  title?: string | null;
  entry_year: string;
  graduation_year?: string | null;
  gpa?: string | null;
  created_at: string;
  updated_at: string;
  institution_name?: string;
  grade?: string;
}

export interface ICreateEducation {
  user_id: string;
  level: LevelEducation;
  institution: string;
  location?: string | null;
  major?: string | null;
  title?: string | null;
  entry_year: string;
  graduation_year?: string | null;
  gpa?: string | null;
}

export interface IUpdateEducation {
  id?: string;
  user_id?: string;
  level?: LevelEducation;
  institution?: string;
  location?: string | null;
  major?: string | null;
  title?: string | null;
  entry_year?: string;
  graduation_year?: string | null;
  gpa?: string | null;
}

export interface IDocument {
  id: string;
  user_id: string;
  document_type: string;
  document_number: string;
  file_url?: string | null;
  created_at: string;
  updated_at: string;
}

export type ICreateDocument = {
  user_id: string;
  document_type: string;
  document_number: string;
  file_url?: string | null;
};

export type IUpdateDocument = {
  id?: string;
  user_id?: string;
  document_type?: string;
  document_number?: string;
  file_url?: string | null;
};

export interface IFamily {
  id: string;
  order_no?: number;
  relation: string;
  name: string;
  marital_date?: string;
  birth_date?: string | null;
  gender: 'M' | 'F';
  phone: string;
  last_education_level: string;
  last_education_major: string;
  occupation: string;
  position: string;
  is_dependent: boolean;
  created_at: string;
  updated_at: string;
}

export interface ICreateFamily {
  user_id: string;
  relation: string;
  name: string;
  marital_date?: string | null;
  birth_date?: string;
  gender: 'M' | 'F';
  phone?: string | null;
  last_education_level?: string;
  last_education_major?: string;
  occupation?: string;
  position?: string | null;
  is_dependent: boolean;
}

export interface IUpdateFamily {
  id?: string;
  user_id?: string;
  relation?: string;
  name?: string;
  marital_date?: string | null;
  birth_date?: string | null;
  gender?: 'M' | 'F';
  phone?: string | null;
  last_education_level?: string | null;
  last_education_major?: string | null;
  occupation?: string | null;
  position?: string | null;
  is_dependent?: boolean;
}

export interface createEmployeeForm {
  auth_email: string; // wajib
  auth_password: string; // wajib
  auth_role: string; // wajib
  auth_is_active: boolean; // wajib
  company_id: string; // wajib
  office_id: string; // wajib
  department_id: string; // wajib
  position_id: string; // wajib
  nip: string; // wajib
  first_name: string; // wajib
  last_name: string; // wajib
  nickname: string; // wajib
  gender: 'M' | 'F'; // wajib
  birth_place: string; // wajib
  birth_date: string; // wajib, format YYYY-MM-DD
  blood_type: 'A' | 'B' | 'AB' | 'O'; // wajib
  height: number; // wajib, integer
  weight: number; // wajib, integer
  photo_url: string | File | null; // wajib, bisa null

  // optional contact fields, bisa null
  contact_primary_mail?: string | null;
  contact_secondary_mail?: string | null;
  contact_primary_phone?: string | null;
  contact_secondary_phone?: string | null;
  contact_home_phone?: string | null;
  contact_emergency_contact_1?: string | null;
  contact_emergency_contact_2?: string | null;
  contact_emergency_contact_3?: string | null;
}

export interface EmployeeEditBasicForm {
  // Akun Login
  email: string;
  role: string;
  password?: string; // opsional saat edit

  // Identitas Dasar
  nip: string;
  first_name: string;
  last_name?: string;
  nickname?: string;

  gender?: string;
  birth_place?: string;
  birth_date?: string; // format: YYYY-MM-DD

  blood_type?: string;
  height?: number | null;
  weight?: number | null;
  photo_url?: string | null;
}

export interface createContactAddress {
  id?: string;
  user_id: string; // ambil dari DataId

  // ===================== Kontak =====================
  primary_mail: string;
  secondary_mail?: string | null;
  primary_phone?: string | null;
  secondary_phone?: string | null;
  home_phone?: string | null;
  emergency_contact_1?: string | null;
  emergency_contact_2?: string | null;
  emergency_contact_3?: string | null;

  // ===================== Alamat =====================
  address_type: string;
  street: string;
  rt?: string | null;
  rw?: string | null;
  village?: string | null;
  sub_district?: string | null;
  city: string;
  province: string;
  country: string;
  postal_code: string | null;
}
