import { RoleGuard } from '@/auth/guard';
import RekapDinasFinanceDynamicSection from '@/features/dinas/rekap/components/dynamic-section/RekapDinasFinanceDynamicSection';

import { decodeId } from '@/utils/encode';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const decodedId = decodeId((await params).id);

  return (
    <RoleGuard allowed={['FINANCE', 'ADMIN']}>
      <RekapDinasFinanceDynamicSection id={decodedId} />
    </RoleGuard>
  );
}
