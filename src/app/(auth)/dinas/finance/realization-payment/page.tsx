import { RoleGuard } from '@/auth/guard';
import FinanceRealizationPaySection from '@/features/dinas/finance/realization-payment/components/sections/FinanaceRealizationPaySection';

export default function Page() {
  return (
    <RoleGuard allowed={['FINANCE', 'ADMIN']}>
      <FinanceRealizationPaySection />
    </RoleGuard>
  );
}
