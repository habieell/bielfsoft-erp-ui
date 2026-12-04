import { ICompany, IOffice } from '@/types/company';
import { MeetingRoomType } from '@/types/meeting-room';

export type MeetingRoomRow = MeetingRoomType & {
  company_name: string;
  office_name: string;
  status_label: string;
};

export type DetailDialogState = {
  open: boolean;
  item: MeetingRoomRow | null;
};

export type FormDialogState = {
  open: boolean;
  mode: 'create' | 'edit';
  item: MeetingRoomRow | null;
};

export type MeetingRoomReferenceValue = {
  companyOptions: ICompany[];
  officeOptions: IOffice[];
  companyLoading: boolean;
  officeLoading: boolean;
};
