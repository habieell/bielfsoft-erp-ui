import { RoleGuard } from '@/auth/guard';

import CreateAssetPage from '@/features/assets/asset/components/forms/CreateAsset';
import PermissionGuard from '@/auth/guard/permission-guard';
import NoAccessFallback from '@/auth/NoAccessFallback';
export default function page() {
  return (
    <RoleGuard allowed={['ADMIN', 'HR', 'OWNER']}>
      <PermissionGuard permission="VIEW_ASSET" fallback={<NoAccessFallback />}>
        <CreateAssetPage />
      </PermissionGuard>
    </RoleGuard>
  );
}
