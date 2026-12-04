// lib/mock/izin.ts

/* ===================
 * Types
 * =================== */
export type IzinStatus = 'pending' | 'approved' | 'rejected' | 'done' | 'cancelled';

export type IzinJenis = 'Pulang Cepat' | 'Sakit' | 'WFH' | 'Tidak Masuk';

export type IzinRow = {
  id: string;
  userId: string; // pakai id karyawan dari pusat data
  nip?: string; // ⬅️ (NEW) NIP karyawan (optional agar backward-compatible)
  name: string;
  avatar?: string;
  jenis: IzinJenis;
  kategori?: string; // misal: Operasional, Personal, dll
  tanggal: string; // YYYY-MM-DD
  status: IzinStatus;
  keterangan?: string;
  department?: string; // opsional
};

export type IzinDetail = IzinRow & {
  // data tambahan untuk halaman detail
  jamMulai?: string; // contoh: jam datang (telat) / jam mulai izin
  jamSelesai?: string; // contoh: jam pulang (pulang cepat)
  durasiJam?: number;
  lampiran?: {
    filename: string;
    url: string;
    mime: string; // "application/pdf", "image/png", dst
    sizeKB?: number;
  };
};

/* ===================
 * Dummy data – hanya milik Habiel
 * userId disamakan dengan pusat data: EMP-0001
 * =================== */

const ME_ID = 'EMP-0001';
const ME_NIP = 'ICG-JKT-0001'; // ⬅️ contoh NIP
const ME_NAME = 'Habiel Putra Wardana';
const ME_AVATAR = '/images/avatar.svg';

export const IZIN_MOCK: IzinRow[] = [
  {
    id: 'IZN-2025-0001',
    userId: ME_ID,
    nip: ME_NIP,
    name: ME_NAME,
    avatar: ME_AVATAR,
    jenis: 'WFH',
    kategori: 'Project Engineering',
    tanggal: '2025-09-03',
    status: 'pending',
    keterangan: 'WFH karena koordinasi deployment malam',
    department: 'IT Directorate',
  },
  {
    id: 'IZN-2025-0002',
    userId: ME_ID,
    nip: ME_NIP,
    name: ME_NAME,
    avatar: ME_AVATAR,
    jenis: 'Pulang Cepat',
    kategori: 'Operasional',
    tanggal: '2025-09-10',
    status: 'approved',
    keterangan: 'Urusan keluarga',
    department: 'IT Directorate',
  },
  {
    id: 'IZN-2025-0003',
    userId: ME_ID,
    nip: ME_NIP,
    name: ME_NAME,
    avatar: ME_AVATAR,
    jenis: 'Sakit',
    kategori: 'Personal',
    tanggal: '2025-08-06',
    status: 'done',
    keterangan: 'Demam; ada surat dokter',
    department: 'IT Directorate',
  },
  {
    id: 'IZN-2025-0004',
    userId: ME_ID,
    nip: ME_NIP,
    name: ME_NAME,
    avatar: ME_AVATAR,
    jenis: 'Tidak Masuk',
    kategori: 'Personal',
    tanggal: '2025-08-02',
    status: 'cancelled',
    keterangan: '—',
    department: 'IT Directorate',
  },
];

export const IZIN_DETAIL: IzinDetail[] = [
  {
    id: 'IZN-2025-0001',
    userId: ME_ID,
    nip: ME_NIP,
    name: ME_NAME,
    avatar: ME_AVATAR,
    jenis: 'WFH',
    kategori: 'Project Engineering',
    tanggal: '2025-09-03',
    status: 'pending',
    jamMulai: '09:00',
    jamSelesai: '17:00',
    durasiJam: 8,
    keterangan: 'WFH karena koordinasi deployment malam',
    department: 'IT Directorate',
  },
  {
    id: 'IZN-2025-0002',
    userId: ME_ID,
    nip: ME_NIP,
    name: ME_NAME,
    avatar: ME_AVATAR,
    jenis: 'Pulang Cepat',
    kategori: 'Operasional',
    tanggal: '2025-09-10',
    status: 'approved',
    jamMulai: '15:00', // jam mulai izin (keluar lebih cepat)
    jamSelesai: '17:00',
    durasiJam: 2,
    keterangan: 'Urusan keluarga',
    department: 'IT Directorate',
  },
  {
    id: 'IZN-2025-0003',
    userId: ME_ID,
    nip: ME_NIP,
    name: ME_NAME,
    avatar: ME_AVATAR,
    jenis: 'Sakit',
    kategori: 'Personal',
    tanggal: '2025-08-06',
    status: 'done',
    jamMulai: '08:00',
    jamSelesai: '17:00',
    durasiJam: 9,
    keterangan: 'Demam; ada surat dokter',
    lampiran: {
      filename: 'surat_dokter.pdf',
      url: '/files/surat_dokter.pdf',
      mime: 'application/pdf',
      sizeKB: 220,
    },
    department: 'IT Directorate',
  },
  {
    id: 'IZN-2025-0004',
    userId: ME_ID,
    nip: ME_NIP,
    name: ME_NAME,
    avatar: ME_AVATAR,
    jenis: 'Tidak Masuk',
    kategori: 'Personal',
    tanggal: '2025-08-02',
    status: 'cancelled',
    keterangan: '—',
    department: 'IT Directorate',
  },
];

/* ===================
 * Helper
 * =================== */
export const getIzinById = (id: string) => IZIN_DETAIL.find((x) => x.id === id);
