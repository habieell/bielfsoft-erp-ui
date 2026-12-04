// lib/mock/cuti.ts

export type CutiStatus = 'pending' | 'approved' | 'rejected' | 'done' | 'cancelled';
export type JenisCuti = 'Tahunan' | 'Sakit' | 'Khusus';

export type CutiRow = {
  id: string;
  name: string;
  avatar?: string;

  // Profil (opsional – untuk detail/print)
  division?: string;
  position?: string;
  businessUnit?: string;

  // Data cuti
  jenis: JenisCuti;
  tanggalMulai: string; // yyyy-mm-dd
  tanggalSelesai: string; // yyyy-mm-dd
  tanggalMasuk: string; // yyyy-mm-dd (kembali kerja)
  totalHari: number;
  status: CutiStatus;
  keterangan?: string;

  // Lampiran (opsional)
  lampiran?: { filename: string; url: string };
};

// ===== Helper =====
export function daysBetweenInclusive(a: string, b: string) {
  const d1 = new Date(a);
  const d2 = new Date(b);
  const diff = d2.getTime() - d1.getTime();
  if (isNaN(diff)) return 0;
  return Math.max(1, Math.floor(diff / 86400000) + 1);
}

// ===== Current user mock (riwayat 1 karyawan) =====
const U = {
  name: 'Habiel Putra Wardana',
  avatar: '/images/avatars/01.png',
  division: 'IT Directorate',
  position: 'Fullstack Developer',
  businessUnit: 'PT. Indonesia Consultindo Global',
};

// ===== Data mock (semua untuk 1 karyawan di atas) =====
export const CUTI_MOCK: CutiRow[] = [
  {
    id: 'CT-0001',
    name: U.name,
    avatar: U.avatar,
    division: U.division,
    position: U.position,
    businessUnit: U.businessUnit,
    jenis: 'Tahunan',
    tanggalMulai: '2025-09-18',
    tanggalSelesai: '2025-09-19',
    tanggalMasuk: '2025-09-22',
    totalHari: daysBetweenInclusive('2025-09-18', '2025-09-19'),
    status: 'pending',
    keterangan: 'Libur keluarga.',
  },
  {
    id: 'CT-0002',
    name: U.name,
    avatar: U.avatar,
    division: U.division,
    position: U.position,
    businessUnit: U.businessUnit,
    jenis: 'Khusus',
    tanggalMulai: '2025-08-07',
    tanggalSelesai: '2025-08-08',
    tanggalMasuk: '2025-08-11',
    totalHari: daysBetweenInclusive('2025-08-07', '2025-08-08'),
    status: 'approved',
    keterangan: 'Keperluan keluarga.',
    lampiran: { filename: 'surat_keterangan.pdf', url: '/mock/surat_keterangan.pdf' },
  },
  {
    id: 'CT-0003',
    name: U.name,
    avatar: U.avatar,
    division: U.division,
    position: U.position,
    businessUnit: U.businessUnit,
    jenis: 'Sakit',
    tanggalMulai: '2025-09-02',
    tanggalSelesai: '2025-09-03',
    tanggalMasuk: '2025-09-04',
    totalHari: daysBetweenInclusive('2025-09-02', '2025-09-03'),
    status: 'rejected',
    keterangan: 'Demam tinggi (mock).',
  },
  {
    id: 'CT-0004',
    name: U.name,
    avatar: U.avatar,
    division: U.division,
    position: U.position,
    businessUnit: U.businessUnit,
    jenis: 'Tahunan',
    tanggalMulai: '2025-09-25',
    tanggalSelesai: '2025-09-30',
    tanggalMasuk: '2025-10-01',
    totalHari: daysBetweenInclusive('2025-09-25', '2025-09-30'),
    status: 'done',
    keterangan: 'Cuti tahunan (mock).',
  },
];

// ===== Accessor =====
export function getCutiById(id: string) {
  return CUTI_MOCK.find((r) => r.id === id);
}
