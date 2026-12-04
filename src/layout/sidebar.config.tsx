'use client';

import {
  Gauge,
  Users,
  CalendarCheck2,
  Briefcase,
  Building2,
  Database,
  Logs,
  Presentation,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { paths } from '@/routes/paths';
import type { Permission } from '@/auth/permission/permission.config';

/* =========================
   ROLE & UTIL
========================= */
export type Role = 'ADMIN' | 'OWNER' | 'HR' | 'FINANCE' | 'EMPLOYEE';

export function normalizeRole(v?: unknown): Role | undefined {
  const s = String(v ?? '')
    .trim()
    .toLowerCase();
  if (!s) return undefined;
  if (s.includes('employee')) return 'EMPLOYEE';
  if (s.includes('finance')) return 'FINANCE';
  if (s === 'hr' || s.includes('human')) return 'HR';
  if (s.includes('owner')) return 'OWNER';
  if (s.includes('admin')) return 'ADMIN';
  return undefined;
}

export function canSee(allow?: Role[], userRoleRaw?: unknown) {
  if (!allow || allow.length === 0) return true;
  const role = normalizeRole(userRoleRaw);
  if (!role) return false;
  return allow.includes(role);
}

export type MenuHeader = { type: 'header'; label: string; roles?: Role[] };
export type MenuItem = {
  type: 'item';
  label: string;
  href: string;
  icon?: ReactNode;
  roles?: Role[];
  permission?: Permission;
  key?: string;
};
export type MenuGroup = {
  type: 'group';
  label: string;
  icon?: ReactNode;
  roles?: Role[];
  permission?: Permission;
  children: MenuItem[];
};
export type MenuNode = MenuHeader | MenuGroup | MenuItem;

/* =========================
   MENU CONFIG
========================= */
export const menuConfig: MenuNode[] = [
  {
    type: 'item',
    label: 'Dashboard',
    href: paths.universal.home,
    permission: 'VIEW_DASHBOARD',
    icon: <Gauge className="size-4.5" />,
  },

  { type: 'header', label: 'Menu' },

  {
    type: 'group',
    label: 'User',
    icon: <Users className="size-4.5" />,
    permission: 'VIEW_PUSAT_DATA',
    roles: ['HR', 'ADMIN', 'EMPLOYEE', 'OWNER'],
    children: [
      {
        type: 'item',
        label: 'Pusat Data',
        href: paths.karyawan.pusatData.root,
        permission: 'VIEW_PUSAT_DATA',
      },
      {
        type: 'item',
        label: 'Kontrak',
        href: paths.karyawan.kontrak.root,
        permission: 'VIEW_CONTRACT',
      },
    ],
  },

  {
    type: 'group',
    label: 'Absensi',
    icon: <CalendarCheck2 className="size-4.5" />,
    permission: 'VIEW_ATTENDANCE',
    roles: ['EMPLOYEE', 'HR', 'ADMIN', 'OWNER'],
    children: [
      {
        type: 'item',
        label: 'Absensi',
        href: paths.absensi.root,
        permission: 'VIEW_ATTENDANCE',
        roles: ['EMPLOYEE', 'HR', 'ADMIN'],
      },
      {
        type: 'item',
        label: 'Koreksi Absen',
        href: paths.absensi.attendanceCorrection,
        permission: 'VIEW_ATTENDANCE_CORRECTION',
        roles: ['EMPLOYEE', 'HR', 'ADMIN'],
      },
      {
        type: 'item',
        label: 'Izin',
        href: paths.absensi.izin.root,
        permission: 'VIEW_PERMIT',
        roles: ['EMPLOYEE', 'HR', 'ADMIN'],
      },
      {
        type: 'item',
        label: 'Cuti',
        href: paths.absensi.cuti.root,
        permission: 'VIEW_LEAVE',
        roles: ['EMPLOYEE', 'HR', 'ADMIN'],
      },
      {
        type: 'item',
        label: 'Persetujuan Izin',
        href: paths.absensi.izin.approval,
        permission: 'VIEW_PERMIT',
        roles: ['OWNER'],
      },
      {
        type: 'item',
        label: 'Persetujuan Cuti',
        href: paths.absensi.cuti.approval,
        permission: 'VIEW_LEAVE',
        roles: ['OWNER'],
      },
      {
        type: 'item',
        label: 'Riwayat Kehadiran',
        href: paths.absensi.riwayat,
        roles: ['HR', 'ADMIN'],
        permission: 'VIEW_ACTIVITY_EMPLOYEE',
      },
      {
        type: 'item',
        label: 'Kompensasi',
        href: paths.absensi.compensation.root,
        roles: ['HR', 'ADMIN', 'OWNER'],
        permission: 'VIEW_COMPENSATION',
      },
      {
        type: 'item',
        label: 'Cuti Tahunan',
        href: paths.absensi.annualLeave,
        roles: ['HR', 'ADMIN', 'OWNER'],
        permission: 'VIEW_ANNUAL_LEAVE',
      },
    ],
  },

  {
    type: 'group',
    label: 'Dinas',

    icon: <Briefcase className="size-4.5" />,
    roles: ['EMPLOYEE', 'HR', 'ADMIN', 'FINANCE', 'OWNER'],
    permission: 'VIEW_BUSINESS_TRIP',
    children: [
      {
        type: 'item',
        label: 'Pengajuan Dinas',
        href: paths.dinas.pengajuanDinas,
        roles: ['EMPLOYEE', 'HR', 'FINANCE', 'OWNER'],
        permission: 'VIEW_BUSINESS_TRIP',
      },
      { type: 'item', label: 'History', href: paths.dinas.historyDinas, roles: ['ADMIN'] },
      {
        type: 'item',
        label: 'Pembayaran Dinas',
        href: paths.dinas.pembayaranDinas,
        roles: ['FINANCE', 'ADMIN'],
        permission: 'VIEW_BUSINESS_TRIP_PAY',
      },

      {
        type: 'item',
        label: 'Realisasi',
        href: paths.dinas.realisasi,
        roles: ['FINANCE', 'ADMIN'],
        permission: 'VIEW_BUSINESS_TRIP_REALIZATION',
      },
      {
        type: 'item',
        label: 'Pembayaran Realisasi',
        href: paths.dinas.pembayaranRealisasi,
        roles: ['FINANCE', 'ADMIN'],
        permission: 'VIEW_BUSINESS_TRIP_REALIZATION_PAY',
      },
      {
        type: 'item',
        label: 'Reimbursement',
        href: paths.dinas.reimbursement,
        roles: ['FINANCE', 'ADMIN', 'EMPLOYEE'],
        permission: 'VIEW_BUSINESS_TRIP_REIMBURSEMENT',
      },
      {
        type: 'item',
        label: 'Pembayaran Reimbursement',
        href: paths.dinas.pembayaranReimbursement,
        roles: ['FINANCE', 'ADMIN'],
        permission: 'VIEW_BUSINESS_TRIP_REIMBURSEMENT_PAY',
      },
      { type: 'item', label: 'Rekap Dinas', href: paths.dinas.rekapDinas, roles: ['FINANCE'] },
    ],
  },

  {
    type: 'group',
    label: 'Perusahaan',
    icon: <Building2 className="size-4.5" />,
    permission: 'VIEW_COMPANY',
    roles: ['HR', 'ADMIN', 'OWNER'],
    children: [
      {
        type: 'item',
        label: 'Ringkasan',
        href: paths.perusahaan.ringkasanPerusahaan,
        permission: 'VIEW_COMPANY',
      },
      {
        type: 'item',
        label: 'Jadwal Kerja',
        href: paths.perusahaan.jadwalKerja,
        permission: 'VIEW_WORK_SCHEDULE',
      },
      {
        type: 'item',
        label: 'Level-Posisi',
        href: paths.perusahaan.positionLevel,
        permission: 'VIEW_POSITION_LEVEL',
      },
      // { type: 'item', label: 'Holiday', href: paths.perusahaan.holiday },
    ],
  },

  {
    type: 'group',
    label: 'Asset',
    icon: <CalendarCheck2 className="size-4.5" />,
    permission: 'VIEW_ASSET',
    roles: ['HR', 'ADMIN', 'OWNER'],
    children: [
      { type: 'item', label: 'Aset', href: paths.assets.base, permission: 'VIEW_ASSET' },
      {
        type: 'item',
        label: 'Kategori Aset',
        href: paths.assets.categories,
        permission: 'VIEW_ASSET_CATEGORIES',
      },
      {
        type: 'item',
        label: 'Penugasan Aset',
        href: paths.assets.assignment,
        permission: 'VIEW_ASSET_ASSIGNMENT',
      },
      { type: 'item', label: 'File Aset', href: paths.assets.file, permission: 'VIEW_ASSET_FILE' },
      { type: 'item', label: 'Kendaraan', href: paths.assets.vehicle, permission: 'VIEW_VEHICLE' },
    ],
  },

  {
    type: 'group',
    label: 'Ruang Meeting',
    icon: <Presentation className="size-4.5" />,
    permission: 'VIEW_MEETING_ROOM',
    roles: ['EMPLOYEE', 'HR', 'FINANCE', 'OWNER', 'ADMIN'],
    children: [
      {
        type: 'item',
        label: 'Ruangan',
        href: paths.meetingRoom.room,
        permission: 'VIEW_MEETING_ROOM',
      },
      {
        type: 'item',
        label: 'Booking',
        href: paths.meetingRoom.root,
        permission: 'VIEW_MEETING_ROOM_BOOK',
      },
    ],
  },

  {
    type: 'item',
    label: 'Ruang Meeting',
    href: paths.meetingRoom.root,
    roles: ['EMPLOYEE'],
    icon: <Presentation className="size-4.5" />,
    permission: 'VIEW_MEETING_ROOM_BOOK',
  },

  {
    type: 'item',
    label: 'Kalender',
    href: paths.calendar.calendar,
    roles: ['HR', 'ADMIN', 'OWNER'],
    icon: <Database className="size-4.5" />,
    permission: 'VIEW_CALENDAR',
  },
  {
    type: 'item',
    label: 'Log Aktivitas',
    href: paths.activityLog,
    roles: ['HR', 'ADMIN'],
    icon: <Logs className="size-4.5" />,
    permission: 'VIEW_ACTIVITY_LOG',
  },
];

/* ================== FILTER BY USER ================== */

export function filterMenu(
  nodes: MenuNode[],
  user: any,
  can: (p: Permission) => boolean
): MenuNode[] {
  const role = normalizeRole(user?.role);

  const allowRole = (roles?: Role[]) => {
    if (!roles || roles.length === 0) return true;
    if (!role) return false;
    return roles.includes(role);
  };

  const allowByPosition = (permission?: Permission) => {
    if (!permission) return true;
    return can(permission);
  };

  const allowPermission = (permission?: Permission) => {
    if (!permission) return true;
    return can(permission) || can('VIEW_ALL');
  };

  return nodes
    .map((n) => {
      if (n.type === 'header') {
        return allowRole(n.roles) ? n : null;
      }

      if (n.type === 'item') {
        if (!allowRole(n.roles)) return null;
        if (!n.permission || !can(n.permission)) return null;

        return n;
      }

      /* ================= GROUP ================= */
      const g = n as MenuGroup;

      const children = g.children.filter(
        (c) =>
          allowRole(c.roles ?? g.roles) &&
          allowPermission(c.permission) &&
          allowByPosition(c.permission)
      );

      if (!allowRole(g.roles)) return null;
      if (!allowPermission(g.permission) && children.length === 0) return null;
      if (!allowByPosition(g.permission) && children.length === 0) return null;

      return { ...g, children };
    })
    .filter(Boolean) as MenuNode[];
}

/* ================== HELPER: SIAPA YANG BOLEH APPROVE ================== */

export function canSeeIzinApproval(user?: any): boolean {
  const role = normalizeRole(user?.role);

  // ADMIN & HR selalu boleh
  if (role === 'ADMIN' || role === 'HR') return true;
  if (!role) return false;

  // kalau BE punya flag-flag khusus, hormati dulu
  if (
    user?.is_manager === true ||
    user?.has_leave_approval === true ||
    user?.can_approve_leave === true ||
    (Array.isArray(user?.permissions) &&
      user.permissions.some((p: string) => String(p).toLowerCase().includes('leave_approval')))
  ) {
    return true;
  }

  const raw = [
    user?.position_level_name,
    user?.positionLevelName,
    user?.position_level?.name,
    user?.positionLevel?.name,
    user?.position_name,
    user?.positionName,
    user?.position?.name,
    user?.job_title,
    user?.jobTitle,
    user?.title,
    user?.role_name,
    user?.roleName,
    user?.role?.name,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  if (!raw) {
    // nggak ada info jabatan -> biarin BE yang ngefilter datanya
    return role === 'EMPLOYEE' ? true : false;
  }

  const managerWords = [
    'manager',
    'mngr',
    'mgr',
    'supervisor',
    'spv',
    'head',
    'lead',
    'kepala',
    'coordinator',
    'koordinator',
    'director',
    'direktur',
  ];

  const isManagerLike = managerWords.some((w) => raw.includes(w));

  if (role === 'EMPLOYEE') {
    return isManagerLike;
  }

  return false;
}
