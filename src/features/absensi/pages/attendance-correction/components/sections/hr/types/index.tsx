import { AttedanceCorrectionType } from '@/types/attendance-correction';

export type AttendanceCorrectionRow = AttedanceCorrectionType & {
  requester_name: string;
  requester_nip: string;
  requester_photo_url?: string | null;
  correction_type_label: string;
  status_label: string;
};

export type DetailDialogState = {
  open: boolean;
  item: AttendanceCorrectionRow | null;
};

export type AttachmentDialogState = {
  open: boolean;
  item: AttendanceCorrectionRow | null;
};

export type DecisionDialogState = {
  open: boolean;
  item: AttendanceCorrectionRow | null;
};
