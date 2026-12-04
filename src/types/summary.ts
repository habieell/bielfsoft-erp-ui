// ui-hris\src\types\summary.ts

export interface ISummaryUser {
  start_date: Date;
  end_date: Date;
  users: {
    total: number;
    active: number;
    inactive: number;
  };

  roles: {
    admin: {
      total: number;
      active: number;
      inactive: number;
    };
    employee: {
      total: number;
      active: number;
      inactive: number;
    };
    finance: {
      total: number;
      active: number;
      inactive: number;
    };
    hr: {
      total: number;
      active: number;
      inactive: number;
    };
  };
}

export interface ISummaryCompany {
  contract_status: 'ACTIVE' | 'INACTIVE' | 'EXPIRED';
  total_company: number;
  total_office: number;
  total_department: number;
  total_position: number;
  total_employee: number;

  companies: {
    id: string;
    name: string;
    office_total: number;
    employee_total: number;

    offices: {
      id: string;
      company_id: string;
      name: string;
      department_total: number;
      employee_total: number;

      departments: {
        id: string;
        office_id: string;
        name: string;
        position_total: number;
        employee_total: number;

        positions?: {
          id: string;
          department_id: string;
          name: string;
          employee_total: number;
        }[];
      }[];
    }[];
  }[];
}

export type AttendanceSummaryMeQuery = {
  start_date?: string; // yyyy-MM-dd
  end_date?: string; // yyyy-MM-dd
};

export type AttendanceSummaryMeResponse = {
  status: number;
  message: string;
  data: {
    user_id: string;
    from_date: string;
    to_date: string;
    total_employees: number;

    summary: {
      absence: {
        last_month: AbsenceMonthBlock;
        current_month: AbsenceMonthBlock;
        increase_percent: number;
      };
      leave: {
        year: number;
        valid_from: string;
        valid_until: string;
        quota_days: number;
        used_days: number;
        remaining_days: number;
        usage_percent: number;
      };
    };

    attendance: {
      total: number;
      detail: {
        total_days: number;
        total_present: number;
        total_late: number;
        total_absent: number;
      };
    };

    permit: {
      total: number;
      detail: {
        approved: number;
        rejected: number;
        pending: number;
        by_type: {
          early_leave: number;
          late_arrival: number;
          leave_during_work_hours: number;
          personal_leave: number;
        };
      };
    };

    leave: {
      total: number;
      detail: {
        approved_days: number;
        approved: number;
        rejected: number;
        pending: number;
        remaining_days: number;
        by_type: {
          annual_leave: number;
          collective_leave: number;
          sick_leave: number;
        };
      };
    };

    business_trip: {
      total: number;
      detail: {
        by_type: Record<string, number>;
      };
    };
  };
};

export type AbsenceMonthBlock = {
  month_label: string;
  total_days: number;
  total_requests: number;
  total_permit_minutes: number;
  detail: {
    absent: { requests: number; days: number };
    business_trip: { requests: number; days: number };
    leave: { requests: number; days: number };
    sick: { requests: number; days: number };
    permit: { requests: number; minutes: number };
  };
};

export interface IAttendanceReport {
  identity: {
    user_id: string;
    name: string;
    nip: string;
    company: { id: string; name: string };
    office: { id: string; name: string };
    department: { id: string; name: string };
    position: { id: string; name: string };
  };
  summary: {
    total_present_days: number;
    total_late_days: number;
    total_absent_days: number;
    total_permit_days: number;
    total_leave_days: number;
    total_business_trip_days: number;
    total_compensation_days: number;
    total_work_minutes: number;
  };
  attendances: {
    date: Date;
    attendance_status: string;
    absence_status: string;
  };
}
