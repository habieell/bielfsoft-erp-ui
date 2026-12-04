// ui-hris/src/app/(auth)/dinas/pengajuan/[id]/page.tsx
'use client';

import { RoleGuard } from '@/auth/guard';
import { useAuthContext } from '@/auth/hooks';
import { decodeId } from '@/utils/encode';
import { useParams } from 'next/navigation';

import EmployeeDynamicSection from '@/features/dinas/pengajuan/components/dynamic-sections/EmployeeDynamicSection';
import AdminDynamicSection from '@/features/dinas/pengajuan/components/dynamic-sections/AdminDynamicSection';
import FinanceDynamicSection from '@/features/dinas/finance/pengajuan/components/dynamic-sections/FinanceDynamicSection';

type PengajuanVariant = 'employee' | 'admin' | 'finance';

function usePengajuanDinasVariant(): PengajuanVariant | null {
  const { user } = useAuthContext();

  if (!user) return null;

  const rawRole =
    (user as any)?.role ?? (user as any)?.auth?.role ?? (user as any)?.profile?.role ?? '';

  const role = rawRole.toString().toLowerCase();

  if (role.includes('finance')) return 'finance';
  if (role.includes('hr') || role.includes('human') || role.includes('admin')) return 'admin';
  return 'employee';
}

function DinasPengajuanDetailInner() {
  const variant = usePengajuanDinasVariant();
  const params = useParams<{ id: string }>();

  if (!variant || !params?.id) {
    return <div className="p-6 text-gray-500">Loading...</div>;
  }

  const decodedId = decodeId(params.id);

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 px-3 py-4 sm:px-4 sm:py-6">
      {variant === 'employee' && <EmployeeDynamicSection tripId={decodedId} />}

      {variant === 'admin' && <AdminDynamicSection />}

      {variant === 'finance' && <FinanceDynamicSection id={decodedId} />}
    </div>
  );
}

export default function DinasPengajuanDetailRoutePage() {
  return (
    <RoleGuard allowed={['EMPLOYEE', 'ADMIN', 'HR', 'FINANCE']}>
      <DinasPengajuanDetailInner />
    </RoleGuard>
  );
}
