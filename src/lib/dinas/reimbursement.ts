// lib/dinas/reimbursement.ts
// Mock Reimbursement service untuk role HC

export type ReimbStatus = 'Submitted' | 'Reviewed' | 'Approved' | 'Rejected' | 'Paid';

export type ReimbCategory = 'Transport' | 'Accommodation' | 'Meals' | 'Allowance' | 'Other';

export interface ReimbItem {
  id: string;
  date: string; // ISO date
  category: ReimbCategory;
  description: string;
  amount: number;
  receiptUrl?: string;
}

export interface Reimbursement {
  id: string; // e.g. RB-2025-0001
  employeeId: string; // NIP / ID internal
  employeeName: string;
  department: string;
  location?: string;
  tripId?: string; // relasi ke PD/Surat Tugas (opsional)
  submittedAt: string; // ISO datetime
  reviewedAt?: string;
  approvedAt?: string;
  paidAt?: string;
  status: ReimbStatus;
  approver?: string; // nama HC approver
  notes?: string;
  items: ReimbItem[];
  total: number; // cached total (items.reduce)
}

const fmtId = (n: number) => `RB-2025-${String(n).padStart(4, '0')}`;

const nowISO = () => new Date().toISOString();

function sum(items: ReimbItem[]) {
  return items.reduce((a, b) => a + (b.amount || 0), 0);
}

/** In-memory store */
const DB: Reimbursement[] = [
  {
    id: fmtId(1),
    employeeId: 'ICG-JKT-0005',
    employeeName: 'Yusuf Ramadhan',
    department: 'Engineering',
    location: 'Jakarta',
    tripId: 'PD-0004',
    submittedAt: '2025-08-21T09:05:00.000Z',
    reviewedAt: '2025-08-22T04:00:00.000Z',
    status: 'Reviewed',
    approver: 'HC Admin',
    notes: 'Cek bukti taksi sudah ok.',
    items: [
      {
        id: 'i-1',
        date: '2025-08-20',
        category: 'Transport',
        description: 'Taksi CGK → Hotel',
        amount: 185000,
      },
      {
        id: 'i-2',
        date: '2025-08-20',
        category: 'Meals',
        description: 'Makan malam klien',
        amount: 92000,
      },
      {
        id: 'i-3',
        date: '2025-08-21',
        category: 'Accommodation',
        description: 'Hotel 1 malam',
        amount: 650000,
      },
    ],
    total: 927000,
  },
  {
    id: fmtId(2),
    employeeId: 'IMK-SBY-0007',
    employeeName: 'Nadia Putri',
    department: 'Sales',
    location: 'Surabaya',
    submittedAt: '2025-08-24T03:12:00.000Z',
    status: 'Submitted',
    items: [
      {
        id: 'i-1',
        date: '2025-08-23',
        category: 'Transport',
        description: 'GrabBike kantor → bandara',
        amount: 44000,
      },
      {
        id: 'i-2',
        date: '2025-08-23',
        category: 'Meals',
        description: 'Lunch bandara',
        amount: 58000,
      },
    ],
    total: 102000,
  },
  {
    id: fmtId(3),
    employeeId: 'ICG-JKT-0001',
    employeeName: 'Budi Santoso',
    department: 'Engineering',
    location: 'Jakarta',
    submittedAt: '2025-08-10T02:00:00.000Z',
    approvedAt: '2025-08-11T07:15:00.000Z',
    paidAt: '2025-08-15T02:30:00.000Z',
    status: 'Paid',
    approver: 'HC Admin',
    items: [
      {
        id: 'i-1',
        date: '2025-08-09',
        category: 'Allowance',
        description: 'Uang saku (1 hari)',
        amount: 100000,
      },
      {
        id: 'i-2',
        date: '2025-08-09',
        category: 'Transport',
        description: 'Taksi Hotel → Meeting',
        amount: 65000,
      },
    ],
    total: 165000,
  },
];

/* ----------------------------- Queries ----------------------------- */

export type ListFilter = {
  q?: string;
  status?: ReimbStatus | 'ALL';
};

export function list(filter?: ListFilter): Reimbursement[] {
  let data = [...DB];
  if (filter?.status && filter.status !== 'ALL') {
    data = data.filter((d) => d.status === filter.status);
  }
  const q = (filter?.q ?? '').trim().toLowerCase();
  if (q) {
    data = data.filter((d) => {
      const bag =
        `${d.id} ${d.employeeName} ${d.department} ${d.location ?? ''} ${d.tripId ?? ''}`.toLowerCase();
      return bag.includes(q);
    });
  }
  // default order: latest submitted first
  return data.sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());
}

export function find(id: string) {
  return DB.find((d) => d.id === id);
}

export function countsByStatus(): Record<ReimbStatus | 'ALL', number> {
  const res = {
    ALL: DB.length,
    Submitted: 0,
    Reviewed: 0,
    Approved: 0,
    Rejected: 0,
    Paid: 0,
  } as Record<ReimbStatus | 'ALL', number>;
  for (const r of DB) res[r.status] += 1;
  return res;
}

/* ----------------------------- Mutations --------------------------- */

export function review(id: string, by = 'HC Admin', note?: string) {
  const r = find(id);
  if (!r) return;
  r.status = 'Reviewed';
  r.reviewedAt = nowISO();
  r.approver = by;
  if (note) r.notes = note;
  return r;
}

export function approve(id: string, by = 'HC Admin', note?: string) {
  const r = find(id);
  if (!r) return;
  r.status = 'Approved';
  r.approvedAt = nowISO();
  r.approver = by;
  if (note) r.notes = note;
  return r;
}

export function reject(id: string, by = 'HC Admin', note?: string) {
  const r = find(id);
  if (!r) return;
  r.status = 'Rejected';
  r.approver = by;
  r.notes = note ?? r.notes;
  return r;
}

export function markPaid(id: string) {
  const r = find(id);
  if (!r) return;
  r.status = 'Paid';
  r.paidAt = nowISO();
  return r;
}

/* ----------------------------- Utils ------------------------------- */

export function recomputeTotal(id: string) {
  const r = find(id);
  if (!r) return;
  r.total = sum(r.items);
  return r.total;
}

export const ReimbService = {
  list,
  find,
  countsByStatus,
  review,
  approve,
  reject,
  markPaid,
  recomputeTotal,
};
export default ReimbService;
