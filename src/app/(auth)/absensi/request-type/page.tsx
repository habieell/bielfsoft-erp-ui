import { RoleGuard } from '@/auth/guard';
import RequestTypePage from '@/features/absensi/pages/request-type/RequestTypePage';
import PermissionGuard from '@/auth/guard/permission-guard';
import NoAccessFallback from '@/auth/NoAccessFallback';

export default function IzinPage() {
  return (
    <RoleGuard allowed={['ADMIN', 'HR', 'OWNER']}>
      <PermissionGuard permission="VIEW_REQUEST_TYPE" fallback={<NoAccessFallback />}>
        <RequestTypePage />
      </PermissionGuard>
    </RoleGuard>
  );
}
