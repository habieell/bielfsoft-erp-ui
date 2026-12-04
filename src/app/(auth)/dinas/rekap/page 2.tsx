import { RoleGuard } from '@/auth/guard';
import RekapDinasFinanceSection from '@/features/dinas/rekap/components/section/RekapDinasFinanceSection';

export default function RekapDinasFinancePage() {
  return (
    <RoleGuard allowed={['FINANCE', 'ADMIN']}>
      <RekapDinasFinanceSection />
    </RoleGuard>
  );
}
