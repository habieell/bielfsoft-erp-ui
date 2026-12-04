'use client';

import { RoleGuard } from '@/auth/guard';
import ManagerDynamicSection from '@/features/dinas/pengajuan/persetujuan-manager/components/dynamic-sections/ManagerDynamicSection';
import { useParams } from 'next/navigation';

export default function PersetujuanManagerDetailPage() {
  const params = useParams() as { id?: string };

  return (
    <RoleGuard allowed={['EMPLOYEE']}>
      <ManagerDynamicSection tripId={params?.id} />
    </RoleGuard>
  );
}
