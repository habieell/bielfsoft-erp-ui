'use client';

import dynamic from 'next/dynamic';

const SummaryPDFPreview = dynamic(() => import('./SummaryPdfPreview'), {
  ssr: false,
});

interface PDFClientProps {
  from: string;
  to: string;
  userIds: string[]; // ✅ TAMBAH
}

export default function SummaryPDFClient({ from, to, userIds }: PDFClientProps) {
  return (
    <SummaryPDFPreview
      from={from}
      to={to}
      userIds={userIds} // ✅ PASS DOWN
    />
  );
}
