// lib/mock/reimbursements.ts

export type ReimbStatus = 'Menunggu' | 'Disetujui' | 'Ditolak' | 'Dibayar';
export type ReimbType = 'Transport' | 'Makan' | 'Kesehatan' | 'Operasional' | 'Lainnya';

export type ReimbItem = { label: string; qty?: number; nominal: number };
export type ReimbFile = { name: string; url?: string };

export type ReimbRow = {
  id: string;
  userId: string; // ⬅️ pemilik pengajuan (Wajib)
  tanggal: string; // ISO YYYY-MM-DD
  nip: string;
  nama: string;
  divisi?: string;
  tipe: ReimbType;
  deskripsi: string;
  nominal: number;
  status: ReimbStatus;
  items?: ReimbItem[];
  files?: ReimbFile[];
  notes?: string;
};

/**
 * Dummy users (selaras mock lainnya):
 * U3 = Habiel Putra Wardana — ICG-JKT-0001 — IT Directorate
 * U2 = Siti Aminah         — ICG-BDG-0002 — People
 * U5 = Joko Widodo         — ICG-JKT-0005 — HR
 * U4 = Rina Widiastuti     — ICG-JKT-0004 — Finance
 * U6 = Andi Pratama        — IMK-JKT-0003 — Sales
 */
export const REIMBURSEMENTS: ReimbRow[] = [
  // ==== PUNYA HABIEL (U3) =================================================
  {
    id: 'RB-0001',
    userId: 'U3',
    tanggal: '2025-07-03',
    nip: 'ICG-JKT-0001',
    nama: 'Habiel Putra Wardana',
    divisi: 'IT Directorate',
    tipe: 'Transport',
    deskripsi: 'Grab meeting client',
    nominal: 125_000,
    status: 'Dibayar',
    items: [{ label: 'GrabCar', nominal: 125_000 }],
    files: [{ name: 'struk_grab.jpg' }],
    notes: 'Dibayar pada 05 Jul 2025 oleh Finance.',
  },
  {
    id: 'RB-0006',
    userId: 'U3',
    tanggal: '2025-07-14',
    nip: 'ICG-JKT-0001',
    nama: 'Habiel Putra Wardana',
    divisi: 'IT Directorate',
    tipe: 'Makan',
    deskripsi: 'Overtime meal x1 (deploy malam)',
    nominal: 45_000,
    status: 'Menunggu',
    items: [{ label: 'Makan lembur', qty: 1, nominal: 45_000 }],
    files: [{ name: 'nota_kantin.pdf' }],
  },

  // ==== ORANG LAIN =========================================================
  {
    id: 'RB-0002',
    userId: 'U2',
    tanggal: '2025-07-05',
    nip: 'ICG-BDG-0002',
    nama: 'Siti Aminah',
    divisi: 'People',
    tipe: 'Makan',
    deskripsi: 'Overtime meal x2',
    nominal: 90_000,
    status: 'Disetujui',
    items: [{ label: 'Makan lembur', qty: 2, nominal: 90_000 }],
    files: [{ name: 'nota_kantin.pdf' }],
  },
  {
    id: 'RB-0003',
    userId: 'U6',
    tanggal: '2025-07-08',
    nip: 'IMK-JKT-0003',
    nama: 'Andi Pratama',
    divisi: 'Sales',
    tipe: 'Operasional',
    deskripsi: 'Cetak materi sales',
    nominal: 310_000,
    status: 'Menunggu',
    items: [
      { label: 'Cetak brosur', nominal: 210_000 },
      { label: 'Bundling / jilid', nominal: 100_000 },
    ],
  },
  {
    id: 'RB-0004',
    userId: 'U4',
    tanggal: '2025-07-10',
    nip: 'ICG-JKT-0004',
    nama: 'Rina Widiastuti',
    divisi: 'Finance',
    tipe: 'Kesehatan',
    deskripsi: 'Obat flu (BPJS partial)',
    nominal: 180_000,
    status: 'Ditolak',
    notes: 'Tidak ada bukti pembayaran.',
  },
  {
    id: 'RB-0005',
    userId: 'U5',
    tanggal: '2025-07-12',
    nip: 'ICG-JKT-0005',
    nama: 'Joko Widodo',
    divisi: 'HR',
    tipe: 'Transport',
    deskripsi: 'Tol & parkir kunjungan',
    nominal: 72_000,
    status: 'Dibayar',
  },
];

// ===== Helpers untuk UI =====

/** Ambil data milik user tertentu. */
export function getMyReimbursements(userId: string): ReimbRow[] {
  return REIMBURSEMENTS.filter((r) => r.userId === userId);
}

/** Ambil detail by id. */
export function getReimbursementById(id: string): ReimbRow | undefined {
  return REIMBURSEMENTS.find((r) => r.id === id);
}
