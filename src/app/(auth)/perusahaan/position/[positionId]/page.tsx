import PositionDynamic from '@/features/perusahaan/pages/ringkasan-perusahaan/components/sections/components-nav/position/PositionDynamic';
import { RoleGuard } from '@/auth/guard';
import { decodeId } from '@/utils/encode';

interface PageProps {
  params: Promise<{
    positionId: string;
  }>;
}
export default async function Page({ params }: PageProps) {
  const { positionId } = await params;
  const decodedPositionId = decodeId(positionId);

  return (
    <RoleGuard allowed={['ADMIN', 'HR', 'OWNER']}>
      <PositionDynamic PositionId={decodedPositionId} />
    </RoleGuard>
  );
}
