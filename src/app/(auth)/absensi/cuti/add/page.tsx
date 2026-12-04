// ui-hris/src/app/(auth)/absensi/cuti/add/page.tsx
'use client';

import { RoleGuard } from '@/auth/guard';
import AddCutiPage from '@/features/absensi/pages/cuti/add/AddCutiPage';

export default function AddCutiRoutePage() {
  return (
    <RoleGuard allowed={['EMPLOYEE']}>
      <AddCutiPage />
    </RoleGuard>
  );
}
