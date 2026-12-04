'use client';

import { PDFViewer } from '@react-pdf/renderer';
import BusinessPdfFinal from '@/components/print-out/attendance/business-trip/BusinessTripFinal';
import { useGetOneBusinessTripHr } from '@/api/attendance';

export default function PermitPDFPreview({ tripId }: { tripId: string }) {
  const {
    businessTripOne: data,
    userByEmployee: requester,
    businessTripOneLoading: loading,
  } = useGetOneBusinessTripHr(tripId);

  if (loading || !data || !requester) {
    return <div>Loading PDF...</div>;
  }

  return (
    <div style={{ width: '100vw', height: '100vh' }}>
      <PDFViewer width="100%" height="100%">
        <BusinessPdfFinal user={requester} businessTrip={data} />
      </PDFViewer>
    </div>
  );
}
