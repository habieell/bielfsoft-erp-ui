'use client';

import dynamic from 'next/dynamic';

const PDFPreview = dynamic(() => import('./PDFPreview'), {
  ssr: false,
});

export default function PDFClient({ userId }: { userId: string }) {
  return <PDFPreview userId={userId} />;
}
