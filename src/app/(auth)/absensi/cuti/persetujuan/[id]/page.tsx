// ui-hris/src/app/(auth)/absensi/cuti/persetujuan/[id]/page.tsx
'use client';

import { useParams } from 'next/navigation';

import { RoleGuard } from '@/auth/guard';
import ManagerDynamicSection from '@/features/absensi/pages/cuti/persetujuan/components/dynamic-sections/ManagerDynamicSection';

export default function CutiPersetujuanDetailRoutePage() {
  const params = useParams() as { id?: string };
  const id = (params.id ?? '').toString().trim();

  return (
    <RoleGuard allowed={['ADMIN', 'HR', 'EMPLOYEE', 'OWNER']}>
      <ManagerDynamicSection leaveId={id} />
    </RoleGuard>
  );
}
