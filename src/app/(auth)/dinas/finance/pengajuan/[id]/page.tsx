import { RoleGuard } from '@/auth/guard';
import FinanceDynamicSection from '@/features/dinas/finance/pengajuan/components/dynamic-sections/FinanceDynamicSection';
import { decodeId } from '@/utils/encode';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const decodedId = decodeId((await params).id);

  return (
    <RoleGuard allowed={['FINANCE']}>
      <FinanceDynamicSection id={decodedId} />
    </RoleGuard>
  );
}
