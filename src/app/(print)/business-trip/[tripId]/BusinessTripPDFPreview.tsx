'use client';

import { PDFViewer } from '@react-pdf/renderer';
import BusinessPdfFinal from '@/components/print-out/attendance/business-trip/BusinessTripFinal';
import { useGetOneBusinessTrip } from '@/api/attendance';

export default function PermitPDFPreview({ tripId }: { tripId: string }) {
  const {
    businessTripOne: data,
    userByEmployee: requester,
    businessTripOneLoading: loading,
  } = useGetOneBusinessTrip(tripId);

  if (loading) {
    return <div>Loading PDF...</div>;
  }

  if (!requester || !data) {
    return <div>Data tidak ditemukan</div>;
  }

  return (
    <div style={{ width: '100vw', height: '100vh' }}>
      <PDFViewer width="100%" height="100%">
        <BusinessPdfFinal user={requester} businessTrip={data} />
      </PDFViewer>
    </div>
  );
}
