// ui-hris/src/app/(auth)/dinas/finance/realization/[id]/page.tsx

import { RoleGuard } from '@/auth/guard';
import FinanceDynamicSection from '@/features/dinas/finance/realization/components/dynamic-section/FinanceDynamicSection';

export default function Page() {
  return (
    <RoleGuard allowed={['FINANCE', 'ADMIN']}>
      <FinanceDynamicSection />
    </RoleGuard>
  );
}
