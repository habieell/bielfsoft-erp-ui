export interface IActivityLog {
  id: string;

  user: {
    id: string;
    name: string;
  };

  company: {
    id: string;
    name: string;
  };

  office: {
    id: string;
    name: string;
  };

  department: {
    id: string;
    name: string;
  };

  position: {
    id: string;
    name: string;
  };

  action: 'CREATE' | 'UPDATE' | 'DELETE' | string;
  category: 'LEAVE' | 'ATTENDANCE' | 'PERMIT' | string;

  http_method: 'GET' | 'POST' | 'PUT' | 'DELETE' | string;
  route_path: string;

  entity: {
    schema: string;
    table: string;
    id: string | null;
    code: string | null;
  };

  description: string;

  detail: {
    id: string;
    kind: string;
    note: string | null;

    type: {
      id: string;
      code: string;
      kind: string;
      name: string;
      max_days: number;
      max_minutes: number | null;
      affects_payroll: boolean;
      default_day_tag: string;
      default_penalty_percent: number;
      default_penalty_category: string;
    };

    status: string;
    minutes: number | null;
    type_id: string;

    start_date: string;
    end_date: string;
    created_at: string;
    updated_at: string;

    requester_id: string;
    requester: {
      id: string;
      nip: string;
      auth_id: string;
      first_name: string;
      last_name: string;
    };

    approvals: {
      id: string;
      note: string | null;
      status: string;
      step_order: number;
      approver_id: string;
      approver_level: string;
      decided_at: string | null;

      approver: {
        id: string;
        nip: string;
        auth_id: string;
        first_name: string;
        last_name: string;
      };
    }[];

    attachments: {
      id: string;
      url: string;
      filename: string;
      created_at: string;
    }[];
  };

  ip_address: string;
  user_agent: string;
  created_at: string;
}
