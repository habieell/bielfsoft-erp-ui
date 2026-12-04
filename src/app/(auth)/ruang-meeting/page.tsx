import { RoleGuard } from '@/auth/guard';

import PermissionGuard from '@/auth/guard/permission-guard';
import NoAccessFallback from '@/auth/NoAccessFallback';
import MeetingRoomBookView from '@/features/meeting-room/book';

export default function page() {
  return (
    <RoleGuard allowed={['EMPLOYEE', 'ADMIN', 'HR', 'OWNER']}>
      <PermissionGuard permission="VIEW_MEETING_ROOM" fallback={<NoAccessFallback />}>
        <MeetingRoomBookView />
      </PermissionGuard>
    </RoleGuard>
  );
}
