// ui-hris/src/app/(auth)/dinas/finance/pembayaran/page.tsx

import { RoleGuard } from '@/auth/guard';
import FinanceSection from '@/features/dinas/finance/pembayaran/components/sections/FinanceSection';

export default function Page() {
  return (
    <RoleGuard allowed={['FINANCE', 'ADMIN']}>
      <FinanceSection />
    </RoleGuard>
  );
}
