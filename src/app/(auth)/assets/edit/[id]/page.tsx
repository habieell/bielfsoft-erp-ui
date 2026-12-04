import EditAsset from '@/features/assets/asset/components/forms/EditAsset';
import { RoleGuard } from '@/auth/guard';
import { decodeId } from '@/utils/encode';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const decodedId = decodeId((await params).id);

  return (
    <RoleGuard allowed={['ADMIN', 'HR']}>
      <EditAsset id={decodedId} />
    </RoleGuard>
  );
}
