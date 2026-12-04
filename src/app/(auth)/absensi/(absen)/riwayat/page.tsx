import { RoleGuard } from '@/auth/guard';
import AdminSection from '@/features/absensi/pages/absen/components/sections/ActivityEmployee';
import PermissionGuard from '@/auth/guard/permission-guard';
import NoAccessFallback from '@/auth/NoAccessFallback';

export default function Page() {
  return (
    <RoleGuard allowed={['ADMIN', 'HR']}>
      <PermissionGuard permission="VIEW_ACTIVITY_EMPLOYEE" fallback={<NoAccessFallback />}>
        <AdminSection />
      </PermissionGuard>
    </RoleGuard>
  );
}
