// lib/mock/leaves.ts
export type LeaveStatus = 'pending' | 'approved' | 'rejected';
export type LeaveType = 'Cuti Tahunan' | 'Sakit' | 'Izin' | 'Cuti Besar';

export type LeaveRow = {
  id: string;
  userId: string;
  name: string;
  avatar: string;
  type: LeaveType;
  start: string; // YYYY-MM-DD
  end: string; // YYYY-MM-DD
  days: number;
  status: LeaveStatus;
  note?: string;
};

export const LEAVE_MOCK: LeaveRow[] = [
  {
    id: 'LV-0001',
    userId: 'U1',
    name: 'Rafi',
    avatar: '/images/avatar-eight.svg',
    type: 'Cuti Tahunan',
    start: '2025-08-12',
    end: '2025-08-14',
    days: 3,
    status: 'pending',
    note: 'Pulang kampung',
  },
  {
    id: 'LV-0002',
    userId: 'U2',
    name: 'Nadia',
    avatar: '/images/avatar-eleven.svg',
    type: 'Sakit',
    start: '2025-08-03',
    end: '2025-08-04',
    days: 2,
    status: 'approved',
    note: 'Surat dokter',
  },
  {
    id: 'LV-0003',
    userId: 'U3',
    name: 'Bima',
    avatar: '/images/avatar-forty.svg',
    type: 'Izin',
    start: '2025-08-07',
    end: '2025-08-07',
    days: 1,
    status: 'approved',
    note: 'Urus dokumen',
  },
  {
    id: 'LV-0004',
    userId: 'U4',
    name: 'Salsa',
    avatar: '/images/avatar-four.svg',
    type: 'Cuti Tahunan',
    start: '2025-07-22',
    end: '2025-07-24',
    days: 3,
    status: 'approved',
  },
  {
    id: 'LV-0005',
    userId: 'U2',
    name: 'Nadia',
    avatar: '/images/avatar-eleven.svg',
    type: 'Cuti Tahunan',
    start: '2025-06-10',
    end: '2025-06-12',
    days: 3,
    status: 'rejected',
  },
];
