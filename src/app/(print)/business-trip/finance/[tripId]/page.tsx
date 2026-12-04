// app/(print)/permit/[permitId]/pdf/page.tsx
import { decodeId } from '@/utils/encode';
import BusinessPDFClient from './BusinessTripPDFClient';

export default async function Page({ params }: { params: Promise<{ tripId: string }> }) {
  const decodedId = decodeId((await params).tripId);

  return <BusinessPDFClient tripId={decodedId} />;
}
