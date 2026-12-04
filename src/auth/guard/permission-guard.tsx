'use client';

import type { Permission } from '../permission/permission.config';
import { usePermissionContext } from '../permission/permission.provider';

type Props = {
  permission: Permission;
  children: React.ReactNode;
  fallback?: React.ReactNode;
};

export default function PermissionGuard({ permission, children, fallback = null }: Props) {
  const { can } = usePermissionContext();

  if (!can(permission)) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}
