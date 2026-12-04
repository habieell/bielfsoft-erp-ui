'use client';

import { PDFViewer } from '@react-pdf/renderer';
import LeavePdfDraft from '@/components/print-out/attendance/leave/LeavePdfDraft';
import { useGetMe } from '@/api/employee';

export default function PDFPreview() {
  const { me, meLoading, meError } = useGetMe();

  if (meLoading) return <div>Loading PDF...</div>;
  if (meError || !me) return <div>Data user tidak ditemukan</div>;

  return (
    <div style={{ width: '100vw', height: '100vh' }}>
      <PDFViewer width="100%" height="100%">
        <LeavePdfDraft user={me} />
      </PDFViewer>
    </div>
  );
}
