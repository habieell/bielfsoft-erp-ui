// ==============================
// ATTENDANCE
// ==============================

export type AttendanceUser = {
  id: string;
  auth_id?: string | null;
  nip?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  name?: string | null;
  position_id?: string | null;
  photo_url?: string | null;
};

export type AttendanceCheckIn = {
  latitude_in?: string | number;
  longitude_in?: string | number;
  photo_in?: string | null;
  taken_at?: string;
};

export type AttendanceCheckOut = {
  latitude_out?: string | number;
  longitude_out?: string | number;
  photo_out?: string | null;
  taken_at?: string;
};

export type AttendanceStatus =
  | 'ON_TIME'
  | 'LATE'
  | 'GO_HOME_EARLY'
  | 'ABSENT'
  | 'EARLY_LEAVE'
  | 'HOLIDAY_WORK'
  | null;

export type AttendanceDayStatus =
  | 'PRESENT'
  | 'ABSENT'
  | 'HOLIDAY'
  | 'LEAVE'
  | 'UNKNOWN'
  | 'PERMIT'
  | 'BUSINESS_TRIP'
  | null;

export type AttendanceSchedule = {
  id?: string | null;
  start?: string | null; // HH:mm:ss
  end?: string | null; // HH:mm:ss
  max?: number | null; // max late minutes
  extend?: number | null;
};
export type AttendancePenalty = {
  category?: string | null; // NONE | LATE | ABSENT | etc
  percent?: number | null;
};

export type Attendance = {
  id: string;

  user?: AttendanceUser | null;
  user_id?: string | null;

  date: string;

  schedule?: AttendanceSchedule | null;

  checkIn?: AttendanceCheckIn | null;
  checkOut?: AttendanceCheckOut | null;

  status?: AttendanceStatus;
  day_status?: AttendanceDayStatus;

  penalty?: AttendancePenalty | null;

  note?: string | null;

  work_minutes?: number | null;
  session_no?: number | null;
  created_at?: string;
  updated_at?: string;
};

export type ApiResponses<T> = { code: number; status: string; message: string; data: T };

// ==============================
// ATTENDANCE
// ==============================
export interface IAttendance {
  id: string;
  date: string; // YYYY-MM-DD

  user: {
    id: string;
    auth_id: string;
    nip: string;
    first_name: string;
    last_name: string;
    position_id: string;
  };

  schedule: {
    id: string | null;
    start: string | null; // HH:mm:ss | null
    end: string | null; // HH:mm:ss | null
    max: number | null;
    extend: number | null;
  };

  check_in: {
    latitude: string;
    longitude: string;
    photo: string;
    taken_at: string; // ISO datetime
  } | null;

  check_out: {
    latitude: string;
    longitude: string;
    photo: string;
    taken_at: string; // ISO datetime
  } | null;

  status: 'ON_TIME' | 'LATE' | 'OUT_OF_SCHEDULE' | 'ABSENT' | string;

  day_status: 'PRESENT' | 'ABSENT' | 'LEAVE' | 'PERMIT' | string;

  penalty: {
    category: 'NONE' | 'LATE' | 'ABSENT' | string;
    percent: number;
  };

  note: string | null;

  work_minutes: number;

  created_at: string; // ISO datetime
  updated_at: string; // ISO datetime
}

// ==============================
// PERMIT
// ==============================

export interface IPermit {
  id: string;
  kind: 'PERMIT';
  type_id: string;
  requester_id: string;

  start_date: string;
  end_date: string;

  start_time: string | null;
  end_time: string | null;

  note: string;
  status: string;

  requester: IUserSimple;
  type_info: ITypePermit;

  approvals: IApprovals[];
  attachments: IPermitAttachment[];

  created_at: string;
  updated_at: string;
}

export interface ITypePermit {
  id: string;
  kind: string;
  code: string;
  name: string;
  max_days: number | null;
  max_minutes: number;
}

export interface IPermitAttachment {
  id?: string;
  url: string;
  filename?: string;
  created_at?: string;
  full_url?: string;
}

export interface ICreatePermit {
  type_code: string;
  type_id?: string;
  start_date?: Date;
  end_date?: Date;
  start_time?: string;
  end_time?: string;
  note?: string | null;
  pic_user_id?: string;
  attachments?: File | null;
}

// ==============================
// leave
// ==============================
export interface ILeave {
  id: string;
  kind: string;
  type_id: string;
  requester_id: string;
  start_date: string;
  end_date: string;
  dates: string[];
  minutes: string | null;
  note: string;
  status: string;
  requester: IRequester;
  type: ITypeLeave;
  approvals: IApprovals[];
  attachments: ILeaveAttachment[];
  created_at: string;
  updated_at: string;
}

export interface IRequester {
  id: string;
  auth_id: string;
  nip: string;
  first_name: string;
  last_name: string;
}

export interface ITypeLeave {
  id: string;
  kind: string;
  code: string;
  name: string;
  max_days: number;
  max_minutes: number | null;
  default_day_tag: string;
  default_penalty_category: string;
  default_penalty_percent: Float16Array;
  affects_payroll: boolean;
}
export interface IApprovals {
  id: string;
  approver_id: string;
  approver_level: string;
  status: string;
  note: string | null;
  step_order: number;
  decided_at: string | null;
  approver: {
    id: string;
    auth_id: string;
    nip: string;
    first_name: string;
    last_name: string;
  };
}

export interface ILeaveAttachment {
  id?: string;
  url: string;
  filename?: string;
  mimetype?: string;
  size?: number;
  created_at?: string;
  full_url?: string;
}

// ==============================
// Request Type
// ==============================
export type TypeCode =
  | 'EARLY_LEAVE'
  | 'LATE_ARRIVAL'
  | 'PERSONAL_LEAVE'
  | 'LEAVE_DURING_WORK_HOURS';

export interface IRequestType {
  id: string;
  kind: string;
  code: string;
  name: string;
  max_days: number | null;
  max_minutes: number;
}

export interface CreateRequestType {
  kind?: string;
  code?: string;
  name?: string;
  max_days?: number | null;
  max_minutes?: number;
}

export interface UpdateRequestType {
  id?: string;
  kind?: string;
  code?: string;
  name?: string;
  max_days?: number | null;
  max_minutes?: number;
}
// ==============================
// Businesss Trip
// ==============================
export interface IBusinessTrip {
  id: string;
  kind: 'BUSINESS_TRIP';
  type_id: string;
  requester_id: string;
  pic_user_id: string;

  start_date: string;
  end_date: string;
  start_time: string;
  end_time: string;

  minutes: number;
  note: string;
  status: 'APPROVED' | 'PENDING' | 'REJECTED';
  is_canceled: boolean;
  cancel_reason: string | null;

  requester: IUserSimple;
  type_info: ITypeInfoBusinessTrip;

  approvals: IBusinessTripApproval[];
  attachments: IBusinessTripAttachment[];
  members: IBusinessTripMember[];

  trip_detail: ITripDetail;
  trip_costs: null;

  trip_advances: ITripAdvance[];
  trip_expenses: ITripExpense[];
  trip_reimbursement: ITripReimbursement;

  trip_finance_payments: ITripFinancePayment[];

  trip_report: ITripReport;
  trip_proofs: null;

  created_at: string;
  updated_at: string;
}

// ==============================
// User (Requester / Approver / Member)
// ==============================

export interface IUserSimple {
  id: string;
  auth_id: string;
  nip: string;
  first_name: string;
  last_name: string;
  position?: {
    id: string;
    name: string;
  };
  department?: {
    id: string;
    name: string;
  };
  company?: {
    id: string;
    name: string;
  };
}

// ==============================
// Type Info
// ==============================

export interface ITypeInfoBusinessTrip {
  id: string;
  kind: 'BUSINESS_TRIP';
  code: string;
  name: string;
}

// ==============================
// Approval
// ==============================

export interface IBusinessTripApproval {
  id: string;
  approver_id: string;
  approver_level: 'MANAGER' | 'HR' | 'FINANCE';
  status: 'APPROVE' | 'REJECT';
  note: string;
  step_order: number;
  decided_at: string;

  approver: IUserSimple;
}

// ==============================
// Attachment
// ==============================

export interface IBusinessTripAttachment {
  id: string;
  url: string;
  filename: string;
  created_at: string;
}

// ==============================
// Members (PIC / MEMBER)
// ==============================

export interface IBusinessTripMember {
  id: string;
  role: 'PIC' | 'MEMBER';
  user: IUserSimple;
  created_at: string;
  updated_at: string;
}

// ==============================
// Trip Detail
// ==============================

export interface ITripDetail {
  id: string;
  request_id: string;

  trip_region: 'DOMESTIC' | 'INTERNATIONAL';
  trip_destination: string;
  trip_distance_km: number;

  requires_company_vehicle: boolean;
  driver_user_id: string | null;
  driver: IUserSimple | null;

  transport: 'PUBLIC_TRANSPORT' | 'COMPANY_VEHICLE' | 'PRIVATE_VEHICLE';
  vehicle_plate: string;

  note: string;

  needs_cash_advance: boolean;
  cash_advance_amount: number | null;
  cash_advance_note: string;

  created_at: string;
  updated_at: string;
}

// ==============================
// Trip Advance (Cash Advance)
// ==============================

export interface ITripAdvance {
  id: string;
  requested_by: string;

  amount: number;
  approved_amount: number;
  realized_amount: number;

  difference_amount: number;
  difference_direction: 'EXCESS' | 'SHORTAGE';

  currency_code: 'IDR';

  reason: string;
  status: 'DISBURSED' | 'APPROVED';
  realization_status: 'VERIFIED';

  approved_by: string;
  approved_by_first_name: string;
  approved_by_last_name: string;
  approved_at: string;

  finance_verified_by: string;
  finance_verified_at: string;

  realization_submitted_at: string | null;
  realization_verified_by: string;
  realization_verified_at: string;

  disbursed_at: string;

  payment_method: 'TRANSFER';
  payment_ref: string;

  created_at: string;
  updated_at: string;

  items: ITripAdvanceItem[];
}

export interface ITripAdvanceItem {
  id: string;
  label: string;

  amount: number;
  approved_amount: number;
  realized_amount: number;

  created_at: string;
  updated_at: string;
}

// ==============================
// Trip Reimbursement
// ==============================
export interface ITripReimbursement {
  id: string;
  request_id: string;
  requested_by: string;

  total_amount: number;
  approved_amount: number;
  currency_code: 'IDR' | 'USD' | string;

  pay_to: string;
  status: string;
  note: string | null;

  items: ITripReimbursementItem[];

  attachments: any[] | null;

  created_at: string;
  updated_at: string;
}

export interface ITripReimbursementItem {
  expense_id: string;
  amount: number;
  approved_amount: number;
  currency_code: string;
  note: string | null;
  receipt_url: string | null;
  status: 'PAID' | 'PENDING' | 'REJECTED' | string;
  created_at: string;
  updated_at: string;
}
// ==============================
// Trip Expenses (Realisasi)
// ==============================

export interface ITripExpense {
  id: string;
  request_id: string;

  expense_category: 'OTHER';
  expense_amount: number;
  approved_amount: number | null;

  currency_code: 'IDR';

  payer_type: 'ADVANCE' | 'COMPANY';
  pay_to: 'COMPANY' | 'EMPLOYEE';

  receipt_url: string;
  note: string;

  is_realization: boolean;
  tax_amount: number;

  status: 'SUBMITTED' | 'APPROVED';

  paid_at: string | null;
  paid_by: string | null;

  payment_method: string | null;
  payment_ref: string | null;

  created_at: string;
  updated_at: string;
}

// ==============================
// Finance Payments
// ==============================

export interface ITripFinancePayment {
  id: string;
  request_id: string;

  advance_id: string | null;
  expense_id: string | null;

  kind: 'ADVANCE' | 'REALIZATION';

  pay_to: 'EMPLOYEE' | 'COMPANY';
  amount: number;

  currency_code: 'IDR';
  payment_method: 'TRANSFER';

  payment_date: string;
  payment_ref: string;

  note: string;

  created_by: string;
  created_at: string;

  attachments: ITripFinanceAttachment[];
}

export interface ITripFinanceAttachment {
  id: string;
  payment_id: string;
  url: string;
  filename: string;
  note: string | null;
  created_at: string;
}

export interface ITripReport {
  id: string;
  request_id: string;
  summary: string;
  detail: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

// ==============================
// Finance Payments
// ==============================
export interface IAnnualLeaveBalance {
  id: string;
  user_id: string;
  first_name: string;
  last_name: string;
  year: number;
  valid_from: string;
  valid_until: string;
  quota_days: number;
  remaining_days: number;
  note: string;
  created_at: string;
  updated_at: string;
}

//createAnnualLeave
export interface ICreateAnnualLeaveBalance {
  user_id?: string;
  year: number;
  valid_from: string;
  valid_until: string;
  quota_days?: number;
  remaining_days?: number;
  user_ids?: string[];
  note?: string;
}

//updateAnnualLeave
export interface IUpdateAnnualLeaveBalance {
  id?: string;
  user_id?: string;
  first_name?: string;
  last_name?: string;
  year?: number;
  valid_from?: string;
  valid_until?: string;
  quota_days?: number;
  remaining_days?: number;
  note?: string;
}
