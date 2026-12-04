export type Role = 'ADMIN' | 'HR' | 'FINANCE' | 'EMPLOYEE';

export const RolePermissions = {
  ADMIN: ['VIEW_ALL', 'CREATE', 'EDIT', 'DELETE'],
  HR: ['VIEW_ALL', 'CREATE', 'EDIT'],
  FINANCE: ['VIEW_ALL', 'EDIT'],
  EMPLOYEE: ['VIEW_OWN'],
};

export function can(role: Role | undefined, action: string) {
  if (!role) return false;
  const perms = RolePermissions[role] || [];
  return perms.includes(action);
}
