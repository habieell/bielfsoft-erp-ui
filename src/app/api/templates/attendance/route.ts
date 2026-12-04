import * as XLSX from 'xlsx';
import axios from 'axios';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { fmtLocalDateDDMMYYYY, fmtLocalTimeHHmmss } from '@/utils/datetime';
import {
  absenExcelTemplate,
  summaryExcelTemplate,
} from '@/components/templates/absenTemplate.schema';

import { getAllUsers, getAllAttendance, getAllLeave, getAllPermit } from './attendance.service';

import { IUser } from '@/types/employee';
import { IAttendance } from '@/types/attendance';

/* ================= CONFIG ================= */

const API_BASE_URL = process.env.NEXT_PUBLIC_HOST_API!;

const mapLink = (lat?: string | null, lng?: string | null) => {
  if (!lat || !lng) return { v: '—' };

  return {
    f: `HYPERLINK("https://www.google.com/maps?q=${lat},${lng}")`,
  };
};

/* ================= AUTH (BFF) ================= */

async function getServerAccessToken(): Promise<string> {
  const cookieStore = await cookies();
  const refreshToken = cookieStore.get('refresh_token')?.value;

  if (!refreshToken) {
    throw new Error('UNAUTHORIZED');
  }

  const { data } = await axios.post(
    `${API_BASE_URL}/v1/auth/refresh`,
    {},
    {
      headers: {
        Cookie: `refresh_token=${refreshToken}`,
      },
    }
  );

  const accessToken = data?.data?.access_token;

  if (!accessToken) {
    throw new Error('UNAUTHORIZED');
  }

  return accessToken;
}

/* ================= UTILS ================= */

const isWeekday = (dateStr: string) => {
  const d = new Date(dateStr);
  const day = d.getDay();
  return day !== 0 && day !== 6;
};

const getDateRange = (from: string, to: string) => {
  const dates: string[] = [];
  let cur = new Date(from);
  const end = new Date(to);

  while (cur <= end) {
    dates.push(cur.toISOString().slice(0, 10));
    cur.setDate(cur.getDate() + 1);
  }

  return dates;
};

/* =============================
   GET /api/templates/attendance
============================= */

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const from = searchParams.get('from');
    const to = searchParams.get('to');

    if (!from || !to) {
      return NextResponse.json({ message: 'Parameter from & to wajib diisi' }, { status: 400 });
    }

    /* ===== SERVER AUTH ===== */
    const accessToken = await getServerAccessToken();

    /* ================= FETCH DATA ================= */

    const [users, attendance, leaves, permits] = await Promise.all([
      getAllUsers(accessToken),
      getAllAttendance(accessToken, { from, to }),
      getAllLeave(accessToken, { from, to }),
      getAllPermit(accessToken),
    ]);

    /* ================= MAP USER ================= */

    const userMap = new Map<string, IUser>();
    users.forEach((u) => userMap.set(u.id, u));

    /* =====================================================
       SHEET 1 — ABSENSI (GROUP BY USER)
    ====================================================== */

    const absenHeaders = absenExcelTemplate.map((c) => c.label);

    // group attendance by user_id
    const attendanceByUser = new Map<string, IAttendance[]>();

    attendance.forEach((a) => {
      const userId = a.user.id;
      if (!attendanceByUser.has(userId)) {
        attendanceByUser.set(userId, []);
      }
      attendanceByUser.get(userId)!.push(a);
    });

    const absenRows: any[] = [];

    // loop USER → loop ABSENSI USER
    users.forEach((u) => {
      const userAttendances = attendanceByUser.get(u.id) ?? [];

      if (userAttendances.length === 0) return;

      // sort absensi user by date (optional tapi rapi)
      userAttendances.sort((a, b) => a.date.localeCompare(b.date));

      userAttendances.forEach((a) => {
        absenRows.push([
          `${u.first_name ?? ''} ${u.last_name ?? ''}`,
          u.nip ?? '',
          u.company?.name ?? '',
          u.office?.name ?? '',
          u.department?.name ?? '',
          u.position?.name ?? '',
          fmtLocalDateDDMMYYYY(a.date),
          fmtLocalTimeHHmmss(a.check_in?.taken_at),
          mapLink(a.check_in?.latitude, a.check_in?.longitude),
          fmtLocalTimeHHmmss(a.check_out?.taken_at),
          mapLink(a.check_out?.latitude, a.check_out?.longitude),
          a.note ?? '',
          a.status ?? '',
          a.day_status ?? '',
        ]);
      });
    });

    const absenSheet = XLSX.utils.aoa_to_sheet([absenHeaders, ...absenRows]);

    /* =====================================================
       SHEET 2 — SUMMARY
    ====================================================== */

    const summaryMap = new Map<
      string,
      {
        user: IUser;
        hadirDates: Set<string>;
        terlambat: number;
        izin: number;
        cuti: number;
        mangkir: number;
        durasi: number;
      }
    >();

    users.forEach((u) => {
      summaryMap.set(u.id, {
        user: u,
        hadirDates: new Set(),
        terlambat: 0,
        izin: 0,
        cuti: 0,
        mangkir: 0,
        durasi: 0,
      });
    });

    attendance.forEach((a) => {
      const s = summaryMap.get(a.user.id);
      if (!s) return;

      s.hadirDates.add(a.date);
      if (a.status === 'LATE') s.terlambat++;
      if (a.work_minutes) s.durasi += a.work_minutes;
    });

    leaves.forEach((l) => {
      const s = summaryMap.get(l.requester_id);
      if (s) s.cuti++;
    });

    permits.forEach((p) => {
      const s = summaryMap.get(p.requester_id);
      if (s) s.izin++;
    });

    const weekdays = getDateRange(from, to).filter(isWeekday);

    summaryMap.forEach((s) => {
      weekdays.forEach((d) => {
        if (!s.hadirDates.has(d)) s.mangkir++;
      });
    });

    const summaryHeaders = summaryExcelTemplate.map((c) => c.label);

    const summaryRows = Array.from(summaryMap.values()).map((s) => {
      const u = s.user;
      return [
        `${u.first_name ?? ''} ${u.last_name ?? ''}`,
        u.nip ?? '',
        u.company?.name ?? '',
        u.office?.name ?? '',
        u.department?.name ?? '',
        u.position?.name ?? '',
        s.hadirDates.size,
        s.terlambat,
        s.mangkir,
        s.izin,
        s.cuti,
        s.durasi,
      ];
    });

    const summarySheet = XLSX.utils.aoa_to_sheet([summaryHeaders, ...summaryRows]);

    /* ================= WORKBOOK ================= */

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, absenSheet, 'Absensi');
    XLSX.utils.book_append_sheet(workbook, summarySheet, 'Summary');

    const buffer = XLSX.write(workbook, {
      type: 'buffer',
      bookType: 'xlsx',
    });

    return new NextResponse(buffer, {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename=absensi-${from}-to-${to}.xlsx`,
      },
    });
  } catch (err: any) {
    if (err.message === 'UNAUTHORIZED') {
      return NextResponse.json({ message: 'Session expired' }, { status: 401 });
    }

    console.error(err);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}
