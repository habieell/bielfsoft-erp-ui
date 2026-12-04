import { RoleGuard } from '@/auth/guard';

import PermissionGuard from '@/auth/guard/permission-guard';
import NoAccessFallback from '@/auth/NoAccessFallback';
import AttendanceCorrectionView from '@/features/absensi/pages/attendance-correction';

export default function page() {
  return (
    <RoleGuard allowed={['EMPLOYEE', 'ADMIN', 'HR', 'OWNER']}>
      <PermissionGuard permission="VIEW_ATTENDANCE_CORRECTION" fallback={<NoAccessFallback />}>
        <AttendanceCorrectionView />
      </PermissionGuard>
    </RoleGuard>
  );
}
