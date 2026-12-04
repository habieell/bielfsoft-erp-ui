// ui-hris/src/app/(auth)/absensi/cuti/persetujuan/page.tsx
'use client';

import { RoleGuard } from '@/auth/guard';
import CutiPersetujuanPage from '@/features/absensi/pages/cuti/persetujuan/CutiPersetujuanPage';

export default function CutiPersetujuanRoutePage() {
  return (
    <RoleGuard allowed={['ADMIN', 'HR', 'EMPLOYEE', 'OWNER']}>
      <CutiPersetujuanPage />
    </RoleGuard>
  );
}
