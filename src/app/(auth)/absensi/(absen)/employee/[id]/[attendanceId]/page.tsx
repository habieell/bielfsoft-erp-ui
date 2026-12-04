import { RoleGuard } from '@/auth/guard';
import { decodeId } from '@/utils/encode';
import AdminDynamicSection from '@/features/absensi/pages/absen/components/dynamic-sections/AdminDynamicSection';

export default async function Page({ params }: { params: Promise<any> }) {
  const { id, attendanceId } = await params;

  return (
    <RoleGuard allowed={['ADMIN', 'HR']}>
      <AdminDynamicSection employeeId={decodeId(id)} attendanceId={decodeId(attendanceId)} />
    </RoleGuard>
  );
}
