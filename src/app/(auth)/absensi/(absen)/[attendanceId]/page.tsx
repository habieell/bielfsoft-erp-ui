import EmployeeDynamic from '@/features/absensi/pages/absen/components/dynamic-sections/EmployeeDynamicSection';
import { RoleGuard } from '@/auth/guard';
import { decodeId } from '@/utils/encode';
export default async function Page({ params }: { params: Promise<{ attendanceId: string }> }) {
  const decodedId = decodeId((await params).attendanceId);

  return (
    <RoleGuard allowed={['ADMIN', 'HR', 'EMPLOYEE']}>
      <EmployeeDynamic attendanceId={decodedId} />
    </RoleGuard>
  );
}
