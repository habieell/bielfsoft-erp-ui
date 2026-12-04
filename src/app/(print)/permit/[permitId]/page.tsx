// app/(print)/permit/[permitId]/pdf/page.tsx
import { decodeId } from '@/utils/encode';
import PermitPDFClient from './PermitPDFClient';

export default async function Page({ params }: { params: Promise<{ permitId: string }> }) {
  const decodedId = decodeId((await params).permitId);

  return <PermitPDFClient permitId={decodedId} />;
}
