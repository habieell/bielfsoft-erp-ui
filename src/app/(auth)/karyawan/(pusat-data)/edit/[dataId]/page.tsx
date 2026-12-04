import EditUserPage from '@/features/karyawan/pages/pusat-data/EditUserPage';
import { RoleGuard } from '@/auth/guard';
import { decodeId } from '@/utils/encode';

export default async function Page({ params }: { params: Promise<{ dataId: string }> }) {
  const decodedId = decodeId((await params).dataId);

  return (
    <RoleGuard allowed={['ADMIN', 'HR']}>
      <EditUserPage DataId={decodedId} />
    </RoleGuard>
  );
}
