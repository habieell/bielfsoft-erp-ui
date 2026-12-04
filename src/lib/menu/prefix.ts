// lib/menu/prefix.ts
import { ROLES, type Role } from '@/lib/mock/roles';

export function prefixByRole(role: Role): string {
  switch (role) {
    case ROLES.HR:
      return '/hc';
    case ROLES.KARYAWAN:
      return '/karyawan';
    case ROLES.FINANCE:
      return '/finance';
    case ROLES.ADMIN:
      return ''; // bebas, atau "/admin"
    default:
      return '';
  }
}

/** gabung prefix + segmen (tanpa dobel slash) */
export function buildHref(role: Role, path: string): string {
  const base = prefixByRole(role);
  const p = path.startsWith('/') ? path : `/${path}`;
  // kalau path sudah absolute dengan prefix sendiri (misal "/hc/..."), biarkan
  if (p.startsWith('/hc/') || p.startsWith('/karyawan/') || p.startsWith('/finance/')) return p;
  return `${base}${p}`.replace(/\/{2,}/g, '/');
}
