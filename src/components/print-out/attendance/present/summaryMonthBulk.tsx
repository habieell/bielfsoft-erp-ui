import React from 'react';
import { Page, Text, View, StyleSheet, Document } from '@react-pdf/renderer';
import type { IUser } from '@/types/employee';
import { IAttendance } from '@/types/attendance';
import { CalendarDay } from '@/types/calendar';
import { parseISO, format } from 'date-fns';
import { id as localeID } from 'date-fns/locale';
import { formatToTimeStringLong } from '@/utils/datetime';

type ExtraStatus =
  | 'WEEKEND'
  | 'INCOMPLETE'
  | 'HOLIDAY'
  | 'HOLIDAY_NATIONAL'
  | 'JOINT_LEAVE'
  | 'PERMIT'
  | 'LEAVE'
  | 'BUSINESS_TRIP';

type StatusKey =
  | 'ON_TIME'
  | 'LATE'
  | 'GO_HOME_EARLY'
  | 'EARLY_LEAVE'
  | 'HOLIDAY_WORK'
  | 'ABSENT'
  | 'UNKNOWN'
  | ExtraStatus;

const statusTone: Record<StatusKey, { label: string; bgColor: string; textColor: string }> = {
  ON_TIME: { label: 'Hadir', bgColor: '#d1fae5', textColor: '#065f46' },
  LATE: { label: 'Terlambat', bgColor: '#fef3c7', textColor: '#78350f' },
  GO_HOME_EARLY: { label: 'Pulang Cepat', bgColor: '#dbeafe', textColor: '#1e3a8a' },
  EARLY_LEAVE: { label: 'Pulang Cepat', bgColor: '#dbeafe', textColor: '#1e3a8a' },
  HOLIDAY_WORK: { label: 'Kerja Libur', bgColor: '#f0fdf4', textColor: '#065f46' },
  ABSENT: { label: 'Mangkir', bgColor: '#fee2e2', textColor: '#b91c1c' },
  WEEKEND: { label: 'Akhir Pekan', bgColor: '#ffe4e6', textColor: '#374151' },
  INCOMPLETE: { label: 'Belum Pulang', bgColor: '#dbeafe', textColor: '#1e3a8a' },
  UNKNOWN: { label: '-', bgColor: '#e5e7eb', textColor: '#374151' },
  HOLIDAY: { label: 'Hari Libur', bgColor: '#f3f4f6', textColor: '#374151' },
  HOLIDAY_NATIONAL: { label: 'Libur Nasional', bgColor: '#fee2e2', textColor: '#991b1b' },
  JOINT_LEAVE: { label: 'Cuti Bersama', bgColor: '#e0f2fe', textColor: '#075985' },
  PERMIT: { label: 'Izin', bgColor: '#fef3c7', textColor: '#78350f' },
  LEAVE: { label: 'Cuti', bgColor: '#ede9fe', textColor: '#5b21b6' },
  BUSINESS_TRIP: { label: 'Dinas Luar', bgColor: '#dbeafe', textColor: '#1e3a8a' },
};

const toStatusKey = (v: string | null | undefined): StatusKey => {
  const raw = String(v ?? 'UNKNOWN').toUpperCase();
  return raw in statusTone ? (raw as StatusKey) : 'UNKNOWN';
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

interface BulkUserAttendance {
  user: IUser;
  attendance: IAttendance[];
}

interface SummaryMonthBulkProps {
  users: BulkUserAttendance[];
  calendarDays: CalendarDay[];
  yearMonth: string;
}

export default function SummaryMonthBulk({
  users,
  calendarDays,
  yearMonth,
}: SummaryMonthBulkProps) {
  const start = parseISO(`${yearMonth}-01`);

  return (
    <Document>
      {users.map(({ user, attendance }) => {
        const attendanceMap = new Map(attendance.map((a) => [a.date.slice(0, 10), a]));

        const rows = calendarDays.map((c, idx) => {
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

              case 'ON_BUSINESS_TRIP':
                statusKey = 'BUSINESS_TRIP';
                break;

              default:
                statusKey = toStatusKey(record.status);
            }
          }

          const duration = record ? computeDurationMinutes(record) : 0;

          return {
            no: idx + 1,
            tanggal: `${c.day_name}, ${format(new Date(c.date), 'd MMMM yyyy', { locale: localeID })}`,
            scanIn: record?.check_in?.taken_at
              ? formatToTimeStringLong(record.check_in.taken_at)
              : '-',
            scanOut: record?.check_out?.taken_at
              ? formatToTimeStringLong(record.check_out.taken_at)
              : '-',
            duration,
            keterangan: statusTone[statusKey].label,
            bgColor: statusTone[statusKey].bgColor,
            textColor: statusTone[statusKey].textColor,
            catatan: record?.note || c.description || '-',
            statusKey,
            isWeekend: c.is_weekend,
          };
        });

        const totalDurasi = rows.reduce((sum, r) => sum + r.duration, 0);
        const totalHadir = rows.filter(
          (r) =>
            r.statusKey === 'ON_TIME' ||
            r.statusKey === 'LATE' ||
            r.statusKey === 'GO_HOME_EARLY' ||
            r.statusKey === 'EARLY_LEAVE' ||
            r.statusKey === 'HOLIDAY_WORK'
        ).length;

        const totalTerlambat = rows.filter((r) => r.statusKey === 'LATE').length;

        const totalMangkir = rows.filter((r) => r.statusKey === 'ABSENT').length;

        const totalIzin = rows.filter((r) => r.statusKey === 'PERMIT').length;

        const totalCuti = rows.filter((r) => r.statusKey === 'LEAVE').length;

        return (
          <Page key={user.id} size="A4" orientation="portrait" style={styles.page} wrap={false}>
            <View style={styles.header} wrap={false}>
              <Text style={styles.title}>
                DATA ABSENSI BULAN {format(start, 'MMMM yyyy', { locale: localeID }).toUpperCase()}
              </Text>

              <View style={styles.identitySummaryRow}>
                {/* IDENTITAS */}
                <View style={styles.identityColumn}>
                  <View style={styles.identityRow}>
                    <Text style={styles.identityLabel}>NAMA</Text>
                    <Text style={styles.identityValue}>
                      : {user.first_name} {user.last_name}
                    </Text>
                  </View>
                  <View style={styles.identityRow}>
                    <Text style={styles.identityLabel}>NIP</Text>
                    <Text style={styles.identityValue}>: {user.nip || '—'}</Text>
                  </View>
                  <View style={styles.identityRow}>
                    <Text style={styles.identityLabel}>Perusahaan</Text>
                    <Text style={styles.identityValue}>: {user.company?.name || '—'}</Text>
                  </View>
                </View>

                {/* SUMMARY */}
                <View style={styles.summaryColumn}>
                  {/* Total header */}
                  <View style={styles.summaryTotalHeader}>
                    <Text style={styles.summaryTotalText}>Ringkasan Kehadiran Bulanan</Text>
                  </View>

                  {/* Kotak Ringkasan */}
                  <View style={styles.summaryHorizontal}>
                    <View style={[styles.summaryBoxHorizontal]}>
                      <Text style={styles.summaryBoxLabel}>Hadir</Text>
                      <Text style={styles.summaryBoxValue}>{totalHadir}</Text>
                    </View>
                    <View style={[styles.summaryBoxHorizontal]}>
                      <Text style={styles.summaryBoxLabel}>Terlambat</Text>
                      <Text style={styles.summaryBoxValue}>{totalTerlambat}</Text>
                    </View>
                    <View style={[styles.summaryBoxHorizontal]}>
                      <Text style={styles.summaryBoxLabel}>Mangkir</Text>
                      <Text style={styles.summaryBoxValue}>{totalMangkir}</Text>
                    </View>
                    <View style={[styles.summaryBoxHorizontal]}>
                      <Text style={styles.summaryBoxLabel}>Izin</Text>
                      <Text style={styles.summaryBoxValue}>{totalIzin}</Text>
                    </View>
                    <View style={[styles.summaryBoxHorizontal]}>
                      <Text style={styles.summaryBoxLabel}>Cuti</Text>
                      <Text style={styles.summaryBoxValue}>{totalCuti}</Text>
                    </View>
                    <View style={[styles.summaryBoxHorizontal]}>
                      <Text style={styles.summaryBoxLabel}>Lama Kerja</Text>
                      <Text style={styles.summaryBoxValue}>{totalDurasi} mnt</Text>
                    </View>
                  </View>
                </View>
              </View>
            </View>

            <View style={styles.table} wrap={false}>
              <View style={styles.rowHeader} wrap={false}>
                <Text style={[styles.headerCell, styles.colNo]}>No</Text>
                <Text style={[styles.headerCell, styles.colTanggal]}>Tanggal</Text>
                <Text style={[styles.headerCell, styles.colScan]}>Masuk</Text>
                <Text style={[styles.headerCell, styles.colScan]}>Pulang</Text>
                <Text style={[styles.headerCell, styles.colDurasi]}>Durasi</Text>
                <Text style={[styles.headerCell, styles.colKet]}>Keterangan</Text>
                <Text style={[styles.headerCell, styles.colNote]}>Catatan</Text>
              </View>

              {rows.map((r) => (
                <View
                  key={r.no}
                  style={[styles.row, r.isWeekend ? styles.weekendRow : {}]}
                  wrap={false}
                >
                  <Text style={[styles.cell, styles.colNo]}>{r.no}</Text>
                  <Text style={[styles.cell, styles.colTanggal]}>{r.tanggal}</Text>
                  <Text style={[styles.cell, styles.colScan]}>{r.scanIn}</Text>
                  <Text style={[styles.cell, styles.colScan]}>{r.scanOut}</Text>
                  <Text style={[styles.cell, styles.colDurasi]}>
                    {r.duration ? `${r.duration} mnt` : '-'}
                  </Text>
                  <Text
                    style={[
                      styles.cell,
                      styles.colKet,
                      { backgroundColor: r.bgColor, color: r.textColor },
                    ]}
                  >
                    {r.keterangan}
                  </Text>
                  <Text style={[styles.cell, styles.colNote]}>
                    {r.catatan && r.catatan.length > 42 ? `${r.catatan.slice(0, 40)}…` : r.catatan}
                  </Text>
                </View>
              ))}
            </View>
            <View style={styles.footerNote} wrap={false}>
              <Text style={styles.footerText}>
                * Baris berwarna merah muda menandakan hari Sabtu / Minggu / Libur Akhir Pekan.
                Dokumen resmi diekspor 1 halaman A4 per karyawan.
              </Text>
            </View>
          </Page>
        );
      })}
    </Document>
  );
}

const styles = StyleSheet.create({
  page: {
    paddingVertical: 16,
    paddingHorizontal: 20,
    fontSize: 7.5,
    fontFamily: 'Helvetica',
  },

  header: {
    marginBottom: 8,
  },

  title: {
    fontSize: 13,
    fontFamily: 'Helvetica-Bold',
    color: '#142333',
    marginBottom: 8,
  },

  identityRow: {
    flexDirection: 'row',
    marginBottom: 2,
  },

  identityLabel: {
    width: 58,
    fontFamily: 'Helvetica-Bold',
    fontSize: 8,
  },

  identityValue: {
    flex: 1,
    fontSize: 8,
  },

  table: {
    width: '100%',
    borderWidth: 1,
    borderColor: '#cbd5e1',
  },

  rowHeader: {
    flexDirection: 'row',
    backgroundColor: '#142333',
  },

  headerCell: {
    color: '#fff',
    paddingVertical: 3.5,
    paddingHorizontal: 3,
    fontFamily: 'Helvetica-Bold',
    fontSize: 7.5,
    textAlign: 'center',
  },

  row: {
    flexDirection: 'row',
  },

  cell: {
    borderWidth: 0.5,
    borderColor: '#e2e8f0',
    paddingVertical: 2.1,
    paddingHorizontal: 3,
    textAlign: 'center',
    fontSize: 7.2,
  },

  colNo: { width: '5%' },
  colTanggal: { width: '24%', textAlign: 'left', paddingLeft: 5 },
  colScan: { width: '10%' },
  colDurasi: { width: '10%' },
  colKet: { width: '15%', fontFamily: 'Helvetica-Bold' },
  colNote: { width: '26%', textAlign: 'left', paddingLeft: 5 },

  weekendRow: {
    backgroundColor: '#ffe4e6',
  },

  summaryTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 16,
  },

  summaryWrapper: {
    flexDirection: 'row',
    marginTop: 16,
  },

  summaryBox: {
    width: '50%',
    borderWidth: 1,
    borderColor: '#d1d5db',
  },

  summaryLeft: {},

  summaryRight: {},

  summaryHeader: {
    backgroundColor: '#111827',
    paddingVertical: 5,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderColor: '#d1d5db',
  },

  summaryHeaderText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 9,
  },

  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderTopWidth: 1,
    borderColor: '#e5e7eb',
  },

  summaryLabel: {
    fontSize: 9,
  },

  summaryValue: {
    fontSize: 9,
    textAlign: 'right',
  },

  footerNote: {
    marginTop: 8,
  },

  footerText: {
    fontSize: 9,
    color: '#6b7280',
  },

  identitySummaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
  },

  identityColumn: {
    flexDirection: 'column',
    paddingTop: 6,
    width: '35%',
  },

  summaryColumn: {
    flexDirection: 'column',
    width: '63%',
  },

  summaryTotalHeader: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 2,
    backgroundColor: '#111827',
    borderRadius: 3,
    paddingVertical: 4,
  },

  summaryTotalText: {
    fontSize: 9,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#fff',
  },

  summaryHorizontal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%', // sisa lebar untuk summary
  },

  summaryBoxHorizontal: {
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    width: '16%', // 6 kotak muat 100%
    paddingVertical: 4,
    paddingHorizontal: 2,
    borderRadius: 3,
    borderWidth: 1,
    borderColor: '#d1d5db',
  },

  summaryBoxLabel: {
    fontSize: 8,
    textAlign: 'center',
  },

  summaryBoxValue: {
    fontSize: 8,
    textAlign: 'center',
    marginTop: 2,
  },
});
