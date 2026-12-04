'use client';

import dynamic from 'next/dynamic';

const LeavePDFPreview = dynamic(() => import('./LeavePDFPreview'), {
  ssr: false,
});

export default function PDFClient({ leaveId }: { leaveId: string }) {
  return <LeavePDFPreview leaveId={leaveId} />;
}
