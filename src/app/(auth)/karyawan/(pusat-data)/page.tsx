import { RoleGuard } from '@/auth/guard';
import PusatDataPage from '@/features/karyawan/pages/pusat-data/PusatPageData';

export default function page() {
  return (
    <RoleGuard allowed={['ADMIN', 'HR', 'EMPLOYEE', 'OWNER']}>
      <PusatDataPage />
    </RoleGuard>
  );
}
