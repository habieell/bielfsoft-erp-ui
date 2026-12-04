import CutiDynamic from '@/features/absensi/pages/cuti/CutiDynamicPage';
import { RoleGuard } from '@/auth/guard';
import { decodeId } from '@/utils/encode';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const decodedId = decodeId((await params).id);

  return (
    <RoleGuard allowed={['EMPLOYEE', 'ADMIN', 'HR', 'OWNER']}>
      <CutiDynamic DataId={decodedId} />
    </RoleGuard>
  );
}
