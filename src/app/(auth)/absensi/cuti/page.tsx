// ui-hris/src/app/(auth)/absensi/cuti/page.tsx
'use client';

import { RoleGuard } from '@/auth/guard';
import CutiPage from '@/features/absensi/pages/cuti/CutiPage';
import PermissionGuard from '@/auth/guard/permission-guard';
import NoAccessFallback from '@/auth/NoAccessFallback';

export default function CutiRoutePage() {
  return (
    <RoleGuard allowed={['ADMIN', 'HR', 'EMPLOYEE', 'OWNER']}>
      <PermissionGuard permission="VIEW_LEAVE" fallback={<NoAccessFallback />}>
        <CutiPage />
      </PermissionGuard>
    </RoleGuard>
  );
}
