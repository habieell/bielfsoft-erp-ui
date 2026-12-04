import { RoleGuard } from '@/auth/guard';

import PermissionGuard from '@/auth/guard/permission-guard';
import NoAccessFallback from '@/auth/NoAccessFallback';
import MeetingRoomView from '@/features/meeting-room/room';

export default function page() {
  return (
    <RoleGuard allowed={['ADMIN', 'HR', 'OWNER']}>
      <PermissionGuard permission="VIEW_MEETING_ROOM" fallback={<NoAccessFallback />}>
        <MeetingRoomView />
      </PermissionGuard>
    </RoleGuard>
  );
}
