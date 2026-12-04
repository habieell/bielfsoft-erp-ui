import { RoleGuard } from '@/auth/guard';
import { decodeId } from '@/utils/encode';
import AssetDetailPage from '@/features/assets/asset/AssetDetailPage';

interface PageProps {
  params: Promise<{
    id: string;
  }>;
}
export default async function Page({ params }: PageProps) {
  const { id } = await params;
  const decodedAssetId = decodeId(id);

  return (
    <RoleGuard allowed={['ADMIN', 'HR', 'OWNER']}>
      <AssetDetailPage detailId={decodedAssetId} />
    </RoleGuard>
  );
}
