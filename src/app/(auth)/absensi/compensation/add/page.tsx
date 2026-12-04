'use client';

import { RoleGuard } from '@/auth/guard';
import PermissionGuard from '@/auth/guard/permission-guard';
import NoAccessFallback from '@/auth/NoAccessFallback';

import AddCompensationPage from '@/features/absensi/pages/compensation/add/addCompensationPage';

export default function AddCompensationRoutePage() {
  return (
    <RoleGuard allowed={['ADMIN', 'HR']}>
      <PermissionGuard permission="CREATE_COMPENSATION" fallback={<NoAccessFallback />}>
        <AddCompensationPage />
      </PermissionGuard>
    </RoleGuard>
  );
}
