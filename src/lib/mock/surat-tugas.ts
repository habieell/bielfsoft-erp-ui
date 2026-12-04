import type { Approval } from '@/lib/mock/dinas';

/* ========= Types ========= */

export type STStatus = 'ISSUED' | 'CANCELLED';

export type STApprover = {
  id: string;
  name: string;
  role?: string; // Head of Dept / Finance Lead / Human Capital / etc
  at: string; // ISO datetime
  note?: string;
  signatureUrl?: string;
};

export type STCheckpoint = {
  from: string; // Berangkat dari
  departDate: string; // ISO datetime
  to: string; // Tiba di
  arriveDate: string; // ISO datetime
  picName?: string; // Tanda tangan PIC & cap instansi (nama)
  picStampUrl?: string; // optional gambar cap
};

export type SuratTugas = {
  id: string; // e.g. ST-2025-0001
  pdId: string; // e.g. PD-0005
  status: STStatus;
  issuedAt: string; // ISO datetime
  issuer: { id: string; name: string; title?: string; signatureUrl?: string };

  // “Saya yang bertanda tangan di bawah ini”
  assigner: {
    name: string;
    division: string;
    title: string;
    businessUnit?: string;
  };

  // “Menugaskan kepada”
  assignees: Array<{
    name: string;
    nip?: string;
    department?: string;
    position?: string;
  }>;

  trip: {
    destination: string;
    purpose: string;
    startDate: string; // ISO date
    endDate: string; // ISO date
    transport?: string;
    dayTime?: string; // “Pukul”
    place?: string; // “Tempat”
  };

  // Form kolom tambahan (opsional di UI, tapi lengkap di mock)
  funding?: { requested: boolean; notes?: string }; // Pengajuan Dana
  vehicleRequest?: { requested: boolean; type?: string; plate?: string }; // Pengajuan Kendaraan
  operationalNote?: string; // Operasional

  approvedBy: STApprover[]; // Disetujui / Diketahui oleh
  checkpoints: STCheckpoint[]; // Lembar PIC (maks 3 baris sesuai formulir)
  report?: { summary?: string; items?: string[] }; // Laporan Perjalanan

  pdfUrl?: string;
  addressLine?: string; // alamat kantor untuk footer
};

/* ========= Data ========= */

const baseAddress = 'Dokumen internal · Perusahaan Demo';

export const suratTugas: SuratTugas[] = [
  {
    id: 'ST-2025-0001',
    pdId: 'PD-0005',
    status: 'ISSUED',
    issuedAt: '2025-08-23T09:05:00+07:00',
    issuer: { id: 'U-001', name: 'hr (HC)', title: 'Human Capital' },

    assigner: {
      name: 'Teguh Prasetyo',
      division: 'Sales',
      title: 'Head of Dept',
      businessUnit: 'Perusahaan Demo',
    },

    assignees: [
      {
        name: 'Nadia Putri',
        nip: '19890123',
        department: 'Sales',
        position: 'Account Executive',
      },
    ],

    trip: {
      destination: 'Jakarta',
      purpose: 'Kunjungan Klien',
      startDate: '2025-08-23',
      endDate: '2025-08-25',
      transport: 'Pesawat',
      dayTime: '08.00 WIB',
      place: 'Kantor Klien Sudirman',
    },

    funding: { requested: true, notes: 'Uang makan & transport lokal' },
    vehicleRequest: { requested: false },
    operationalNote: 'Koordinasi dengan PIC klien sebelum kedatangan. Siapkan company profile.',

    approvedBy: [
      {
        id: 'U-010',
        name: 'Budi Santoso',
        role: 'Head of Dept',
        at: '2025-08-22T08:30:00+07:00',
        note: 'Setuju, segera proses.',
      },
      {
        id: 'U-020',
        name: 'Sari Dewi',
        role: 'Finance Lead',
        at: '2025-08-22T10:00:00+07:00',
      },
      {
        id: 'U-030',
        name: 'Nabila Putri',
        role: 'Human Capital',
        at: '2025-08-22T14:10:00+07:00',
      },
    ],

    checkpoints: [
      {
        from: 'BSD City',
        departDate: '2025-08-23T07:00:00+07:00',
        to: 'Bandara Soetta',
        arriveDate: '2025-08-23T07:45:00+07:00',
        picName: 'Security BSD',
      },
      {
        from: 'Bandara Soetta',
        departDate: '2025-08-23T09:00:00+07:00',
        to: 'Jakarta (Sudirman)',
        arriveDate: '2025-08-23T10:15:00+07:00',
        picName: 'Reception PT Klien',
      },
      {
        from: 'Jakarta (Sudirman)',
        departDate: '2025-08-25T16:00:00+07:00',
        to: 'BSD City',
        arriveDate: '2025-08-25T17:30:00+07:00',
        picName: 'Security BSD',
      },
    ],

    report: {
      summary: 'Pertemuan membahas onboarding project Q3; disepakati PoC 2 minggu.',
      items: [
        'Presentasi solusi & roadmap implementasi',
        'Diskusi komersial awal',
        'Tindak lanjut: kirim proposal & timeline PoC',
      ],
    },

    pdfUrl: '#',
    addressLine: baseAddress,
  },

  {
    id: 'ST-2025-0002',
    pdId: 'PD-0002',
    status: 'ISSUED',
    issuedAt: '2025-07-12T15:20:00+07:00',
    issuer: { id: 'U-001', name: 'hr (HC)', title: 'Human Capital' },

    assigner: {
      name: 'Rama Wirawan',
      division: 'Operations',
      title: 'Manager',
      businessUnit: 'JKerp',
    },

    assignees: [
      {
        name: 'Rani Putri',
        nip: '19920717',
        department: 'Operations',
        position: 'Coordinator',
      },
      {
        name: 'Andi Saputra',
        nip: '19901105',
        department: 'Operations',
        position: 'Staff',
      },
    ],

    trip: {
      destination: 'Surabaya',
      purpose: 'Audit Cabang',
      startDate: '2025-07-14',
      endDate: '2025-07-16',
      transport: 'Kereta',
      dayTime: '06.30 WIB',
      place: 'Kantor Cabang Surabaya',
    },

    funding: { requested: true, notes: 'Akomodasi & transport' },
    vehicleRequest: { requested: true, type: 'Mobil sewa', plate: '—' },
    operationalNote: 'Hubungi admin cabang untuk akses gudang.',

    approvedBy: [
      { id: 'U-050', name: 'Dimas Hadi', role: 'Ops Lead', at: '2025-07-12T16:00:00+07:00' },
      { id: 'U-020', name: 'Sari Dewi', role: 'Finance Lead', at: '2025-07-12T17:10:00+07:00' },
    ],

    checkpoints: [
      {
        from: 'Jakarta',
        departDate: '2025-07-14T06:30:00+07:00',
        to: 'Surabaya',
        arriveDate: '2025-07-14T14:10:00+07:00',
        picName: 'Admin Cabang',
      },
      {
        from: 'Surabaya',
        departDate: '2025-07-16T17:00:00+07:00',
        to: 'Jakarta',
        arriveDate: '2025-07-17T01:00:00+07:00',
        picName: 'Admin Stasiun',
      },
    ],

    report: {
      summary: 'Audit stok & kas selesai; temuan minor pada pencatatan retur.',
    },

    pdfUrl: '#',
    addressLine: baseAddress,
  },

  {
    id: 'ST-2025-0003',
    pdId: 'PD-0004',
    status: 'CANCELLED',
    issuedAt: '2025-06-01T08:00:00+07:00',
    issuer: { id: 'U-001', name: 'hr (HC)' },

    assigner: {
      name: 'Sinta Dewi',
      division: 'Marketing',
      title: 'Lead',
      businessUnit: 'ICG',
    },

    assignees: [
      {
        name: 'Andi',
        department: 'Marketing',
        position: 'Staff',
      },
    ],

    trip: {
      destination: 'Bandung',
      purpose: 'Event Partnership',
      startDate: '2025-06-05',
      endDate: '2025-06-06',
      transport: 'Travel',
      dayTime: '—',
      place: 'Venue Pusat',
    },

    approvedBy: [
      {
        id: 'U-060',
        name: 'Novi Anisa',
        role: 'Marketing Lead',
        at: '2025-06-01T09:10:00+07:00',
        note: 'Dibatalkan: vendor reschedule.',
      },
    ],

    checkpoints: [],
    report: {},

    pdfUrl: '#',
    addressLine: baseAddress,
  },
];

/* ========= Helpers ========= */

export function findST(id: string) {
  return suratTugas.find((s) => s.id === id);
}

// Fallback builder bila hanya punya data Approval (mock dinas)
export function buildSTFromApproval(appr: Approval, serial: number): SuratTugas {
  const pad = String(serial).padStart(4, '0');
  const today = new Date().toISOString();

  return {
    id: `ST-2025-${pad}`,
    pdId: appr.id,
    status: 'ISSUED',
    issuedAt: today,
    issuer: { id: 'U-001', name: 'hr (HC)', title: 'Human Capital' },

    assigner: {
      name: 'System (Auto)',
      division: '—',
      title: '—',
      businessUnit: 'Perusahaan Demo',
    },

    assignees: [{ name: appr.pemohon, department: '—', position: '—' }],

    trip: {
      destination: appr.kota,
      purpose: 'Perjalanan dinas',
      startDate: appr.tanggal,
      endDate: appr.tanggal,
      transport: '—',
      dayTime: '—',
      place: '—',
    },

    funding: { requested: false },
    vehicleRequest: { requested: false },
    operationalNote: '',

    approvedBy: [
      { id: 'U-010', name: 'Budi Santoso', role: 'Head of Dept', at: today },
      { id: 'U-020', name: 'Sari Dewi', role: 'Finance Lead', at: today },
      { id: 'U-030', name: 'Nabila Putri', role: 'Human Capital', at: today },
    ],

    checkpoints: [
      {
        from: '—',
        departDate: appr.tanggal + 'T08:00:00+07:00',
        to: appr.kota,
        arriveDate: appr.tanggal + 'T12:00:00+07:00',
      },
    ],

    report: { summary: '' },
    pdfUrl: '#',
    addressLine: baseAddress,
  };
}

/* Backward-compat alias (kalau masih ada import lama) */
export const suratTugasRows = suratTugas;
