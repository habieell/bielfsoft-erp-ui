'use client';

import { useParams } from 'next/navigation';
import { RoleGuard } from '@/auth/guard';
import ManagerDynamicSection from '@/features/absensi/pages/izin/persetujuan/components/dynamic-sections/ManagerDynamicSection';

export default function Page() {
  const params = useParams() as { id?: string };
  const id = (params.id ?? '').toString().trim();

  return (
    <RoleGuard allowed={['ADMIN', 'HR', 'EMPLOYEE', 'OWNER']}>
      <ManagerDynamicSection permitId={id} />
    </RoleGuard>
  );
}
