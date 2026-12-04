'use client';

import { RoleGuard } from '@/auth/guard';
import PermissionGuard from '@/auth/guard/permission-guard';
import NoAccessFallback from '@/auth/NoAccessFallback';

import CompensationPage from '@/features/absensi/pages/compensation/CompensationPage';

export default function CompensationRoutePage() {
  return (
    <RoleGuard allowed={['ADMIN', 'HR', 'OWNER']}>
      <PermissionGuard permission="VIEW_COMPENSATION" fallback={<NoAccessFallback />}>
        <CompensationPage />
      </PermissionGuard>
    </RoleGuard>
  );
}
