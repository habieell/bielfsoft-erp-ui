// lib/mock/attendance.ts

/* =========================
 * TIPE DASAR (untuk HC)
 * ========================= */
export type AttStatus = 'Hadir' | 'Terlambat' | 'Izin/sakit' | 'Tidak Hadir';

export type AttPoint = {
  time?: string; // "08:57:12"
  photo?: string; // URL gambar (public/)
  lat?: number;
  lng?: number;
  address?: string;
  notes?: string;
};

export type AttendanceDetail = {
  id: string; // harus match dengan list (mis: "A-001")
  userId: string;
  name: string;
  avatar?: string;
  date: string; // "YYYY-MM-DD"
  status: AttStatus;
  checkIn: AttPoint;
  checkOut: AttPoint;
};

/* =========================
 * DATA DETAIL (untuk HC)
 * ========================= */
export const ATTENDANCE_DETAIL: AttendanceDetail[] = [
  {
    id: 'A-001',
    userId: 'U1',
    name: 'Rafi',
    avatar: '/images/avatar-eight.svg',
    date: '2025-08-09',
    status: 'Hadir',
    checkIn: {
      time: '08:57:12',
      photo: '/images/checkin_rafi.jpg',
      lat: -6.30211,
      lng: 106.65201,
      address: 'Lokasi Demo',
      notes: 'Masuk normal.',
    },
    checkOut: {
      time: '17:01:44',
      photo: '/images/checkout_rafi.jpg',
      lat: -6.30219,
      lng: 106.65188,
      address: 'Lokasi Demo',
      notes: 'Pulang biasa.',
    },
  },
  {
    id: 'A-002',
    userId: 'U2',
    name: 'Nadia',
    avatar: '/images/avatar-eleven.svg',
    date: '2025-08-09',
    status: 'Terlambat',
    checkIn: {
      time: '09:12:03',
      photo: '/images/checkin_nadia.jpg',
      lat: -6.3017,
      lng: 106.6525,
      address: 'Jl. BSD Timur, Tangerang',
      notes: 'Terlambat karena macet.',
    },
    checkOut: {
      time: '17:05:20',
      photo: '/images/checkout_nadia.jpg',
      lat: -6.3018,
      lng: 106.6523,
      address: 'Jl. BSD Timur, Tangerang',
    },
  },

  // contoh lain (boleh kosongkan lokasi/foto, UI akan fallback):
  {
    id: 'A-003',
    userId: 'U3',
    name: 'Bima',
    avatar: '/images/avatar-forty.svg',
    date: '2025-08-09',
    status: 'Izin/sakit',
    checkIn: { notes: 'Surat dokter' },
    checkOut: {},
  },
  {
    id: 'A-004',
    userId: 'U4',
    name: 'Salsa',
    avatar: '/images/avatar-four.svg',
    date: '2025-08-09',
    status: 'Tidak Hadir',
    checkIn: {},
    checkOut: {},
  },
  {
    id: 'A-005',
    userId: 'U5',
    name: 'Jokopling',
    avatar: '/images/avatar-thirty-six.svg',
    date: '2025-08-09',
    status: 'Hadir',
    checkIn: {
      time: '08:45:00',
      photo: '/images/checkin_jokopling.jpg',
      lat: -6.303,
      lng: 106.651,
      address: 'Lokasi Demo',
      notes: 'Datang lebih awal.',
    },
    checkOut: {
      time: '16:55:00',
      photo: '/images/checkout_jokopling.jpg',
      lat: -6.3031,
      lng: 106.6509,
      address: 'Lokasi Demo',
      notes: 'Pulang lebih awal, ada keperluan.',
    },
  },
];

/* ============================================================
 * PROYEKSI KHUSUS FINANCE (ringkas, tanpa foto/lokasi/jam)
 * ============================================================ */

export type FinStatus = 'present' | 'late' | 'leave' | 'absent';
export type FinLeaveType = 'izin' | 'sakit' | 'cuti' | null;

export type FinAttendanceRow = {
  id: string;
  userId: string;
  name: string;
  date: string; // YYYY-MM-DD
  status: FinStatus;
  leaveType: FinLeaveType; // hanya kalau status=leave
  // note?: string;            // kalau mau disembunyikan, biarkan di-comment
};

// Heuristik kecil untuk bedain izin vs sakit:
function inferLeaveType(detail: AttendanceDetail): FinLeaveType {
  if (detail.status !== 'Izin/sakit') return null;
  const text = `${detail.checkIn?.notes ?? ''} ${detail.checkOut?.notes ?? ''}`.toLowerCase();
  if (text.includes('sakit') || text.includes('dokter')) return 'sakit';
  // tambahkan rule lain kalau perlu ("cuti" dari sistem cuti, dll.)
  return 'izin';
}

// Map status HC ke status Finance:
function mapStatusToFin(s: AttStatus): FinStatus {
  if (s === 'Hadir') return 'present';
  if (s === 'Terlambat') return 'late';
  if (s === 'Izin/sakit') return 'leave';
  return 'absent'; // "Tidak Hadir"
}

/** Versi ringkas yang bisa dipakai langsung oleh halaman Finance. */
export const ATTENDANCES_FINANCE: FinAttendanceRow[] = ATTENDANCE_DETAIL.map((d) => ({
  id: d.id,
  userId: d.userId,
  name: d.name,
  date: d.date,
  status: mapStatusToFin(d.status),
  leaveType: inferLeaveType(d),
  // note: d.checkIn?.notes ?? d.checkOut?.notes, // <- kalau mau tampilkan catatan, buka comment
}));

/* =========================
 * HELPERS TANGGAL
 * ========================= */
function parseISO(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}
function inRange(dateISO: string, start: Date, end: Date) {
  const t = parseISO(dateISO);
  return t >= start && t <= end;
}

/* ============================================================
 * API UNTUK FINANCE: FILTER & HITUNG POTONGAN
 * ============================================================ */

/** Ambil data finance dalam rentang tanggal (inklusif). */
export function getFinanceAttendanceInRange(start: Date, end: Date): FinAttendanceRow[] {
  return ATTENDANCES_FINANCE.filter((r) => inRange(r.date, start, end));
}

/** Rule potongan: telat 1%, alpha 2%, izin/sakit 0%, hadir 0% */
export function penaltyPercentPerRecord(r: FinAttendanceRow): number {
  if (r.status === 'late') return 1;
  if (r.status === 'absent') return 2;
  return 0;
}

/** Ringkas per user dalam rentang, + total potongan % */
export type FinUserSummary = {
  userId: string;
  name: string;
  present: number;
  late: number;
  leave: number;
  absent: number;
  totalDays: number;
  penaltyPercentTotal: number; // late*1 + absent*2
};

export function summarizeFinanceByUser(start: Date, end: Date): FinUserSummary[] {
  const rows = getFinanceAttendanceInRange(start, end);
  const byUser = new Map<string, FinUserSummary>();

  rows.forEach((r) => {
    if (!byUser.has(r.userId)) {
      byUser.set(r.userId, {
        userId: r.userId,
        name: r.name,
        present: 0,
        late: 0,
        leave: 0,
        absent: 0,
        totalDays: 0,
        penaltyPercentTotal: 0,
      });
    }
    const agg = byUser.get(r.userId)!;
    if (r.status === 'present') agg.present++;
    else if (r.status === 'late') agg.late++;
    else if (r.status === 'leave') agg.leave++;
    else agg.absent++;
    agg.totalDays++;
    agg.penaltyPercentTotal += penaltyPercentPerRecord(r);
  });

  return Array.from(byUser.values()).sort((a, b) => a.name.localeCompare(b.name));
}

/** Hitung potongan % untuk user & bulan tertentu (YYYY-MM) */
export function getUserMonthlyPenaltyPercent(userId: string, ym: string): number {
  const rows = ATTENDANCES_FINANCE.filter((r) => r.userId === userId && r.date.startsWith(ym));
  return rows.reduce((sum, r) => sum + penaltyPercentPerRecord(r), 0);
}
