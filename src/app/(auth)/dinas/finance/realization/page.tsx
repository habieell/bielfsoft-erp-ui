import { RoleGuard } from '@/auth/guard';
import FinanceSection from '@/features/dinas/finance/realization/components/sections/FinanceSection';

export const metadata = {
  title: 'Finance • Realisasi Dinas',
};

export default function Page() {
  return (
    <RoleGuard allowed={['FINANCE', 'ADMIN']}>
      <FinanceSection />
    </RoleGuard>
  );
}
