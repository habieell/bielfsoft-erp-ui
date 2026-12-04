import { RoleGuard } from '@/auth/guard';
import ActivityLogPage from '@/features/activity-log/ActivityLogPage';
import PermissionGuard from '@/auth/guard/permission-guard';
import NoAccessFallback from '@/auth/NoAccessFallback';

export default function page() {
  return (
    <RoleGuard allowed={['ADMIN']}>
      <PermissionGuard permission="VIEW_ACTIVITY_LOG" fallback={<NoAccessFallback />}>
        <ActivityLogPage />
      </PermissionGuard>
    </RoleGuard>
  );
}
