import { RoleGuard } from '@/auth/guard';
import TransferPage from '@/features/karyawan/pages/kontrak/components/sections/TransferSection';

export default function page() {
  return (
    <RoleGuard allowed={['ADMIN', 'HR', 'OWNER']}>
      <TransferPage />
    </RoleGuard>
  );
}
