import { RoleGuard } from '@/auth/guard';

import AssetPage from '@/features/assets/asset/Assetpage';
import PermissionGuard from '@/auth/guard/permission-guard';
import NoAccessFallback from '@/auth/NoAccessFallback';
export default function page() {
  return (
    <RoleGuard allowed={['ADMIN', 'HR', 'OWNER']}>
      <PermissionGuard permission="VIEW_ASSET" fallback={<NoAccessFallback />}>
        <AssetPage />
      </PermissionGuard>
    </RoleGuard>
  );
}
