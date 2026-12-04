// app/(print)/pusat-data/[dataId]/pdf/page.tsx
import { decodeId } from '@/utils/encode';
import PDFClient from './PDFClient';

export default async function Page({ params }: { params: Promise<{ dataId: string }> }) {
  const decodedId = decodeId((await params).dataId);
  return <PDFClient userId={decodedId} />;
}
