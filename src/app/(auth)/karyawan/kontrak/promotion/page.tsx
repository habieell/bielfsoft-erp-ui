import { RoleGuard } from '@/auth/guard';
import PromotinPage from '@/features/karyawan/pages/kontrak/components/sections/PromotionSection';

export default function page() {
  return (
    <RoleGuard allowed={['ADMIN', 'HR', 'OWNER']}>
      <PromotinPage />
    </RoleGuard>
  );
}
