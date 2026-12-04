import { RoleGuard } from '@/auth/guard';
import JadwalKerjaPage from '@/features/perusahaan/pages/work-schedule/WorkSchedulePage';
import PermissionGuard from '@/auth/guard/permission-guard';
import NoAccessFallback from '@/auth/NoAccessFallback';

export default function page() {
  return (
    <RoleGuard allowed={['ADMIN', 'HR', 'OWNER']}>
      <PermissionGuard permission="VIEW_WORK_SCHEDULE" fallback={<NoAccessFallback />}>
        <JadwalKerjaPage />
      </PermissionGuard>
    </RoleGuard>
  );
}
