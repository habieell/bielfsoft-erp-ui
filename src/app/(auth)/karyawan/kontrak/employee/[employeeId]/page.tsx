import { RoleGuard } from '@/auth/guard';
import { decodeId } from '@/utils/encode';
import EmployeeContractDetail from '@/features/karyawan/pages/kontrak/components/sections/EmployeeContractDynamic';

interface PageProps {
  params: Promise<{
    employeeId: string;
  }>;
}
export default async function Page({ params }: PageProps) {
  const { employeeId } = await params;
  const decodedContractId = decodeId(employeeId);

  return (
    <RoleGuard allowed={['ADMIN', 'HR', 'OWNER']}>
      <EmployeeContractDetail employeeId={decodedContractId} />
    </RoleGuard>
  );
}
