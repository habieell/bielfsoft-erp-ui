import WorkScheduleDynamic from '@/features/perusahaan/pages/work-schedule/components/WorkScheduleDynamic';
import { RoleGuard } from '@/auth/guard';
import { decodeId } from '@/utils/encode';

interface PageProps {
  params: Promise<{
    workScheduleId: string;
  }>;
}
export default async function Page({ params }: PageProps) {
  const { workScheduleId } = await params;
  const decodedWorkScheduleId = decodeId(workScheduleId);

  return (
    <RoleGuard allowed={['ADMIN', 'HR', 'OWNER']}>
      <WorkScheduleDynamic workScheduleId={decodedWorkScheduleId} />
    </RoleGuard>
  );
}
