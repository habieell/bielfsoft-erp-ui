// ui-hris/src/app/(auth)/dinas/pay-reimbursement/[id]/page.tsx

import RoleGuard from '@/auth/guard/role-guard';
import FinancePayReimbursementDynamicSection from '@/features/dinas/pay-reimbursement/components/dynamic-section/FinanceDynamicSection';

type Props = {
  params: Promise<{ id: string }>;
};

export default async function Page({ params }: Props) {
  const { id } = await params;

  return (
    <RoleGuard allowed={['FINANCE', 'ADMIN']}>
      <FinancePayReimbursementDynamicSection requestId={id} />
    </RoleGuard>
  );
}
