import { RoleGuard } from '@/auth/guard';
import TerminationPage from '@/features/karyawan/pages/kontrak/components/sections/TerminationSection';

export default function page() {
  return (
    <RoleGuard allowed={['ADMIN', 'HR', 'OWNER']}>
      <TerminationPage />
    </RoleGuard>
  );
}
