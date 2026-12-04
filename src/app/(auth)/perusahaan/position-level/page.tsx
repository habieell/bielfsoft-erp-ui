import { RoleGuard } from '@/auth/guard';
import PositionLevelPage from '@/features/perusahaan/pages/position-level/PositionLevelPage';
import PermissionGuard from '@/auth/guard/permission-guard';
import NoAccessFallback from '@/auth/NoAccessFallback';

export default function page() {
  return (
    <RoleGuard allowed={['ADMIN', 'HR', 'OWNER']}>
      <PermissionGuard permission="VIEW_POSITION_LEVEL" fallback={<NoAccessFallback />}>
        <PositionLevelPage />
      </PermissionGuard>
    </RoleGuard>
  );
}
