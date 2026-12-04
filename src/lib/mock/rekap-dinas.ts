// lib/mock/rekap-dinas.ts
export type RekapStatus = 'disetujui' | 'terkirim' | 'draft';

export type RekapRow = {
  id: string;
  pemohon: string;
  kota: string;
  tujuan: string;
  tgl: string; // yyyy-mm-dd
  status: RekapStatus;
  biaya: number;
};

export const rekapRows: RekapRow[] = [
  {
    id: 'PD-0001',
    pemohon: 'Budi',
    kota: 'Surabaya',
    tujuan: 'Audit',
    tgl: '2025-01-14',
    status: 'disetujui',
    biaya: 2_000_000,
  },
  {
    id: 'PD-0002',
    pemohon: 'Rani',
    kota: 'Bandung',
    tujuan: 'Meeting',
    tgl: '2025-02-20',
    status: 'terkirim',
    biaya: 1_250_000,
  },
  {
    id: 'PD-0003',
    pemohon: 'Dimas',
    kota: 'Medan',
    tujuan: 'Training',
    tgl: '2025-02-22',
    status: 'draft',
    biaya: 980_000,
  },
  {
    id: 'PD-0004',
    pemohon: 'Sinta',
    kota: 'Surabaya',
    tujuan: 'Audit',
    tgl: '2025-03-05',
    status: 'disetujui',
    biaya: 1_750_000,
  },
  {
    id: 'PD-0005',
    pemohon: 'Budi',
    kota: 'Bandung',
    tujuan: 'Meeting',
    tgl: '2025-03-18',
    status: 'terkirim',
    biaya: 1_150_000,
  },
  {
    id: 'PD-0006',
    pemohon: 'Nadia',
    kota: 'Jakarta',
    tujuan: 'Review',
    tgl: '2025-04-02',
    status: 'disetujui',
    biaya: 1_950_000,
  },
  {
    id: 'PD-0007',
    pemohon: 'Budi',
    kota: 'Surabaya',
    tujuan: 'Audit',
    tgl: '2025-04-16',
    status: 'disetujui',
    biaya: 1_600_000,
  },
  {
    id: 'PD-0008',
    pemohon: 'Rani',
    kota: 'Bandung',
    tujuan: 'Meeting',
    tgl: '2025-05-03',
    status: 'terkirim',
    biaya: 1_300_000,
  },
  {
    id: 'PD-0009',
    pemohon: 'Dimas',
    kota: 'Medan',
    tujuan: 'Training',
    tgl: '2025-06-11',
    status: 'draft',
    biaya: 900_000,
  },
  {
    id: 'PD-0010',
    pemohon: 'Nadia',
    kota: 'Jakarta',
    tujuan: 'Review',
    tgl: '2025-06-23',
    status: 'disetujui',
    biaya: 2_070_000,
  },
  {
    id: 'PD-0011',
    pemohon: 'Rani',
    kota: 'Bandung',
    tujuan: 'Meeting',
    tgl: '2025-07-09',
    status: 'disetujui',
    biaya: 1_480_000,
  },
  {
    id: 'PD-0012',
    pemohon: 'Budi',
    kota: 'Surabaya',
    tujuan: 'Audit',
    tgl: '2025-07-28',
    status: 'terkirim',
    biaya: 1_200_000,
  },
];

export type RekapDetail = {
  id: string;
  pemohon: string;
  kota: string;
  tujuan: string;
  tanggal: string; // ISO
  status: RekapStatus;
  biaya: number;
  rincianBiaya: { label: string; amount: number }[];
  catatan?: string;
};

export function buildRekapDetail(row: RekapRow): RekapDetail {
  // contoh pecah biaya (dummy)
  const transport = Math.round(row.biaya * 0.35);
  const akomodasi = Math.round(row.biaya * 0.45);
  const lain = Math.max(0, row.biaya - transport - akomodasi);

  return {
    id: row.id,
    pemohon: row.pemohon,
    kota: row.kota,
    tujuan: row.tujuan,
    tanggal: row.tgl,
    status: row.status,
    biaya: row.biaya,
    rincianBiaya: [
      { label: 'Transport', amount: transport },
      { label: 'Akomodasi', amount: akomodasi },
      { label: 'Lain-lain', amount: lain },
    ],
    catatan: 'Data berasal dari mock rekap.',
  };
}
