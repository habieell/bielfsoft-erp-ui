export type MeetingRoomStatus = 'ACTIVE' | 'INACTIVE';

export interface MeetingRoomOffice {
  id: string;
  name: string;
}

export interface MeetingRoomCompany {
  id: string;
  name: string;
}

export interface MeetingRoomType {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  capacity?: number | null;
  floor?: string | null;
  status: MeetingRoomStatus;
  office: MeetingRoomOffice | null;
  company: MeetingRoomCompany | null;
  updated_at: string;
  created_at: string;
}

export interface MeetingRoomListResponse {
  status: number;
  message: string;
  data: MeetingRoomType[];
  meta?: {
    page: number;
    per_page: number;
    total: number;
    total_pages: number;
    has_next?: boolean;
    has_prev?: boolean;
  };
}

export interface MeetingRoomSingleResponse {
  status: number;
  message: string;
  data: MeetingRoomType;
}

export interface MeetingRoomCreatePayload {
  office_id?: string | null;
  code: string;
  name: string;
  description?: string | null;
  capacity?: number | null;
  floor?: string | null;
  status?: MeetingRoomStatus;
}

export interface MeetingRoomUpdatePayload {
  office_id?: string | null;
  code: string;
  name: string;
  description?: string | null;
  capacity?: number | null;
  floor?: string | null;
  status: MeetingRoomStatus;
}
