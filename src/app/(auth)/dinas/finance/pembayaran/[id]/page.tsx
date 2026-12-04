// ui-hris/src/app/(auth)/dinas/finance/pembayaran/[id]/page.tsx

import { RoleGuard } from '@/auth/guard';
import FinanceDynamicSection from '@/features/dinas/finance/pembayaran/components/dynamic-sections/FinanceDynamicSection';

export default function Page() {
  return (
    <RoleGuard allowed={['FINANCE', 'ADMIN']}>
      <FinanceDynamicSection />
    </RoleGuard>
  );
}
