'use client';

import { PDFViewer } from '@react-pdf/renderer';
import PermitPdfDraft from '@/components/print-out/attendance/permit/PermitPdfDraft';
import { useGetMe } from '@/api/employee';

export default function PermitPDFPreview() {
  const { me, meLoading, meError } = useGetMe();

  if (meLoading) return <div>Loading PDF...</div>;
  if (meError || !me) return <div>Data user tidak ditemukan</div>;

  return (
    <div style={{ width: '100vw', height: '100vh' }}>
      <PDFViewer width="100%" height="100%">
        <PermitPdfDraft user={me} />
      </PDFViewer>
    </div>
  );
}
