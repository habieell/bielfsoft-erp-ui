import { RoleGuard } from '@/auth/guard';

import HistoryDinasPage from '@/features/dinas/history/HistoryDinasPage';
import PermissionGuard from '@/auth/guard/permission-guard';
import NoAccessFallback from '@/auth/NoAccessFallback';
export default function page() {
  return (
    <RoleGuard allowed={['ADMIN']}>
      <PermissionGuard permission="VIEW_ASSET" fallback={<NoAccessFallback />}>
        <HistoryDinasPage />
      </PermissionGuard>
    </RoleGuard>
  );
}
