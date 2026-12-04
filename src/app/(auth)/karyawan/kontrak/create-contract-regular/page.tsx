import { RoleGuard } from '@/auth/guard';
import CreateRegularEmployementPage from '@/features/karyawan/pages/kontrak/components/sections/CreateContractRegularEmployement';

export default function page() {
  return (
    <RoleGuard allowed={['ADMIN', 'HR', 'OWNER']}>
      <CreateRegularEmployementPage />
    </RoleGuard>
  );
}
