// ui-hris/src/types/leave.ts
export type LeaveStatus = 'SUBMITTED' | 'PENDING' | 'APPROVED' | 'REJECTED' | string;

export type LeaveKind = 'LEAVE' | 'SICK' | 'OTHER' | string;
export type LeaveKindStrict = 'LEAVE' | 'SICK' | 'OTHER';

export type LeaveTypeCode =
  | 'ANNUAL_LEAVE'
  | 'SICK_LEAVE'
  | 'COLLECTIVE_LEAVE'
  | 'MISCARRIAGE_LEAVE'
  | 'STATE_LEAVE'
  | 'SPOUSE_MATERNITY_LEAVE'
  | 'MARRIAGE_LEAVE'
  | 'CHILD_MARRIAGE_LEAVE'
  | 'IMMEDIATE_FAMILY_DEATH_LEAVE'
  | 'HOUSEMATE_FAMILY_DEATH_LEAVE'
  | 'HAJJ_LEAVE'
  | 'CIRCUMCISION_BAPTISM_LEAVE'
  | 'FORCE_MAJEURE_LEAVE'
  | 'ETC_LEAVE';

export const LEAVE_TYPE_LABELS: Record<LeaveTypeCode, string> = {
  ANNUAL_LEAVE: 'Cuti Tahunan',
  SICK_LEAVE: 'Cuti Sakit',
  COLLECTIVE_LEAVE: 'Cuti Bersama',
  MISCARRIAGE_LEAVE: 'Cuti Keguguran',
  STATE_LEAVE: 'Cuti Urusan Negara',
  SPOUSE_MATERNITY_LEAVE: 'Cuti Pasangan Melahirkan (Istri)',
  MARRIAGE_LEAVE: 'Cuti Menikah',
  CHILD_MARRIAGE_LEAVE: 'Cuti Menikahkan Anak',
  IMMEDIATE_FAMILY_DEATH_LEAVE: 'Cuti Keluarga Meninggal (Keluarga Inti)',
  HOUSEMATE_FAMILY_DEATH_LEAVE: 'Cuti Keluarga Meninggal (Serumah)',
  HAJJ_LEAVE: 'Cuti Ibadah Haji',
  CIRCUMCISION_BAPTISM_LEAVE: 'Cuti Khitan/Baptis Anak',
  FORCE_MAJEURE_LEAVE: 'Cuti Bencana Alam (Force Majeur)',
  ETC_LEAVE: 'Cuti Lainnya',
};

export const leaveTypeLabel = (code?: LeaveTypeCode | null) =>
  code ? (LEAVE_TYPE_LABELS[code] ?? code) : '';

export interface MinimalUser {
  id: string;
  auth_id?: string;
  nip?: string;
  first_name?: string;
  last_name?: string;
}

export interface LeaveAttachment {
  id?: string;
  url: string;
  filename?: string;
  mimetype?: string;
  size?: number;
  created_at?: string;

  full_url?: string;
}

export interface LeaveApproval {
  id: string;
  approver_id: string;
  approver_level?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | string;
  note?: string | null;
  step_order?: number;
  decided_at?: string | null;
  approver?: MinimalUser;
}

export interface Leave {
  id: string;
  kind: LeaveKind;
  nip?: string;

  type_id?: string;
  type_code?: LeaveTypeCode;
  type_name?: string;

  requester_id: string;
  pic_user_id?: string;

  // ✅ NEW (selang-seling)
  dates?: string[];

  // ✅ OLD (range)
  start_date?: string; // YYYY-MM-DD
  end_date?: string; // YYYY-MM-DD

  minutes?: number | null;

  note?: string;
  status: LeaveStatus;

  requester?: MinimalUser;
  pic?: MinimalUser;
  approvals?: LeaveApproval[];
  attachments?: LeaveAttachment[];

  created_at?: string;
  updated_at?: string;
}

export interface Paginated<T> {
  data: T[];
  meta?: {
    page: number;
    per_page: number;
    total: number;
    total_pages: number;
    has_next: boolean;
    has_prev: boolean;
  };
}

export const ALL_LEAVE_TYPE_CODES: LeaveTypeCode[] = [
  'ANNUAL_LEAVE',
  'SICK_LEAVE',
  'COLLECTIVE_LEAVE',
  'MISCARRIAGE_LEAVE',
  'STATE_LEAVE',
  'SPOUSE_MATERNITY_LEAVE',
  'MARRIAGE_LEAVE',
  'CHILD_MARRIAGE_LEAVE',
  'IMMEDIATE_FAMILY_DEATH_LEAVE',
  'HOUSEMATE_FAMILY_DEATH_LEAVE',
  'HAJJ_LEAVE',
  'CIRCUMCISION_BAPTISM_LEAVE',
  'FORCE_MAJEURE_LEAVE',
  'ETC_LEAVE',
];

export type LeaveStatusStrict = 'SUBMITTED' | 'PENDING' | 'APPROVED' | 'REJECTED';

export const LEAVE_STATUS_STYLE: Record<
  LeaveStatusStrict | 'DEFAULT',
  { bg: string; text: string }
> = {
  SUBMITTED: { bg: 'bg-amber-100', text: 'text-amber-800' },
  PENDING: { bg: 'bg-amber-100', text: 'text-amber-800' },
  APPROVED: { bg: 'bg-emerald-100', text: 'text-emerald-700' },
  REJECTED: { bg: 'bg-rose-100', text: 'text-rose-800' },
  DEFAULT: { bg: 'bg-sky-100', text: 'text-sky-800' },
};

export const statusStyle = (s?: string) =>
  LEAVE_STATUS_STYLE[(s?.toUpperCase() as LeaveStatusStrict) ?? 'DEFAULT'] ??
  LEAVE_STATUS_STYLE.DEFAULT;

// Resolver generic nama jenis cuti untuk list/detail
export const resolveLeaveTypeGeneric = (raw?: Partial<Leave> | any): string => {
  if (!raw) return 'Cuti';

  const any = raw as any;

  const nameRaw =
    any.type_name ||
    any.typeName ||
    any.type?.name ||
    any.leave_type?.name ||
    any.category?.name ||
    any.leaveType?.name;

  if (nameRaw && String(nameRaw).trim()) {
    return String(nameRaw);
  }

  const codeRaw =
    any.type_code ||
    any.typeCode ||
    any.type?.code ||
    any.leave_type?.code ||
    any.category?.code ||
    any.leaveType?.code;

  if (codeRaw) {
    const normalized = String(codeRaw).toUpperCase().replace(/-/g, '_');

    const official = leaveTypeLabel(normalized as LeaveTypeCode);
    if (official && official !== normalized) return official;

    return normalized
      .replace(/_+/g, ' ')
      .toLowerCase()
      .replace(/\b\w/g, (c) => c.toUpperCase());
  }

  const k = (any.kind || '').toUpperCase();
  if (k === 'LEAVE') return 'Cuti';
  if (k === 'SICK') return 'Cuti Sakit';
  if (k === 'OTHER') return 'Cuti Khusus';
  return 'Cuti';
};

//===============================================================================================

export interface ILeave {
  id: string;
  kind: string;
  type_id: string;
  requester_id: string;

  // ✅ NEW
  dates?: string[];

  // ✅ OLD
  start_date?: string;
  end_date?: string;

  minutes: string | null;
  note: string;
  status: string;
  requester: IRequester;
  type: ITypeLeave;
  approvals: IApprovals[];
  attachments: ILeaveAttachment[];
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
