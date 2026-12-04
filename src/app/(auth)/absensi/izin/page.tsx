// ui-hris/src/app/(auth)/absensi/izin/page.tsx
'use client';

import { RoleGuard } from '@/auth/guard';
import IzinPage from '@/features/absensi/pages/izin/IzinPage';
import PermissionGuard from '@/auth/guard/permission-guard';
import NoAccessFallback from '@/auth/NoAccessFallback';

export default function IzinRoutePage() {
  return (
    <RoleGuard allowed={['EMPLOYEE', 'ADMIN', 'HR', 'OWNER']}>
      <PermissionGuard permission="VIEW_PERMIT" fallback={<NoAccessFallback />}>
        <IzinPage />
      </PermissionGuard>
    </RoleGuard>
  );
}
