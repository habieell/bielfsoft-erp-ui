import { RoleGuard } from '@/auth/guard';
import VehiclePage from '@/features/assets/vehicle/pages/VehiclePage';
import PermissionGuard from '@/auth/guard/permission-guard';
import NoAccessFallback from '@/auth/NoAccessFallback';
export default function page() {
  return (
    <RoleGuard allowed={['ADMIN', 'HR', 'OWNER']}>
      <PermissionGuard permission="VIEW_VEHICLE" fallback={<NoAccessFallback />}>
        <VehiclePage />
      </PermissionGuard>
    </RoleGuard>
  );
}
