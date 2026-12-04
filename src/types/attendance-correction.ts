export type AttendanceCorrectionStatus = 'SUBMITTED' | 'APPROVED' | 'REJECTED';

export type AttendanceCorrectionTypeValue = 'LATE' | 'ABSENT';

export type AttendancePunchStatus =
  | 'ON_TIME'
  | 'LATE'
  | 'GO_HOME_EARLY'
  | 'ABSENT'
  | 'EARLY_LEAVE'
  | 'HOLIDAY_WORK'
  | 'OUT_OF_SCHEDULE';

export type AttendanceDayStatus =
  | 'PRESENT'
  | 'ABSENT'
  | 'ON_LEAVE'
  | 'ON_PERMIT'
  | 'ON_TRIP'
  | 'SICK'
  | 'OFFSITE'
  | 'COMPENSATION';

export interface AttendanceCorrectionUserPosition {
  id: string;
  name: string;
}

export interface AttendanceCorrectionUser {
  id: string;
  auth_id: string;
  nip: string;
  first_name: string;
  last_name: string;
  photo_url?: string | null;
  position: AttendanceCorrectionUserPosition | null;
}

export interface AttendanceCorrectionAttendance {
  id: string;
  date: string;
  punch_status: AttendancePunchStatus | null;
  day_status: AttendanceDayStatus | null;
  is_corrected: boolean;
}

export interface AttendanceCorrectionAttachment {
  id: string;
  url: string;
  filename: string;
  created_at: string;
}

export interface AttedanceCorrectionType {
  id: string;
  user_id: string;
  attendance_id: string | null;
  correction_type: AttendanceCorrectionTypeValue;
  correction_date: string;
  note: string | null;
  status: AttendanceCorrectionStatus;
  approved_by: string | null;
  approved_at: string | null;
  rejected_by: string | null;
  rejected_at: string | null;
  reject_reason: string | null;
  user: AttendanceCorrectionUser | null;
  attendance: AttendanceCorrectionAttendance | null;
  attachment: AttendanceCorrectionAttachment;
  updated_at: string;
  created_at: string;
}

export interface AttendanceCorrectionListResponse {
  success: boolean;
  message: string;
  data: AttedanceCorrectionType[];
  meta?: {
    page: number;
    per_page: number;
    total: number;
    total_pages: number;
    has_next?: boolean;
    has_prev?: boolean;
  };
}

export interface AttendanceCorrectionSingleResponse {
  success: boolean;
  message: string;
  data: AttedanceCorrectionType;
}

export interface AttendanceCorrectionCreatePayload {
  correction_type: AttendanceCorrectionTypeValue;
  correction_date: string;
  note: string;
  attachment?: File | null;
}
