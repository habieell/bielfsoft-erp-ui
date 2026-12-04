'use client';

import { PDFViewer } from '@react-pdf/renderer';
import SummaryMonthConclusion from '@/components/print-out/attendance/present/summaryMonthConclusion';
import { useGetAllAttendance } from '@/api/attendance';
import { useGetCalendarRange } from '@/api/calender';
import { useGetAllUsersMin } from '@/api/employee';
import { useMemo } from 'react';

import type { IAttendance } from '@/types/attendance';
import type { IUser } from '@/types/employee';
import type { IUserSimple } from '@/types/attendance';

interface BulkUserAttendance {
  user: IUserSimple;
  attendance: IAttendance[];
}

interface AttendancePDFPreviewProps {
  from: string;
  to: string;
  userIds: string[];
}

/**
 * 🔥 ADAPTER: IUser → IUserSimple
 */
function mapToUserSimple(user: IUser): IUserSimple {
  return {
    id: user.id,
    auth_id: user.auth.id,
    nip: user.nip,
    first_name: user.first_name,
    last_name: user.last_name,
    position: {
      id: user.position?.id || '',
      name: user.position?.name || '',
    },
    department: {
      id: user.department?.id || '',
      name: user.department?.name || '',
    },
    company: {
      id: user.company?.id || '',
      name: user.company?.name || '',
    },
  };
}

/**
 * 🔥 MERGE USERS + ATTENDANCE
 */
function mergeUsersWithAttendance(
  users: IUser[],
  attendance: IAttendance[],
  selectedIds: string[]
): BulkUserAttendance[] {
  const map = new Map<string, IAttendance[]>();

  // grouping attendance
  attendance.forEach((a) => {
    const userId = a.user.id;

    if (!map.has(userId)) {
      map.set(userId, []);
    }

    map.get(userId)!.push(a);
  });

  // filter berdasarkan userIds
  const filteredUsers = selectedIds.length
    ? users.filter((u) => selectedIds.includes(u.id))
    : users;

  // merge + transform
  return filteredUsers.map((user) => ({
    user: mapToUserSimple(user),
    attendance: map.get(user.id) || [], // ✅ default kosong
  }));
}

export default function SummaryPdfPreview({ from, to, userIds }: AttendancePDFPreviewProps) {
  const { attendance, attendanceLoading } = useGetAllAttendance({
    from,
    to,
  });

  const { calendarDays, calendarLoading } = useGetCalendarRange({
    from,
    to,
  });

  const { user, userLoading } = useGetAllUsersMin();

  /**
   * 🔥 MERGE FINAL DATA
   */
  const mergedUsers = useMemo(() => {
    if (!attendance || !user) return [];

    return mergeUsersWithAttendance(user, attendance, userIds);
  }, [attendance, user, userIds]);

  /**
   * ✅ LOADING STATE
   */
  if (attendanceLoading || calendarLoading || userLoading) {
    return <div>Loading PDF...</div>;
  }

  /**
   * ❌ DATA KOSONG
   */
  if (!attendance || !calendarDays || !user) {
    return <div>Data tidak ditemukan</div>;
  }

  return (
    <div style={{ width: '100vw', height: '100vh' }}>
      <PDFViewer width="100%" height="100%">
        <SummaryMonthConclusion
          users={mergedUsers} // ✅ sudah IUserSimple
          calendarDays={calendarDays}
          from={from}
          to={to}
          selectedUserIds={userIds}
        />
      </PDFViewer>
    </div>
  );
}
