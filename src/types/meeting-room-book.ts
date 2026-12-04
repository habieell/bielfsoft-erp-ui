export type MeetingRoomBookingStatus = 'BOOKED';

export interface MeetingRoomBookingRoom {
  id: string;
  code: string;
  name: string;
}

export interface MeetingRoomBookingOffice {
  id: string;
  name: string;
}

export interface MeetingRoomBookingCompany {
  id: string;
  name: string;
}

export interface MeetingRoomBookingUser {
  id: string;
  nip: string;
  first_name: string;
  last_name: string;
}

export interface MeetingRoomBookingItem {
  id: string;
  title: string;
  agenda: string | null;
  status: MeetingRoomBookingStatus;
  room: string;
  user: string;
  start_at: string;
  end_at: string;
  created_at: string;
  updated_at: string;
}

export interface MeetingRoomBookingDay {
  date: string;
  day: string;
  total_booking: number;
  items: MeetingRoomBookingItem[];
}

export interface MeetingRoomBookingDetail {
  id: string;
  booking_date: string;
  start_at: string;
  end_at: string;
  title: string;
  agenda: string | null;
  status: MeetingRoomBookingStatus;
  cancel_reason: string | null;
  canceled_at: string | null;
  room: MeetingRoomBookingRoom | null;
  office: MeetingRoomBookingOffice | null;
  company: MeetingRoomBookingCompany | null;
  user: MeetingRoomBookingUser | null;
  canceled_by: MeetingRoomBookingUser | null;
  updated_at: string;
  created_at: string;
}

export interface MeetingRoomOption {
  id: string;
  code: string;
  name: string;
  description: string | null;
  capacity: number | null;
  floor: string | null;
  status: string;
  office: {
    id: string;
    name: string;
  } | null;
  company: {
    id: string;
    name: string;
  } | null;
  updated_at: string;
  created_at: string;
}

export interface MeetingRoomBookingListResponse {
  status: number;
  message: string;
  data: MeetingRoomBookingDay[];
}

export interface MeetingRoomBookingDetailResponse {
  status: number;
  message: string;
  data: MeetingRoomBookingDetail;
}

export interface MeetingRoomOptionListResponse {
  status: number;
  message: string;
  data: MeetingRoomOption[];
  meta?: {
    page: number;
    per_page: number;
    total: number;
    total_pages: number;
    has_next?: boolean;
    has_prev?: boolean;
  };
}

export interface CreateMeetingRoomBookingPayload {
  meeting_room_id: string;
  title: string;
  agenda?: string | null;
  booking_date: string;
  start_time: string;
  end_time: string;
}

export interface UpdateMeetingRoomBookingPayload {
  meeting_room_id?: string;
  title?: string;
  agenda?: string | null;
  booking_date?: string;
  start_time?: string;
  end_time?: string;
}

export type MeetingRoomBookingQueryParams = {
  month: number;
  year: number;
  search?: string;
  meeting_room_id?: string;
  user_id?: string;
  status?: string;
};
