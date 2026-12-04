export interface CalendarDay {
  date: string; // ISO: 2025-12-01T00:00:00Z
  year: number;
  month: number; // 1-12
  day: number; // 1-31
  day_of_week: number; // 1=Mon ... 7=Sun
  day_name: string; // Senin, Selasa, dst
  is_weekend: boolean;
  is_working_day: boolean;
  is_holiday: boolean;
  is_national_holiday: boolean;
  is_joint_leave: boolean;
  description: string;
  ref: string;
  source: 'SYSTEM' | 'COMPANY';
}

export interface UpdateCalendarForm {
  date?: string;
  is_holiday: boolean;
  is_national_holiday?: boolean;
  is_joint_leave?: boolean;
  description?: string | null;
  source?: string;
  ref?: string;
}
