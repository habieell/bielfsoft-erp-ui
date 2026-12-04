import { RoleGuard } from '@/auth/guard';
import AssetCategoryPage from '@/features/assets/asset-category/AssetCategoryPage';
import PermissionGuard from '@/auth/guard/permission-guard';
import NoAccessFallback from '@/auth/NoAccessFallback';
export default function page() {
  return (
    <RoleGuard allowed={['ADMIN', 'HR', 'OWNER']}>
      <PermissionGuard permission="VIEW_ASSET_CATEGORIES" fallback={<NoAccessFallback />}>
        <AssetCategoryPage />
      </PermissionGuard>
    </RoleGuard>
  );
}
