import DepartmentDynamic from '@/features/perusahaan/pages/ringkasan-perusahaan/components/sections/components-nav/department/DepartmentDynamic';
import { RoleGuard } from '@/auth/guard';
import { decodeId } from '@/utils/encode';

interface PageProps {
  params: Promise<{
    departmentId: string;
  }>;
}
export default async function Page({ params }: PageProps) {
  const { departmentId } = await params;
  const decodedDepartmentId = decodeId(departmentId);

  return (
    <RoleGuard allowed={['ADMIN', 'HR', 'OWNER']}>
      <DepartmentDynamic DepartmentId={decodedDepartmentId} />
    </RoleGuard>
  );
}
