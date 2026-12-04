import { RoleGuard } from '@/auth/guard';
import CalendarPage from '@/features/calender/pages/CalenderPage';
import PermissionGuard from '@/auth/guard/permission-guard';
import NoAccessFallback from '@/auth/NoAccessFallback';
export default function page() {
  return (
    <RoleGuard allowed={['ADMIN', 'HR', 'OWNER']}>
      <PermissionGuard permission="VIEW_CALENDAR" fallback={<NoAccessFallback />}>
        <CalendarPage />
      </PermissionGuard>
    </RoleGuard>
  );
}
