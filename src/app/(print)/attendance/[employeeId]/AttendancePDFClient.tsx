'use client';

import dynamic from 'next/dynamic';

const AttendancePDFPreview = dynamic(() => import('./AttendancePDFPreview'), {
  ssr: false,
});

interface PDFClientProps {
  employeeId: string;
  yearMonth: string;
}
export default function PDFClient({ employeeId, yearMonth }: PDFClientProps) {
  return <AttendancePDFPreview employeeId={employeeId} yearMonth={yearMonth} />;
}
