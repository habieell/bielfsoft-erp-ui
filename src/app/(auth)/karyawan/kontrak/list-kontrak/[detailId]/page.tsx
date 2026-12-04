import ContractDetailPage from '@/features/karyawan/pages/kontrak/ContractDetailPage';
import { RoleGuard } from '@/auth/guard';
import { decodeId } from '@/utils/encode';

export default async function Page({ params }: { params: Promise<{ detailId: string }> }) {
  const decodedId = decodeId((await params).detailId);

  return (
    <RoleGuard allowed={['ADMIN', 'HR', 'EMPLOYEE', 'OWNER']}>
      <ContractDetailPage detailId={decodedId} />
    </RoleGuard>
  );
}
