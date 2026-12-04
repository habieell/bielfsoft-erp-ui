import { RoleGuard } from '@/auth/guard';
import AssignmentPage from '@/features/assets/assignment/AssignmentPage';
import PermissionGuard from '@/auth/guard/permission-guard';
import NoAccessFallback from '@/auth/NoAccessFallback';
export default function page() {
  return (
    <RoleGuard allowed={['ADMIN', 'HR', 'OWNER']}>
      <PermissionGuard permission="VIEW_ASSET_ASSIGNMENT" fallback={<NoAccessFallback />}>
        <AssignmentPage />
      </PermissionGuard>
    </RoleGuard>
  );
}
