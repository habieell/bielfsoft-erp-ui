// ui-hris/src/app/(auth)/dinas/reimbursement/[id]/page.tsx

import RoleGuard from '@/auth/guard/role-guard';
import ReimbursementDetailSwitcher from '@/features/dinas/reimbursement/components/ReimbursementDetailSwitcher';

type Props = {
  params: Promise<{ id: string }>;
};

export default async function Page({ params }: Props) {
  const { id } = await params;

  return (
    <RoleGuard allowed={['FINANCE', 'ADMIN', 'EMPLOYEE']}>
      <ReimbursementDetailSwitcher reimbursementId={id} />
    </RoleGuard>
  );
}
