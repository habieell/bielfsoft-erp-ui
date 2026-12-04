import PerusahaanDetailDynamic from '@/features/perusahaan/pages/ringkasan-perusahaan/components/PerusahaanDetailDynamic';
import { RoleGuard } from '@/auth/guard';
import { decodeId } from '@/utils/encode';

export default async function Page({ params }: { params: Promise<{ dataId: string }> }) {
  const decodedId = decodeId((await params).dataId);

  return (
    <RoleGuard allowed={['ADMIN', 'HR', 'OWNER']}>
      <PerusahaanDetailDynamic DataId={decodedId} />
    </RoleGuard>
  );
}
