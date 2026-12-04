import { RoleGuard } from '@/auth/guard';
import PerusahaanPage from '@/features/perusahaan/pages/ringkasan-perusahaan/RingkasanPerusahaanPage';
import PermissionGuard from '@/auth/guard/permission-guard';
import NoAccessFallback from '@/auth/NoAccessFallback';

export default function page() {
  return (
    <RoleGuard allowed={['ADMIN', 'HR', 'OWNER']}>
      <PermissionGuard permission="VIEW_COMPANY" fallback={<NoAccessFallback />}>
        <PerusahaanPage />
      </PermissionGuard>
    </RoleGuard>
  );
}
