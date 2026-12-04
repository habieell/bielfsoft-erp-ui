// =========================
// COMPANY
// =========================
export interface ICompany {
  id: string;
  name: string;
  description: string | null;
  logo_url: string | null;
  foundation_year: string | null;
  website_url: string | null;
  industry: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}
//
export type CompanyStatus = 'active' | 'inactive' | 'draft';

export interface CreateCompanyForm {
  name: string;
  description?: string | null;
  logo_url?: string | null;
  foundation_year?: number;
  website_url?: string | null;
  industry?: string;
  status?: CompanyStatus;
  logoFile?: File | null;
}

export interface EditCompanyForm {
  name: string;
  description?: string;
  logo_url?: string;
  foundation_year?: number;
  website_url?: string;
  industry?: string;
  status?: CompanyStatus;
  logoFile?: File | null;
}

// =========================
// OFFICE
// =========================
export interface IOffice {
  id: string;
  company: {
    id: string;
    name: string;
  };
  name: string;
  office_type: string;
  phone_number: string | null;
  email: string | null;
  hr: {
    id: string;
    first_name: string;
    last_name: string;
  };
  finance: {
    id: string;
    first_name: string;
    last_name: string;
  };
  address: IOfficeAddress | null;
  created_at: string;
  updated_at: string;
}

//createOfficeForm
export interface CreateOfficeForm {
  name: string;
  office_type: string;
  phone_number: string;
  email: string | null;
  hr_id: string | null;
  finance_id: string | null;
  company_id: string;
}

//editOfficeForm
export interface EditOfficeForm {
  id?: string;
  name?: string;
  office_type?: string;
  phone_number?: string;
  email?: string;
  hr_id?: string;
  finance_id?: string;
  company_id?: string;
}

// =========================
// OFFICE ADDRESS
// =========================
export interface IOfficeAddress {
  id: string;
  office_id: string;
  street: string | null;
  rt: string | null;
  rw: string | null;
  village: string | null;
  sub_district: string | null;
  city: string | null;
  province: string | null;
  country: string | null;
  postal_code: string | null;
}

//createOfficeAddressForm
export interface CreateOfficeAddressForm {
  street: string;
  rt: string;
  rw: string;
  village: string | null;
  sub_district: string;
  city: string;
  province: string;
  country: string;
  postal_code: string;
  office_id: string;
}

//editOffficeAddressForm
export interface EditOfficeAddressForm {
  id?: string;
  street?: string | null;
  rt?: string | null;
  rw?: string | null;
  village?: string | null;
  sub_district?: string | null;
  city?: string | null;
  province?: string | null;
  country?: string | null;
  postal_code?: string | null;
  office_id?: string;
}

// =========================
// DEPARTMENT
// =========================
export interface IDepartment {
  id: string;
  office: {
    id: string;
    name: string;
  };
  director: {
    id: string;
    first_name: string;
    last_name: string;
  };
  manager: {
    id: string;
    first_name: string;
    last_name: string;
  };
  supervisor: {
    id: string;
    first_name: string;
    last_name: string;
  };
  name: string;
  created_at: string;
  updated_at: string;
}

//CreateDepartmentForm
export interface CreateDepartmentForm {
  name: string;
  office_id: string;
  supervisor_id?: string | null;
  manager_id?: string | null;
  director_id?: string | null;
}

//EditDepartmentForm
export interface EditDepartmentForm {
  id?: string;
  name?: string;
  office_id?: string;
  supervisor_id?: string | null;
  manager_id?: string | null;
  director_id?: string | null;
}

// =========================
// POSITION
// =========================
export interface IPosition {
  id: string;
  name: string;
  description: string | null;
  department: IDepartment;
  position_level: IPositionLevel;
}

//createPosition
export interface CreatePositionForm {
  name: string;
  description: string | null;
  department_id: string;
  position_level_id: string;
}

//editPosition
export interface EditPositionForm {
  id?: string;
  name?: string;
  description?: string | null;
  department_id?: string;
  position_level_id?: string;
}

// =========================
// POSITION LEVEL
// =========================
export interface IPositionLevel {
  id: string;
  name: string;
  description: string | null;
}

//cretarPositionLevel
export interface CreatePositionLevelForm {
  name: string;
  description: string | null;
}
//editPositionLevel
export interface EditPositionLevel {
  id?: string;
  name?: string;
  description?: string | null;
}

// =========================
// JOBDESK
// =========================
export interface IJobdesk {
  id: string;
  position: IPosition;
  task: string;
}

//cretarJobdesk
export interface CreateJobdeskForm {
  task: string;
  position_id: string;
}
//editJobdesk
export interface EditJobdesk {
  id?: string;
  task?: string | null;
  position_id: string;
}

// =========================
// WORK SCHEDULE
// =========================
export interface IWorkSchedule {
  id: string;
  name: string;
  is_active?: boolean;
}

//cretaWorkSchedule
export interface CreateWorkSchedule {
  name: string;
}
//editWorkSchedule
export interface EditWorkSchedule {
  id?: string;
  name?: string;
}

// =========================
// WORK SCHEDULE DAY
// =========================
export interface IWorkScheduleDay {
  id: string;
  work_schedule: IWorkSchedule;
  weekday: string;
  start_time: string;
  end_time: string;
  max_late_minutes: string;
  extend_minutes: string;
  late_deduction_percent: string;
  absence_deduction_percent: string;
  early_leave_deduction_percent: string;
}

//cretaWorkSchedule
export interface CreateWorkScheduleDay {
  work_schedules_id: string;
  weekday: string;
  start_time: string;
  end_time: string;
  max_late_minutes: number;
  extend_minutes: number;
  late_deduction_percent: number;
  absence_deduction_percent: number;
  early_leave_deduction_percent: number;
}
//editWorkSchedule
export interface EditWorkScheduleDay {
  id?: string;
  work_schedules_id?: string;
  weekday?: string;
  start_time?: string;
  end_time?: string;
  max_late_minutes?: number;
  extend_minutes?: number;
  late_deduction_percent?: number;
  absence_deduction_percent?: number;
  early_leave_deduction_percent?: number;
}

// =========================
// HOLIDAY
// =========================
export interface IHoliday {
  id: string;
  date: Date;
  name: string;
  scope: string;
  is_official: boolean;
}

//cretaHoliday
export interface CreateHoliday {
  date: Date;
  name: string;
  scope: string;
  is_official: boolean;
}
//editHoliday
export interface EditHoliday {
  id?: string;
  date?: Date;
  name?: string;
  scope: string;
  is_official: boolean;
}
