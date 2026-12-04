import React from 'react';
import { Page, Text, View, StyleSheet, Document } from '@react-pdf/renderer';
import { IAttendance, IUserSimple } from '@/types/attendance';
import { CalendarDay } from '@/types/calendar';
import { formatDateLong } from '@/utils/datetime';

type StatusKey =
  | 'ON_TIME'
  | 'LATE'
  | 'GO_HOME_EARLY'
  | 'EARLY_LEAVE'
  | 'HOLIDAY_WORK'
  | 'ABSENT'
  | 'UNKNOWN'
  | 'WEEKEND'
  | 'HOLIDAY'
  | 'HOLIDAY_NATIONAL'
  | 'JOINT_LEAVE'
  | 'PERMIT'
  | 'LEAVE';

const toStatusKey = (v: string | null | undefined): StatusKey => {
  const raw = String(v ?? 'UNKNOWN').toUpperCase();
  return raw as StatusKey;
};

function computeDurationMinutes(a: IAttendance): number {
  if (!a.check_in?.taken_at || !a.check_out?.taken_at) return 0;

  const diff = new Date(a.check_out.taken_at).getTime() - new Date(a.check_in.taken_at).getTime();

  return diff > 0 ? Math.round(diff / 60000) : 0;
}

function getCalendarStatus(day: CalendarDay): StatusKey {
  if (day.is_weekend) return 'WEEKEND';

  if (!day.is_working_day) {
    if (day.is_national_holiday) return 'HOLIDAY_NATIONAL';
    if (day.is_joint_leave) return 'JOINT_LEAVE';
    if (day.is_holiday) return 'HOLIDAY';
  }

  return 'UNKNOWN';
}

function formatMinutesToHours(minutes: number) {
  if (!minutes) return '-';

  const h = Math.floor(minutes / 60);
  const m = minutes % 60;

  if (h && m) return `${h}j ${m}m`;
  if (h) return `${h}j`;
  return `${m}m`;
}

interface BulkUserAttendance {
  user: IUserSimple;
  attendance: IAttendance[];
}

interface SummaryMonthProps {
  users: BulkUserAttendance[];
  calendarDays: CalendarDay[];
  from?: string;
  to?: string;
  selectedUserIds?: string[];
}

/**
 * 🔥 GROUP BY COMPANY
 */
function groupByCompany(users: BulkUserAttendance[]) {
  const map = new Map<
    string,
    {
      companyName: string;
      users: BulkUserAttendance[];
    }
  >();

  users.forEach((u) => {
    const companyId = u.user.company?.id || 'unknown';
    const companyName = u.user.company?.name || 'No Company';

    if (!map.has(companyId)) {
      map.set(companyId, {
        companyName,
        users: [],
      });
    }

    map.get(companyId)!.users.push(u);
  });

  return Array.from(map.values());
}

export default function SummaryMonthConclusion({
  users,
  calendarDays,
  from,
  to,
  selectedUserIds = [],
}: SummaryMonthProps) {
  const filteredUsers = selectedUserIds.length
    ? users.filter((u) => selectedUserIds.includes(u.user.id))
    : users;

  const grouped = groupByCompany(filteredUsers);

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>REKAP ABSENSI KARYAWAN</Text>

        <Text style={styles.period}>
          PERIODE : {formatDateLong(from)} - {formatDateLong(to)}
        </Text>

        {grouped.map((group, groupIndex) => {
          const summaryRows = group.users.map((u, idx) => {
            const attendanceMap = new Map(u.attendance.map((a) => [a.date.slice(0, 10), a]));

            let hadir = 0;
            let terlambat = 0;
            let mangkir = 0;
            let izin = 0;
            let cuti = 0;
            let totalDurasi = 0;

            calendarDays.forEach((c) => {
              const record = attendanceMap.get(c.date.slice(0, 10));

              let statusKey: StatusKey;

              if (!record) {
                if (!c.is_weekend && c.is_working_day) {
                  statusKey = 'ABSENT';
                } else {
                  statusKey = getCalendarStatus(c);
                }
              } else {
                switch (record.day_status) {
                  case 'ON_PERMIT':
                    statusKey = 'PERMIT';
                    break;
                  case 'ON_LEAVE':
                    statusKey = 'LEAVE';
                    break;
                  default:
                    statusKey = toStatusKey(record.status);
                }

                totalDurasi += computeDurationMinutes(record);
              }

              if (
                statusKey === 'ON_TIME' ||
                statusKey === 'GO_HOME_EARLY' ||
                statusKey === 'EARLY_LEAVE' ||
                statusKey === 'HOLIDAY_WORK'
              )
                hadir++;

              if (statusKey === 'LATE') {
                hadir++;
                terlambat++;
              }

              if (statusKey === 'ABSENT') mangkir++;
              if (statusKey === 'PERMIT') izin++;
              if (statusKey === 'LEAVE') cuti++;
            });

            return {
              no: idx + 1,
              nama: `${u.user.first_name} ${u.user.last_name}`,
              hadir,
              terlambat,
              mangkir,
              izin,
              cuti,
              durasi: totalDurasi,
            };
          });

          return (
            <View key={groupIndex} style={{ marginBottom: 20 }}>
              {/* 🔥 COMPANY NAME */}
              <Text style={styles.companyTitle}>Perusahaan : {group.companyName}</Text>

              <View style={styles.table}>
                <View style={styles.rowHeader}>
                  <Text style={[styles.headerCell, styles.colNo]}>No</Text>
                  <Text style={[styles.headerCell, styles.colNama]}>Nama</Text>
                  <Text style={[styles.headerCell, styles.col]}>Hadir</Text>
                  <Text style={[styles.headerCell, styles.col]}>Terlambat</Text>
                  <Text style={[styles.headerCell, styles.col]}>Mangkir</Text>
                  <Text style={[styles.headerCell, styles.col]}>Izin</Text>
                  <Text style={[styles.headerCell, styles.col]}>Cuti</Text>
                  <Text style={[styles.headerCell, styles.col]}>Lama Kerja</Text>
                </View>

                {summaryRows.map((r) => (
                  <View key={r.no} style={styles.row} wrap={false}>
                    <Text style={[styles.col, styles.colNo]}>{r.no}</Text>
                    <Text style={styles.colNama}>{r.nama}</Text>
                    <Text style={styles.col}>{r.hadir}</Text>
                    <Text style={styles.col}>{r.terlambat}</Text>
                    <Text style={styles.col}>{r.mangkir}</Text>
                    <Text style={styles.col}>{r.izin}</Text>
                    <Text style={styles.col}>{r.cuti}</Text>
                    <Text style={styles.col}>{formatMinutesToHours(r.durasi)}</Text>
                  </View>
                ))}
              </View>
            </View>
          );
        })}
      </Page>
    </Document>
  );
}

const styles = StyleSheet.create({
  page: {
    padding: 24,
    fontSize: 9,
  },

  title: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
  },

  period: {
    marginBottom: 10,
  },

  companyTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 6,
    marginTop: 10,
  },

  table: {
    width: '100%',
    borderWidth: 1,
    borderColor: '#d1d5db',
  },

  rowHeader: {
    flexDirection: 'row',
    backgroundColor: '#111827',
  },

  headerCell: {
    color: '#fff',
    padding: 5,
    fontWeight: 'bold',
    textAlign: 'center',
    borderWidth: 1,
    borderColor: '#374151',
  },

  row: {
    flexDirection: 'row',
  },

  colNo: {
    width: '5%',
    textAlign: 'center',
    borderWidth: 1,
    padding: 4,
  },

  colNama: {
    width: '35%',
    borderWidth: 1,
    padding: 4,
  },

  col: {
    width: '10%',
    borderWidth: 1,
    padding: 4,
    textAlign: 'center',
  },
});
