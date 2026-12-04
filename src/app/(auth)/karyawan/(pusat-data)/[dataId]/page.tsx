import PusatDataDynamic from '@/features/karyawan/pages/pusat-data/components/PusatDataDynamic';
import { RoleGuard } from '@/auth/guard';
import { decodeId } from '@/utils/encode';
export default async function Page({ params }: { params: Promise<{ dataId: string }> }) {
  const decodedId = decodeId((await params).dataId);

  return (
    <RoleGuard allowed={['ADMIN', 'HR']}>
      <PusatDataDynamic DataId={decodedId} />
    </RoleGuard>
  );
}
