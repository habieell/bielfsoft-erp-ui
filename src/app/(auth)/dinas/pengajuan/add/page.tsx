// ui-hris/src/app/(auth)/dinas/pengajuan/add/page.tsx
'use client';

import { RoleGuard } from '@/auth/guard';
import AddPengajuanDinasPage from '@/features/dinas/pengajuan/components/add/AddPengajuanDinasPage';

export default function PengajuanDinasAddRoutePage() {
  return (
    <RoleGuard allowed={['EMPLOYEE', 'ADMIN', 'FINANCE']}>
      <AddPengajuanDinasPage />
    </RoleGuard>
  );
}
