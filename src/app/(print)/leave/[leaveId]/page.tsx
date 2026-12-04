// app/(print)/permit/[permitId]/pdf/page.tsx
import { decodeId } from '@/utils/encode';
import LeavePDFClient from './LeavePDFClient';

export default async function Page({ params }: { params: Promise<{ leaveId: string }> }) {
  const decodedId = decodeId((await params).leaveId);

  return <LeavePDFClient leaveId={decodedId} />;
}
