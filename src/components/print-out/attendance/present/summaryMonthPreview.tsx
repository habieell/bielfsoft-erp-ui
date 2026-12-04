'use client';

import React from 'react';
import type { IUser } from '@/types/employee';
import type { IAttendance } from '@/types/attendance';
import type { CalendarDay } from '@/types/calendar';
import { format, parseISO } from 'date-fns';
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

  const inD = new Date(a.check_in.taken_at);
  const outD = new Date(a.check_out.taken_at);
  const diff = outD.getTime() - inD.getTime();
  return diff > 0 ? Math.round(diff / 60000) : 0;
}

interface SummaryMonthUIProps {
  user: IUser;
  attendance: IAttendance[];
  calendarDays: CalendarDay[];
  yearMonth: string;
}

export default function SummaryMonthUI({
  user,
  attendance,
  calendarDays,
  yearMonth,
}: SummaryMonthUIProps) {
  const attendanceMap = new Map(attendance.map((a) => [a.date, a]));
  const start = parseISO(`${yearMonth}-01`);

  const rows = calendarDays.map((c, idx) => {
    const key = c.date.slice(0, 10);
    const record = attendanceMap.get(key);

    let statusKey: StatusKey;
    if (!record) {
      if (!c.is_weekend && c.is_working_day) statusKey = 'ABSENT';
      else statusKey = c.is_national_holiday ? 'HOLIDAY_NATIONAL' : 'WEEKEND';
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
    const scanIn = record?.check_in?.taken_at
      ? formatToTimeStringLong(record.check_in.taken_at)
      : '-';
    const scanOut = record?.check_out?.taken_at
      ? formatToTimeStringLong(record.check_out.taken_at)
      : '-';
    const catatan = record?.note || c.description || '-';

    return {
      no: idx + 1,
      tanggal: `${c.day_name}, ${format(new Date(c.date), 'd MMMM yyyy', { locale: localeID })}`,
      scanIn,
      scanOut,
      duration: duration || '-',
      keterangan: statusTone[statusKey].label,
      bgColor: statusTone[statusKey].bgColor,
      textColor: statusTone[statusKey].textColor,
      catatan,
      isWeekend: c.is_weekend,
      statusKey,
    };
  });

  const totalDurasi = rows.reduce(
    (sum, r) => sum + (typeof r.duration === 'number' ? r.duration : 0),
    0
  );
  const totalHadir = rows.filter((r) =>
    ['ON_TIME', 'LATE', 'EARLY_LEAVE', 'HOLIDAY_WORK'].includes(r.statusKey)
  ).length;
  const totalTerlambat = rows.filter((r) => r.statusKey === 'LATE').length;
  const totalMangkir = rows.filter((r) => r.statusKey === 'ABSENT').length;
  const totalIzin = rows.filter((r) => r.statusKey === 'PERMIT').length;
  const totalCuti = rows.filter((r) => r.statusKey === 'LEAVE').length;

  return (
    <div className="p-6 font-sans text-xs">
      <h1 className="mb-4 text-lg font-bold">
        DATA ABSENSI BULAN {format(start, 'MMMM yyyy', { locale: localeID }).toUpperCase()}
      </h1>

      {/* Identitas */}
      <div className="mb-4 flex gap-2">
        <span className="w-16 font-bold">NAMA</span>
        <span>
          : {user.first_name} {user.last_name}
        </span>
      </div>
      <div className="mb-4 flex gap-2">
        <span className="w-16 font-bold">NIP</span>
        <span>: {user.nip || '—'}</span>
      </div>

      {/* Table */}
      <div className="border border-gray-300">
        <div className="flex bg-gray-900 text-center font-bold text-white">
          <div className="w-[6%] border-r border-gray-300 p-1">No</div>
          <div className="w-[25%] border-r border-gray-300 p-1">Tanggal</div>
          <div className="w-[10%] border-r border-gray-300 p-1">Masuk</div>
          <div className="w-[10%] border-r border-gray-300 p-1">Pulang</div>
          <div className="w-[10%] border-r border-gray-300 p-1">Durasi</div>
          <div className="w-[16%] border-r border-gray-300 p-1">Keterangan</div>
          <div className="w-[33%] p-1">Catatan</div>
        </div>

        {rows.map((r) => (
          <div
            key={r.no}
            className={`flex border-t border-gray-200 text-center ${
              r.isWeekend ? 'bg-pink-100' : ''
            }`}
          >
            <div className="w-[6%] border-r border-gray-200 p-1">{r.no}</div>
            <div className="w-[25%] border-r border-gray-200 p-1">{r.tanggal}</div>
            <div className="w-[10%] border-r border-gray-200 p-1">{r.scanIn}</div>
            <div className="w-[10%] border-r border-gray-200 p-1">{r.scanOut}</div>
            <div className="w-[10%] border-r border-gray-200 p-1">{r.duration}</div>
            <div
              className="w-[16%] border-r border-gray-200 p-1"
              style={{ backgroundColor: r.bgColor, color: r.textColor }}
            >
              {r.keterangan}
            </div>
            <div className="w-[33%] p-1">{r.catatan}</div>
          </div>
        ))}
      </div>

      {/* Ringkasan */}
      <h2 className="mt-6 mb-2 text-sm font-bold">Ringkasan Bulanan</h2>
      <div className="flex gap-4">
        <div className="w-1/2 border border-gray-300">
          <div className="bg-gray-900 p-1 text-xs font-bold text-white">
            Ringkasan Bulanan (Kehadiran)
          </div>
          <div className="flex justify-between border-t border-gray-200 p-1">
            <span>Total Hadir (Tepat Waktu)</span>
            <span>{totalHadir} hari</span>
          </div>
          <div className="flex justify-between border-t border-gray-200 p-1">
            <span>Total Terlambat</span>
            <span>{totalTerlambat} hari</span>
          </div>
          <div className="flex justify-between border-t border-gray-200 p-1">
            <span>Total Mangkir</span>
            <span>{totalMangkir} hari</span>
          </div>
        </div>

        <div className="w-1/2 border border-gray-300">
          <div className="bg-gray-900 p-1 text-xs font-bold text-white">
            Ringkasan Bulanan (Perizinan)
          </div>
          <div className="flex justify-between border-t border-gray-200 p-1">
            <span>Total Izin</span>
            <span>{totalIzin} hari</span>
          </div>
          <div className="flex justify-between border-t border-gray-200 p-1">
            <span>Total Cuti</span>
            <span>{totalCuti} hari</span>
          </div>
          <div className="flex justify-between border-t border-gray-200 p-1">
            <span>Total Durasi Hadir</span>
            <span>{totalDurasi} menit</span>
          </div>
        </div>
      </div>

      <p className="mt-2 text-[10px] text-gray-500">
        * Baris berwarna merah muda menandakan hari Minggu / Libur Akhir Pekan.
      </p>
    </div>
  );
}
