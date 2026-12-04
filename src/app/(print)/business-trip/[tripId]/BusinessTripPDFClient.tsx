'use client';

import dynamic from 'next/dynamic';

const BusinessTripPDFPreview = dynamic(() => import('./BusinessTripPDFPreview'), {
  ssr: false,
});

export default function PDFClient({ tripId }: { tripId: string }) {
  return <BusinessTripPDFPreview tripId={tripId} />;
}
