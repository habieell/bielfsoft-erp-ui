'use client';

import { PDFViewer } from '@react-pdf/renderer';
import LeavePdfFinal from '@/components/print-out/attendance/leave/LeavePdfFinal';
import { useGetOneLeave } from '@/api/attendance';

export default function LeavePDFPreview({ leaveId }: { leaveId: string }) {
  const {
    leaveOne: data,
    userByEmployee: requester,
    leaveOneLoading: loading,
  } = useGetOneLeave(leaveId);

  if (loading) {
    return <div>Loading PDF...</div>;
  }

  if (!requester || !data) {
    return <div>Data tidak ditemukan</div>;
  }

  return (
    <div style={{ width: '100vw', height: '100vh' }}>
      <PDFViewer width="100%" height="100%">
        <LeavePdfFinal user={requester} leave={data} />
      </PDFViewer>
    </div>
  );
}
