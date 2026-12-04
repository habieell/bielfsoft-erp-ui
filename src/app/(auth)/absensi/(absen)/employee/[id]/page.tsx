import { RoleGuard } from '@/auth/guard';
import AdminEmployeeDetail from '@/features/absensi/pages/absen/components/dynamic-sections/AdminEmployeeDetail';
import { decodeId } from '@/utils/encode';

export default async function Page({ params }: { params: Promise<any> }) {
  const { id } = await params;

  return (
    <RoleGuard allowed={['ADMIN', 'HR']}>
      <AdminEmployeeDetail employeeId={decodeId(id)} />
    </RoleGuard>
  );
}
