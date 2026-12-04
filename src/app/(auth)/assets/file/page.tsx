import { RoleGuard } from '@/auth/guard';

import AssetFilePage from '@/features/assets/asset-file/AssetFilePage';
import PermissionGuard from '@/auth/guard/permission-guard';
import NoAccessFallback from '@/auth/NoAccessFallback';
export default function page() {
  return (
    <RoleGuard allowed={['ADMIN', 'HR', 'OWNER']}>
      <PermissionGuard permission="VIEW_ASSET_FILE" fallback={<NoAccessFallback />}>
        <AssetFilePage />
      </PermissionGuard>
    </RoleGuard>
  );
}
