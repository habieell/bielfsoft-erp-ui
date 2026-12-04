import PermintaanDokumenDynamic from '@/features/karyawan/pages/permintaan-dokumen/components/PermintaanDokumenDynamic';
import { RoleGuard } from '@/auth/guard';
export default async function Page({ params }: { params: Promise<{ dataId: string }> }) {
  const { dataId } = await params;
  return (
    <RoleGuard allowed={['ADMIN', 'HR']}>
      <PermintaanDokumenDynamic DataId={dataId} />
    </RoleGuard>
  );
}
