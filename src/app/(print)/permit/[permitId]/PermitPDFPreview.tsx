'use client';

import { PDFViewer } from '@react-pdf/renderer';
import PermitPdfFinal from '@/components/print-out/attendance/permit/PermitPdfFinal';
import { useGetOnePermit } from '@/api/attendance';

export default function PermitPDFPreview({ permitId }: { permitId: string }) {
  const { permitOne: data, permitOneLoading: loading } = useGetOnePermit(permitId);

  if (loading) {
    return <div>Loading PDF...</div>;
  }

  if (!data) {
    return <div>Data tidak ditemukan</div>;
  }

  return (
    <div style={{ width: '100vw', height: '100vh' }}>
      <PDFViewer width="100%" height="100%">
        <PermitPdfFinal permit={data} />
      </PDFViewer>
    </div>
  );
}
