'use client';

import { PDFViewer } from '@react-pdf/renderer';
import BusinessPdfFinalFinance from '@/components/print-out/attendance/business-trip/BusinessTripFinalFinance';
import { useGetOneBusinessTripFinance } from '@/api/attendance';

export default function PermitPDFPreview({ tripId }: { tripId: string }) {
  const {
    businessTripOne: data,
    userByEmployee: requester,
    businessTripOneLoading: loading,
  } = useGetOneBusinessTripFinance(tripId);

  if (loading) {
    return <div>Loading PDF...</div>;
  }

  if (!requester || !data) {
    return <div>Data tidak ditemukan</div>;
  }

  return (
    <div style={{ width: '100vw', height: '100vh' }}>
      <PDFViewer width="100%" height="100%">
        <BusinessPdfFinalFinance user={requester} businessTrip={data} />
      </PDFViewer>
    </div>
  );
}
