// lib/dinas/travel-requests.ts

import { randomUUID as nodeRandomUUID } from 'crypto'; // Node only

export type TRStatus = 'draft' | 'submitted' | 'approved' | 'rejected';

/** Siapa yang menandatangani & kapan */
export type SignatureRole = 'finance' | 'hr' | 'manager';
export type Signature = {
  byName: string;
  byRole: SignatureRole;
  signedAt: string; // ISO
};

export type TRCostItem = {
  id: string;
  date: string; // ISO date
  category: 'Transport' | 'Lodging' | 'Meals' | 'Allowance' | 'Other';
  description: string;
  qty?: number;
  unit?: string;
  price: number; // per unit
};

export type TravelRequest = {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  city: string;
  purpose: string;
  departDate: string; // ISO
  returnDate: string; // ISO
  status: TRStatus;
  notes?: string;

  estimate: {
    items: TRCostItem[];
    advance?: number; // potongan / uang muka
    tax?: number; // pajak/fee tambahan
  };

  /** Tanda tangan yang sudah meng-approve */
  signatures?: Partial<Record<SignatureRole, Signature>>;

  createdAt: string;
  updatedAt: string;
};

// ---------- MOCK DB ----------
let DB: TravelRequest[] = [
  {
    id: 'PD-0001',
    employeeId: 'EMP-001',
    employeeName: 'Budi Santoso',
    department: 'Finance',
    city: 'Surabaya',
    purpose: 'Audit Vendor',
    departDate: '2025-08-14',
    returnDate: '2025-08-16',
    status: 'approved',
    notes: 'Bawa dokumen pendukung.',
    estimate: {
      items: [
        {
          id: 'it1',
          date: '2025-08-14',
          category: 'Transport',
          description: 'Tiket PP',
          qty: 1,
          unit: 'paket',
          price: 1_500_000,
        },
        {
          id: 'it2',
          date: '2025-08-14',
          category: 'Lodging',
          description: 'Hotel 2 malam',
          qty: 2,
          unit: 'malam',
          price: 450_000,
        },
        {
          id: 'it3',
          date: '2025-08-14',
          category: 'Meals',
          description: 'Uang makan 3 hari',
          qty: 3,
          unit: 'hari',
          price: 120_000,
        },
      ],
      advance: 0,
      tax: 0,
    },
    // contoh: sudah ditandatangani Finance
    signatures: {
      finance: { byName: 'Dwi Permatasari', byRole: 'finance', signedAt: '2025-08-10T08:05:00Z' },
    },
    createdAt: '2025-08-01T08:00:00Z',
    updatedAt: '2025-08-10T08:05:00Z',
  },
  {
    id: 'PD-0002',
    employeeId: 'EMP-002',
    employeeName: 'Rani Putri',
    department: 'Sales',
    city: 'Bandung',
    purpose: 'Meeting Client',
    departDate: '2025-08-20',
    returnDate: '2025-08-21',
    status: 'submitted',
    estimate: {
      items: [
        {
          id: 'it1',
          date: '2025-08-20',
          category: 'Transport',
          description: 'Travel PP',
          qty: 1,
          unit: 'paket',
          price: 400_000,
        },
        {
          id: 'it2',
          date: '2025-08-20',
          category: 'Meals',
          description: 'Uang makan 2 hari',
          qty: 2,
          unit: 'hari',
          price: 100_000,
        },
      ],
      advance: 0,
      tax: 0,
    },
    signatures: {},
    createdAt: '2025-08-08T03:00:00Z',
    updatedAt: '2025-08-09T06:00:00Z',
  },
  {
    id: 'PD-0003',
    employeeId: 'EMP-003',
    employeeName: 'Dimas Fajar',
    department: 'HR',
    city: 'Medan',
    purpose: 'Training',
    departDate: '2025-08-22',
    returnDate: '2025-08-25',
    status: 'draft',
    estimate: { items: [], advance: 0, tax: 0 },
    signatures: {},
    createdAt: '2025-08-10T10:00:00Z',
    updatedAt: '2025-08-10T10:00:00Z',
  },
];

// ---------- Helpers ----------
const IDR = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

function safeUuid() {
  try {
    if (typeof globalThis !== 'undefined' && (globalThis as any)?.crypto?.randomUUID) {
      return (globalThis as any).crypto.randomUUID();
    }
  } catch {}
  try {
    if (typeof nodeRandomUUID === 'function') return nodeRandomUUID();
  } catch {}
  return `id-${Math.random().toString(36).slice(2)}${Date.now()}`;
}

function nextId() {
  const maxNum =
    DB.map((r) => Number(r.id.replace('PD-', ''))).reduce((m, n) => Math.max(m, n), 0) + 1;
  return `PD-${String(maxNum).padStart(4, '0')}`;
}

function calcTotals(req: TravelRequest) {
  const subtotal = req.estimate.items.reduce((s, it) => s + (it.qty ?? 1) * it.price, 0);
  const advance = req.estimate.advance ?? 0;
  const tax = req.estimate.tax ?? 0;
  const grandTotal = Math.max(subtotal - advance + tax, 0);

  const byCategory = Object.entries(
    req.estimate.items.reduce<Record<string, number>>((acc, it) => {
      acc[it.category] = (acc[it.category] ?? 0) + (it.qty ?? 1) * it.price;
      return acc;
    }, {})
  ).map(([name, total]) => ({ name, total }));

  return { subtotal, advance, tax, grandTotal, byCategory, IDR };
}

// ---------- Service ----------
export const TravelService = {
  list(opts?: { q?: string; status?: TRStatus | 'ALL' }) {
    const q = (opts?.q ?? '').trim().toLowerCase();
    const st = opts?.status ?? 'ALL';
    return DB.filter((r) => {
      const okStatus = st === 'ALL' ? true : r.status === st;
      if (!q) return okStatus;
      const bag = [
        r.id,
        r.employeeName,
        r.department,
        r.city,
        r.purpose,
        r.departDate,
        r.returnDate,
      ]
        .join(' ')
        .toLowerCase();
      return okStatus && bag.includes(q);
    });
  },

  find(id: string) {
    return DB.find((r) => r.id === id);
  },

  /** Ubah status umum */
  setStatus(id: string, status: TRStatus) {
    const i = DB.findIndex((r) => r.id === id);
    if (i === -1) return undefined;
    DB[i] = { ...DB[i], status, updatedAt: new Date().toISOString() };
    return DB[i];
  },

  /** APPROVE oleh role tertentu → otomatis tulis tanda tangan */
  approveBy(id: string, by: { role: SignatureRole; name: string }) {
    const i = DB.findIndex((r) => r.id === id);
    if (i === -1) return undefined;
    const now = new Date().toISOString();
    const signatures = { ...(DB[i].signatures ?? {}) };
    signatures[by.role] = { byName: by.name, byRole: by.role, signedAt: now };
    DB[i] = { ...DB[i], status: 'approved', signatures, updatedAt: now };
    return DB[i];
  },

  /** REJECT oleh role tertentu → hapus tanda tangan role tsb (kalau ada) */
  rejectBy(id: string, by: { role: SignatureRole; name?: string }) {
    const i = DB.findIndex((r) => r.id === id);
    if (i === -1) return undefined;
    const now = new Date().toISOString();
    const signatures = { ...(DB[i].signatures ?? {}) };
    delete signatures[by.role];
    DB[i] = { ...DB[i], status: 'rejected', signatures, updatedAt: now };
    return DB[i];
  },

  // Create mock
  create(
    input: Omit<TravelRequest, 'id' | 'createdAt' | 'updatedAt' | 'status' | 'signatures'> & {
      status?: TRStatus;
      signatures?: TravelRequest['signatures'];
    }
  ) {
    const id = nextId();
    const now = new Date().toISOString();
    const record: TravelRequest = {
      ...input,
      id,
      status: input.status ?? 'submitted',
      signatures: input.signatures ?? {},
      createdAt: now,
      updatedAt: now,
      estimate: {
        ...input.estimate,
        items: (input.estimate?.items ?? []).map((it) => ({ ...it, id: it.id || safeUuid() })),
      },
    };
    DB.unshift(record);
    return record;
  },

  update(id: string, patch: Partial<TravelRequest>) {
    const i = DB.findIndex((r) => r.id === id);
    if (i === -1) return undefined;
    DB[i] = { ...DB[i], ...patch, updatedAt: new Date().toISOString() };
    return DB[i];
  },

  addItem(id: string, item: Omit<TRCostItem, 'id'>) {
    const r = this.find(id);
    if (!r) return;
    const it: TRCostItem = { ...item, id: safeUuid() };
    r.estimate.items.push(it);
    r.updatedAt = new Date().toISOString();
    return it;
  },

  removeItem(id: string, itemId: string) {
    const r = this.find(id);
    if (!r) return false;
    r.estimate.items = r.estimate.items.filter((x) => x.id !== itemId);
    r.updatedAt = new Date().toISOString();
    return true;
  },

  totals(req: TravelRequest) {
    return calcTotals(req);
  },

  fmtIDR(n: number) {
    return IDR.format(n);
  },
};

export default TravelService;
