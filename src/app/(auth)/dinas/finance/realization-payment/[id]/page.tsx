import { RoleGuard } from '@/auth/guard';
import FinanceRealizationPayDynamicSection from '@/features/dinas/finance/realization-payment/components/dynamic-section/FinanceRealizationPayDynamicSection';

export default function Page() {
  return (
    <RoleGuard allowed={['FINANCE', 'ADMIN']}>
      <FinanceRealizationPayDynamicSection />
    </RoleGuard>
  );
}
