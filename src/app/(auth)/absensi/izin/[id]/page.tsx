import { RoleGuard } from '@/auth/guard';
import IzinDynamic from '@/features/absensi/pages/izin/izinDynamicPage';
import { decodeId } from '@/utils/encode';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const decodedId = decodeId((await params).id);

  return (
    <RoleGuard allowed={['EMPLOYEE', 'ADMIN', 'HR', 'OWNER']}>
      <IzinDynamic DataId={decodedId} />
    </RoleGuard>
  );
}
