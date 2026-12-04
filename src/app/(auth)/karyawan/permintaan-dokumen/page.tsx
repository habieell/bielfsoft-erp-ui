import { RoleGuard } from '@/auth/guard';
import PermintaanDokumenPage from '@/features/karyawan/pages/permintaan-dokumen/PermintaanDokumenPage';

export default function page() {
  return (
    <RoleGuard allowed={['ADMIN', 'HR', 'EMPLOYEE', 'OWNER']}>
      <PermintaanDokumenPage />
    </RoleGuard>
  );
}
