import { RoleGuard } from '@/auth/guard';
import ListContract from '@/features/karyawan/pages/kontrak/components/sections/ListKontrak';

export default function page() {
  return (
    <RoleGuard allowed={['ADMIN', 'HR', 'OWNER']}>
      <ListContract />
    </RoleGuard>
  );
}
