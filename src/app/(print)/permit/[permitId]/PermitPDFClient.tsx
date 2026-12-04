'use client';

import dynamic from 'next/dynamic';

const PermitPDFPreview = dynamic(() => import('./PermitPDFPreview'), {
  ssr: false,
});

export default function PDFClient({ permitId }: { permitId: string }) {
  return <PermitPDFPreview permitId={permitId} />;
}
