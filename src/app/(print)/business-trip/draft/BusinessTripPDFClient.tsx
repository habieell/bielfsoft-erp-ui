'use client';

import dynamic from 'next/dynamic';

const PDFPreview = dynamic(() => import('./BusinessTripPDFPreview'), {
  ssr: false,
});

export default function PDFClient() {
  return <PDFPreview />;
}
