export interface ICheckApproval {
  id: string;
  approval: {
    status: string;
    level: string;
    note: string | null;
    decided_at: string;
    created_at: string;
    updated_at: string;
    approver: {
      id: string;
      auth_id: string;
      nip: string;
      first_name: string;
      last_name: string;
    };
  };
  request: {
    id: string;
    kind: string;
    status: string;
    note: string | null;
    start_date: string;
    end_date: string;
    minutes: number;
    is_canceled: boolean;
    cancel_reason: string | null;
    created_at: string;
    updated_at: string;
    requester: {
      id: string;
      auth_id: string;
      nip: string;
      first_name: string;
      last_name: string;
    };
    type: {
      id: string;
      kind: string;
      code: string;
      name: string;
    };
  };
}
