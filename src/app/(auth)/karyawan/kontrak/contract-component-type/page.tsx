import { RoleGuard } from '@/auth/guard';
import ContractComponentTypePage from '@/features/karyawan/pages/contract-component-type/ContractComponentTypePage';
import PermissionGuard from '@/auth/guard/permission-guard';
import NoAccessFallback from '@/auth/NoAccessFallback';
export default function page() {
  return (
    <RoleGuard allowed={['ADMIN', 'HR', 'OWNER']}>
      <PermissionGuard permission="VIEW_CONTRACT_COMPONENT_TYPE" fallback={<NoAccessFallback />}>
        <ContractComponentTypePage />
      </PermissionGuard>
    </RoleGuard>
  );
}
