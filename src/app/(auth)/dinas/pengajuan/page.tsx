// ui-hris/src/app/(auth)/dinas/pengajuan/page.tsx
'use client';

import { RoleGuard } from '@/auth/guard';
import PengajuanDinasPage from '@/features/dinas/pengajuan/PengajuanDinasPage';

export default function DinasPengajuanRoutePage() {
  return (
    <RoleGuard allowed={['EMPLOYEE', 'ADMIN', 'HR', 'FINANCE', 'OWNER']}>
      <PengajuanDinasPage />
    </RoleGuard>
  );
}
