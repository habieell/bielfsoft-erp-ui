import { RoleGuard } from '@/auth/guard';
import AbsenPage from '@/features/absensi/pages/absen/AbsensiPage';
import PermissionGuard from '@/auth/guard/permission-guard';
import NoAccessFallback from '@/auth/NoAccessFallback';

export default function page() {
  return (
    <RoleGuard allowed={['ADMIN', 'HR', 'EMPLOYEE', 'OWNER']}>
      <PermissionGuard permission="VIEW_ATTENDANCE" fallback={<NoAccessFallback />}>
        <AbsenPage />
      </PermissionGuard>
    </RoleGuard>
  );
}
