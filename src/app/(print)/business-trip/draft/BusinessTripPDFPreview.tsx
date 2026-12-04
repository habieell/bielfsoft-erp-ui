'use client';

import { PDFViewer } from '@react-pdf/renderer';
import BusinessTripPdfDraft from '@/components/print-out/attendance/business-trip/BusinessTripDraft';
import { useGetContractMeSimply } from '@/api/contract';

export default function PDFPreview() {
  const { contractMe, contractMeLoading, contractMeError } = useGetContractMeSimply();

  if (contractMeLoading) return <div>Loading PDF...</div>;
  if (contractMeError || !contractMe) return <div>Data user tidak ditemukan</div>;

  return (
    <div style={{ width: '100vw', height: '100vh' }}>
      <PDFViewer width="100%" height="100%">
        <BusinessTripPdfDraft contractMe={contractMe} />
      </PDFViewer>
    </div>
  );
}
