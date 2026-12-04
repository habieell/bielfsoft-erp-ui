import type { LucideIcon } from 'lucide-react';
import {
  LayoutDashboard,
  Inbox,
  Files,
  Users,
  Wallet,
  Package,
  ShoppingCart,
  TrendingUp,
  Building2,
  CalendarDays,
  Settings,
  Fingerprint,
  ReceiptText,
  Sliders,
  Briefcase,
  Globe,
  FileSpreadsheet,
} from 'lucide-react';
import type { PositionLevel } from '@/auth/permission/permission.config';
import type { SystemRole } from '@/auth/permission/permission.provider';

export type WorkspaceNavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  group: 'Ruang kerja' | 'Modul bisnis' | 'Manajemen';
  roles?: SystemRole[];
  levels?: PositionLevel[];
};

export const workspaceNavigation: WorkspaceNavItem[] = [
  { label: 'Ringkasan', href: '/', icon: LayoutDashboard, group: 'Ruang kerja' },
  { label: 'Kehadiran & Absensi', href: '/absensi', icon: Fingerprint, group: 'Ruang kerja' },
  {
    label: 'Slip Gaji & Pajak',
    href: '/workspace/payroll',
    icon: ReceiptText,
    group: 'Ruang kerja',
  },
  {
    label: 'Persetujuan',
    href: '/workspace/approvals',
    icon: Inbox,
    group: 'Ruang kerja',
    roles: ['OWNER', 'ADMIN', 'HR', 'FINANCE'],
    levels: ['OWNER', 'DIRECTOR', 'MANAGER', 'SUPERVISOR'],
  },
  { label: 'Pengajuan saya', href: '/workspace/requests', icon: Files, group: 'Ruang kerja' },
  {
    label: 'Sumber daya manusia',
    href: '/workspace/modules/hr',
    icon: Users,
    group: 'Modul bisnis',
  },
  {
    label: 'Rekrutmen & ATS',
    href: '/rekrutmen',
    icon: Briefcase,
    group: 'Modul bisnis',
    roles: ['OWNER', 'ADMIN', 'HR'],
  },
  {
    label: 'Portal Karier',
    href: '/careers',
    icon: Globe,
    group: 'Modul bisnis',
  },
  {
    label: 'Keuangan & Dinas',
    href: '/workspace/modules/finance',
    icon: Wallet,
    group: 'Modul bisnis',
  },
  {
    label: 'Payroll & Mekari Jurnal',
    href: '/payroll-jurnal',
    icon: FileSpreadsheet,
    group: 'Modul bisnis',
    roles: ['OWNER', 'ADMIN', 'HR', 'FINANCE'],
  },
  {
    label: 'Persediaan & aset',
    href: '/workspace/modules/inventory',
    icon: Package,
    group: 'Modul bisnis',
  },
  {
    label: 'Pembelian',
    href: '/workspace/modules/purchasing',
    icon: ShoppingCart,
    group: 'Modul bisnis',
    roles: ['OWNER', 'ADMIN', 'FINANCE'],
    levels: ['OWNER', 'DIRECTOR', 'MANAGER', 'SUPERVISOR'],
  },
  {
    label: 'Penjualan & pelanggan',
    href: '/workspace/modules/sales',
    icon: TrendingUp,
    group: 'Modul bisnis',
    roles: ['OWNER', 'ADMIN', 'FINANCE'],
    levels: ['OWNER', 'DIRECTOR', 'MANAGER', 'SUPERVISOR'],
  },
  {
    label: 'Kebijakan & PnP Config',
    href: '/workspace/policies',
    icon: Sliders,
    group: 'Manajemen',
  },
  {
    label: 'Organisasi',
    href: '/workspace/modules/organization',
    icon: Building2,
    group: 'Manajemen',
    roles: ['OWNER', 'ADMIN', 'HR'],
    levels: ['OWNER', 'DIRECTOR', 'MANAGER'],
  },
  {
    label: 'Kalender & ruang',
    href: '/workspace/modules/calendar',
    icon: CalendarDays,
    group: 'Manajemen',
  },
  { label: 'Pengaturan akun', href: '/setting', icon: Settings, group: 'Manajemen' },
];

export function canSeeNavItem(
  item: WorkspaceNavItem,
  role: SystemRole,
  level: PositionLevel
): boolean {
  if (role === 'ADMIN' || role === 'OWNER' || level === 'OWNER') return true;
  if (!item.roles && !item.levels) return true;
  const roleMatch = item.roles ? item.roles.includes(role) : false;
  const levelMatch = item.levels ? item.levels.includes(level) : false;
  return roleMatch || levelMatch;
}
