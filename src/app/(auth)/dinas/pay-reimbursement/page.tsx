// ui-hris/src/app/(auth)/dinas/pay-reimbursement/page.tsx

import RoleGuard from '@/auth/guard/role-guard';
import FinancePayReimbursementSection from '@/features/dinas/pay-reimbursement/components/section/FinanceSection';

export default function Page() {
  return (
    <RoleGuard allowed={['FINANCE', 'ADMIN']}>
      <FinancePayReimbursementSection />
    </RoleGuard>
  );
}
