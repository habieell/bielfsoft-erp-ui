'use client';

import dynamic from 'next/dynamic';

const PDFPreview = dynamic(() => import('./PermitPDFPreview'), {
  ssr: false,
});

export default function PDFClient() {
  return <PDFPreview />;
}
