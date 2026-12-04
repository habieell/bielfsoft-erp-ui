// ui-hris/src/types/compensation.ts

export type CompensationBasis = 'DAY' | 'HOUR';

export type CompensationEventDate = {
  id: string;
  event_date: string;
};

export type CompensationUserLite = {
  id: string;
  nip?: string;
  first_name?: string;
  last_name?: string;
  name?: string;
};

export type CompensationMemberDate = {
  id: string;
  event_date: string;
  compensation_date: string;
  basis: CompensationBasis;
  compensated_start_time: string | null;
  note?: string | null;
};

export type CompensationMember = {
  user: CompensationUserLite;
  dates: CompensationMemberDate[];
};

export type CompensationOfficeLite = {
  id: string;
  name: string;
  office_type?: string;
};

export type CompensationCompanyLite = {
  id: string;
  name: string;
};

export type CompensationEvent = {
  id: string;
  office_id: string;

  name: string;
  description?: string | null;

  office?: CompensationOfficeLite;
  company?: CompensationCompanyLite;

  dates?: CompensationEventDate[];
  members?: CompensationMember[];
  member_count?: number;

  created_at?: string;
  updated_at?: string;
};

export type CompensationMemberInput = {
  user_id: string;

  event_date: string;
  compensation_date: string;

  basis: CompensationBasis;
  compensated_start_time: string | null;
  note?: string | null;
};

export type UpsertCompensationEventPayload = {
  office_id: string;
  name: string;
  description?: string | null;

  event_dates: string[];
  members: CompensationMemberInput[];
};
