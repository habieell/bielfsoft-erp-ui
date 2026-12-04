// lib/mock/finance-attendance.ts

/* ===================== Types ===================== */

export type CompanyId = 'ICG' | 'IMK';

export type FinAttSummary = {
  /** Unik per periode, contoh: "PAY-2025-07-U3" */
  id: string;
  /** Periode "YYYY-MM" */
  periodYM: string;
  /** Kode perusahaan pembebanan: ICG / IMK */
  companyId: CompanyId;

  /** Identitas karyawan */
  userId: string;
  nip: string;
  name: string;
  avatar?: string; // optional (untuk kartu/avatar)
  division?: string;

  /** Gaji pokok per bulan */
  baseSalary: number;

  /** Ringkas kehadiran */
  counts: {
    present: number; // hadir
    late: number; // potong 1% per kejadian
    leave: number; // izin/sakit/cuti — 0% potong (mock)
    absent: number; // alpha — potong 2% per kejadian
  };

  notes?: string;
};

/* ===================== Kebijakan Potong ===================== */

export const POLICY = {
  latePercent: 0.01, // 1% per telat
  absentPercent: 0.02, // 2% per alpha
};

/* ===================== Data Mock ===================== */
/**
 * Mapping contoh (selaras dengan mock lain):
 * - U3 = Habiel Putra Wardana — ICG-JKT-0001 — IT Directorate → ICG
 * - U2 = Siti Aminah          — ICG-BDG-0002 — People           → ICG
 * - U5 = Joko Widodo          — ICG-JKT-0005 — HR               → ICG
 * - U4 = Rina Widiastuti      — ICG-JKT-0004 — Finance          → ICG
 * - U6 = Andi Pratama         — IMK-JKT-0003 — Sales            → IMK
 */
export const FIN_ATTENDANCE: FinAttSummary[] = [
  {
    id: 'PAY-2025-07-U3',
    periodYM: '2025-07',
    companyId: 'ICG',
    userId: 'U3',
    nip: 'ICG-JKT-0001',
    name: 'Habiel Putra Wardana',
    avatar: '/images/avatar.svg',
    division: 'IT Directorate',
    baseSalary: 10_000_000,
    counts: { present: 20, late: 2, leave: 1, absent: 0 },
    notes: 'Lembur beberapa kali (tidak mempengaruhi pokok).',
  },
  {
    id: 'PAY-2025-07-U2',
    periodYM: '2025-07',
    companyId: 'ICG',
    userId: 'U2',
    nip: 'ICG-BDG-0002',
    name: 'Siti Aminah',
    avatar: '/images/avatar-two.svg',
    division: 'People',
    baseSalary: 8_500_000,
    counts: { present: 18, late: 1, leave: 2, absent: 1 },
  },
  {
    id: 'PAY-2025-07-U5',
    periodYM: '2025-07',
    companyId: 'ICG',
    userId: 'U5',
    nip: 'ICG-JKT-0005',
    name: 'Joko Widodo',
    avatar: '/images/avatar-three.svg',
    division: 'HR',
    baseSalary: 7_200_000,
    counts: { present: 20, late: 0, leave: 0, absent: 0 },
  },
  {
    id: 'PAY-2025-07-U4',
    periodYM: '2025-07',
    companyId: 'ICG',
    userId: 'U4',
    nip: 'ICG-JKT-0004',
    name: 'Rina Widiastuti',
    avatar: '/images/avatar-four.svg',
    division: 'Finance',
    baseSalary: 9_300_000,
    counts: { present: 17, late: 3, leave: 1, absent: 0 },
  },
  {
    id: 'PAY-2025-07-U6',
    periodYM: '2025-07',
    companyId: 'IMK',
    userId: 'U6',
    nip: 'IMK-JKT-0003',
    name: 'Andi Pratama',
    avatar: '/images/avatar-five.svg',
    division: 'Sales',
    baseSalary: 6_800_000,
    counts: { present: 16, late: 1, leave: 1, absent: 2 },
  },
];

/* ===================== Logic / Helpers ===================== */

/** Perhitungan potongan + take home pay */
export function computePayroll(r: FinAttSummary) {
  const lateCut = r.baseSalary * POLICY.latePercent * r.counts.late;
  const absentCut = r.baseSalary * POLICY.absentPercent * r.counts.absent;
  const leaveCut = 0; // asumsi: izin/sakit/cuti tidak dipotong (bisa diubah)
  const totalCut = lateCut + absentCut + leaveCut;
  const takeHome = r.baseSalary - totalCut;

  return { lateCut, absentCut, leaveCut, totalCut, takeHome };
}

/** Format Rupiah */
export const rp = (n: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(n);

/** Label bulan "Juli 2025" dari "YYYY-MM" */
export const monthLabel = (ym: string) => {
  const [y, m] = ym.split('-').map(Number);
  return new Date(y, (m || 1) - 1, 1).toLocaleString('id-ID', {
    month: 'long',
    year: 'numeric',
  });
};

/** Daftar periode tersedia (desc) */
export const listPeriods = () =>
  Array.from(new Set(FIN_ATTENDANCE.map((r) => r.periodYM)))
    .sort()
    .reverse();

/** Ambil data by id */
export const getFinAttById = (id: string) => FIN_ATTENDANCE.find((r) => r.id === id);

/** Daftar perusahaan (opsi filter) */
export const COMPANIES: { id: CompanyId; name: string }[] = [
  { id: 'ICG', name: 'PT. Indonesia Consultindo Global' },
  { id: 'IMK', name: 'PT. Indonesia Melihat Kamu' },
];

/** Filter by periode & perusahaan (opsional) */
export function getFinAttByPeriodAndCompany(periodYM: string, companyId?: CompanyId) {
  return FIN_ATTENDANCE.filter(
    (r) => r.periodYM === periodYM && (!companyId || r.companyId === companyId)
  );
}
