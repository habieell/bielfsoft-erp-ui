import OfficeDynamic from '@/features/perusahaan/pages/ringkasan-perusahaan/components/sections/components-nav/office/OfficeDynamic';
import { RoleGuard } from '@/auth/guard';
import { decodeId } from '@/utils/encode';

interface PageProps {
  params: Promise<{
    officeId: string;
  }>;
}
export default async function Page({ params }: PageProps) {
  const { officeId } = await params;
  const decodedOfficeId = decodeId(officeId);

  return (
    <RoleGuard allowed={['ADMIN', 'HR', 'OWNER']}>
      <OfficeDynamic OfficeId={decodedOfficeId} />
    </RoleGuard>
  );
}
