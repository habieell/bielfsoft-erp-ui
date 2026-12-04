export const ROLES = {
  KARYAWAN: 20,
  FINANCE: 22,
  HR: 23,
  ADMIN: 29,
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];
