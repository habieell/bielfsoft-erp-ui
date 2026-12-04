import { MeetingRoomBookingDay, MeetingRoomBookingItem } from '@/types/meeting-room-book';

export type BookingDayCard = MeetingRoomBookingDay & {
  day_label: string;
  date_label: string;
  month_label: string;
};

export type BookingItemDialogState = {
  open: boolean;
  day: BookingDayCard | null;
};

export type BookingFormDialogState = {
  open: boolean;
  mode: 'create' | 'edit';
  item: MeetingRoomBookingItem | null;
  defaultDate?: string;
};
