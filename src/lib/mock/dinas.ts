// src/lib/mock/dinas.ts
export type Approval = {
  id: string;
  pemohon: string;
  kota: string;
  tanggal: string; // ISO
  status: 'pending' | 'approved' | 'rejected';
};

export const approvals: Approval[] = [
  {
    id: 'PD-0002',
    pemohon: 'Rani Putri',
    kota: 'Bandung',
    tanggal: '2025-08-20',
    status: 'pending',
  },
  { id: 'PD-0004', pemohon: 'Andi', kota: 'Semarang', tanggal: '2025-08-22', status: 'pending' },
  {
    id: 'PD-0005',
    pemohon: 'Nadia Putri',
    kota: 'Jakarta',
    tanggal: '2025-08-23',
    status: 'approved',
  },
];

// ===== Helpers untuk halaman detail =====
export type CostItem = { category: string; amount: number; note?: string };
export type Attachment = { name: string; url: string };
export type TravelApprovalDetail = {
  id: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  applicant: { id: string; name: string; nip?: string; department?: string; position?: string };
  trip: {
    destination: string;
    purpose: string;
    startDate: string;
    endDate: string;
    transport?: string;
    notes?: string;
  };
  costs: CostItem[];
  attachments: Attachment[];
  submittedAt: string; // ISO
  approverNote?: string;
};

export function toApiStatus(s: Approval['status']): TravelApprovalDetail['status'] {
  if (s === 'approved') return 'APPROVED';
  if (s === 'rejected') return 'REJECTED';
  return 'PENDING';
}

export function buildDetailFromApproval(a: Approval): TravelApprovalDetail {
  return {
    id: a.id,
    status: toApiStatus(a.status),
    applicant: { id: 'EMP-' + a.id, name: a.pemohon, department: '—', position: '—' },
    trip: {
      destination: a.kota,
      purpose: 'Perjalanan dinas',
      startDate: a.tanggal,
      endDate: a.tanggal,
      transport: '—',
      notes: '',
    },
    costs: [
      { category: 'Transport', amount: 450_000, note: 'PP' },
      { category: 'Akomodasi', amount: 900_000 },
    ],
    attachments: [],
    submittedAt: a.tanggal + 'T09:00:00Z',
    approverNote: '',
  };
}
