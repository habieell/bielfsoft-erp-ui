import CheckApprovalPage from '@/features/public/checkApprovalPage';
import { decodeId } from '@/utils/encode';
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const decodedId = decodeId((await params).id);

  return <CheckApprovalPage id={decodedId} />;
}
