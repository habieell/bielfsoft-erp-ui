import { RoleGuard } from '@/auth/guard';
import AddUserPage from '@/features/karyawan/pages/pusat-data/AddUserPage';

export default function page() {
  return (
    <RoleGuard allowed={['HR', 'ADMIN']}>
      <AddUserPage />
    </RoleGuard>
  );
}
