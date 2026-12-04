'use client';

import { PDFViewer } from '@react-pdf/renderer';
import EmployeeProfilePDF from '@/components/print-out/pusat-data/EmployeeProfile';
import { useGetUserById } from '@/api/employee';

export default function PDFPreview({ userId }: { userId: string }) {
  const { user, userLoading, userError } = useGetUserById(userId);

  if (userLoading) {
    return <div>Loading PDF...</div>;
  }

  if (userError || !user) {
    return <div>Data karyawan tidak ditemukan</div>;
  }

  return (
    <div style={{ width: '100vw', height: '100vh' }}>
      <PDFViewer width="100%" height="100%">
        <EmployeeProfilePDF user={user} />
      </PDFViewer>
    </div>
  );
}
