import { RoleGuard } from '@/auth/guard';
import AnnualLeavePage from '@/features/absensi/pages/annual-leave/AnnualLeavePage';
import PermissionGuard from '@/auth/guard/permission-guard';
import NoAccessFallback from '@/auth/NoAccessFallback';

export default function IzinPage() {
  return (
    <RoleGuard allowed={['ADMIN', 'HR', 'OWNER']}>
      <PermissionGuard permission="VIEW_ANNUAL_LEAVE" fallback={<NoAccessFallback />}>
        <AnnualLeavePage />
      </PermissionGuard>
    </RoleGuard>
  );
}
