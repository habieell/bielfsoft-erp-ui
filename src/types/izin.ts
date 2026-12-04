// ui-hris/src/types/izin.ts

export type IzinStatus =
  | 'SUBMITTED'
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'DONE'
  | 'CANCELLED'
  // tolerate lowercase from BE
  | 'submitted'
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'done'
  | 'cancelled';

export type IzinJenis =
  | 'Pulang Cepat'
  | 'Sakit'
  | 'Tidak Masuk'
  | 'Meninggalkan Jam Kerja'
  | string;

export type IzinRequester = {
  id?: string;
  first_name?: string;
  last_name?: string;
  nip?: string;
  avatar_url?: string | null;
  email?: string;
  phone?: string;
};

export type IzinAttachment = {
  id?: string;
  url: string;
  filename?: string;
  mimetype?: string;
  size?: number; // bytes
  created_at?: string;
};

export type Izin = {
  id: string;

  // master type (nama & kode jenis izin)
  type_code?: string | null; // e.g. 'TELAT' | 'PULANG_AWAL'
  type_name?: string | null; // e.g. 'Telat' | 'Pulang Cepat'

  // pemohon
  requester?: IzinRequester | null;

  // periode / jam
  start_date: string; // YYYY-MM-DD
  end_date: string; // YYYY-MM-DD
  start_time?: string | null; // HH:mm (opsional)
  end_time?: string | null; // HH:mm (opsional)

  // info
  note?: string | null;
  status: IzinStatus;

  // PIC/atasan
  pic_user_id?: string | null;

  // lampiran
  attachments?: IzinAttachment[];

  // meta
  created_at?: string;
  updated_at?: string;
};

export type PaginatedMeta = {
  page: number;
  per_page: number;
  total: number;
  total_pages: number;
  has_next: boolean;
  has_prev: boolean;
};

export type IzinListResponse = {
  data: Izin[];
  meta: PaginatedMeta;
};

export type IzinDetailResponse = {
  data: Izin;
};

export type CreateIzinBody = {
  type_code: string;
  type_id?: string | number;
  start_date: string;
  end_date: string;
  start_time?: string | null;
  end_time?: string | null;
  note?: string | null;
  pic_user_id?: string | null;
  attachments?: File[];
};

export type IzinCreateResponse = {
  data: Izin;
  message?: string;
};

export type IzinActionResponse = {
  data: Izin;
  message?: string;
};

export type IzinListParams = {
  page?: number;
  per_page?: number;
  status?: IzinStatus | string;
  jenis?: IzinJenis | string;
  sort?: string; // 'created_at' | 'start_date' | etc
  order?: 'asc' | 'desc';
  q?: string;
  start_date?: string;
  end_date?: string;
};
