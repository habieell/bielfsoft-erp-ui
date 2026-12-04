'use client';

import { RoleGuard } from '@/auth/guard';
import ManagerSection from '@/features/dinas/pengajuan/persetujuan-manager/components/sections/ManagerSection';

export default function PersetujuanManagerPage() {
  return (
    <RoleGuard allowed={['EMPLOYEE']}>
      <ManagerSection />
    </RoleGuard>
  );
}
