'use client';

import { PDFViewer } from '@react-pdf/renderer';
import SummaryMonth from '@/components/print-out/attendance/present/summaryMonth';
import { useGetOneUser } from '@/api/employee';
import { useGetAllAttendance } from '@/api/attendance';
import { useGetCalendarRange } from '@/api/calender';
import { parseISO, startOfMonth, endOfMonth, format } from 'date-fns';

interface AttendancePDFPreviewProps {
  employeeId: string;
  yearMonth: string;
}

export default function PermitPDFPreview({ employeeId, yearMonth }: AttendancePDFPreviewProps) {
  const { user, userLoading } = useGetOneUser(employeeId);
  const base = parseISO(`${yearMonth}-01`);
  const from = format(startOfMonth(base), 'yyyy-MM-dd');
  const to = format(endOfMonth(base), 'yyyy-MM-dd');

  const { attendance, attendanceLoading } = useGetAllAttendance({
    employeeId,
    from,
    to,
  });

  const { calendarDays, calendarLoading } = useGetCalendarRange({
    from,
    to,
  });

  if (attendanceLoading || userLoading || calendarLoading) {
    return <div>Loading PDF...</div>;
  }

  if (!user || !attendance || !calendarDays) {
    return <div>Data tidak ditemukan</div>;
  }

  return (
    <div style={{ width: '100vw', height: '100vh' }}>
      <PDFViewer width="100%" height="100%">
        <SummaryMonth
          user={user}
          attendance={attendance}
          yearMonth={yearMonth}
          calendarDays={calendarDays}
        />
      </PDFViewer>
    </div>
  );
}
