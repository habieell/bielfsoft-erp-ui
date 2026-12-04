import { RoleGuard } from '@/auth/guard';
import KontrakPage from '@/features/karyawan/pages/kontrak/KontrakPage';

export default function page() {
  return (
    <RoleGuard allowed={['ADMIN', 'HR', 'EMPLOYEE', 'OWNER']}>
      <KontrakPage />
    </RoleGuard>
  );
}
