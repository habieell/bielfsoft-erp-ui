// ui-hris/src/app/(auth)/absensi/izin/add/page.tsx
'use client';

import { RoleGuard } from '@/auth/guard';
import AddIzinPage from '@/features/absensi/pages/izin/components/add/AddIzinPage';

export default function AddIzinRoutePage() {
  return (
    <RoleGuard allowed={['EMPLOYEE']}>
      <AddIzinPage />
    </RoleGuard>
  );
}
