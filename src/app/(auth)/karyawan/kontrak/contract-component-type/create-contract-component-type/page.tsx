import { RoleGuard } from '@/auth/guard';
import CreateContractComponentTypePage from '@/features/karyawan/pages/contract-component-type/components/sections/CreateContractComponent';
import PermissionGuard from '@/auth/guard/permission-guard';
import NoAccessFallback from '@/auth/NoAccessFallback';
export default function page() {
  return (
    <RoleGuard allowed={['ADMIN', 'HR', 'OWNER']}>
      <PermissionGuard permission="VIEW_CONTRACT_COMPONENT_TYPE" fallback={<NoAccessFallback />}>
        <CreateContractComponentTypePage />
      </PermissionGuard>
    </RoleGuard>
  );
}
