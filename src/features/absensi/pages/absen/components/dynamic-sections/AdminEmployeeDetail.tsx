'use client';
import React, { useMemo, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card } from '@/components/ui/card';
import MonthPicker from '../helper/MonthPicker';
import { Button } from '@/components/ui/button';
import {
  FileArchive,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
  CalendarDays,
  Clock,
  ExternalLink,
  Loader2,
  Download,
  MapPin,
} from 'lucide-react';
import PreviewPhoto from '@/components/ui/preview-photo';
import Avatar from '@/components/ui/Avatar';
import type { CalendarDay } from '@/types/calendar';
import { IAttendance } from '@/types/attendance';
import { formatToTimeStringLong, formatDateLong } from '@/utils/datetime';
import { AttendancePdf } from '@/api/custom-hook-pdf';
import { pdf } from '@react-pdf/renderer';
import { useAlert } from '@/components/providers/alert-dialog-global';

import { reverseGeocode } from '@/lib/reverseGeo';
import { encodeId } from '@/utils/encode';
import { format, parseISO, addMonths, subMonths } from 'date-fns';
import { paths } from '@/routes/paths';
import { cdnUrl } from '@/utils/cdn';

//API
import { useGetOneUser } from '@/api/employee';
import { useGetAllAttendance } from '@/api/attendance';
import { useGetCalendarRange } from '@/api/calender';

import SummaryMonth from '@/components/print-out/attendance/present/summaryMonth';

interface Props {
  employeeId: string;
}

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
  | 'GO_HOME_EARLY'
  | 'EARLY_LEAVE'
  | 'HOLIDAY_WORK'
  | 'ABSENT'
  | 'UNKNOWN'
  | ExtraStatus;

//================================================================================================================================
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

//================================================================================================================================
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

//================================================================================================================================
export default function AdminEmployeeDetail({ employeeId }: Props) {
  const router = useRouter();
  const alert = useAlert();

  const [filterMonth, setFilterMonth] = useState(format(new Date(), 'yyyy-MM'));
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [locations, setLocations] = useState<Record<string, string>>({});

  //=============================================================================================================================

  //* ===== MONTH ===== */
  //===============================================================================================================================
  const getFromTo = (ym: string) => {
    const [y, m] = ym.split('-').map(Number);
    const from = `${ym}-01`;
    const lastDay = new Date(y, m, 0).getDate();
    const to = `${ym}-${String(lastDay).padStart(2, '0')}`;
    return { from, to };
  };
  const range = useMemo(() => {
    if (!filterMonth) return { from: '', to: '' };
    return getFromTo(filterMonth);
  }, [filterMonth]);
  //GET DATA
  //===============================================================================================================================
  const { user, userLoading } = useGetOneUser(employeeId);
  const { attendance, attendanceLoading } = useGetAllAttendance({
    employeeId,
    from: range.from,
    to: range.to,
  });

  const { calendarDays, calendarLoading } = useGetCalendarRange({
    from: range.from,
    to: range.to,
  });

  const attendanceMap = useMemo(() => {
    const map = new Map();
    for (const a of attendance) {
      map.set(a.date, a);
    }
    return map;
  }, [attendance]);

  //attendance
  //===============================================================================================================================
  function getCalendarStatus(day: CalendarDay): StatusKey {
    if (day.is_weekend) return 'WEEKEND';

    if (!day.is_working_day) {
      if (day.is_national_holiday) return 'HOLIDAY_NATIONAL';
      if (day.is_joint_leave) return 'JOINT_LEAVE';
      if (day.is_holiday) return 'HOLIDAY';
    }

    return 'UNKNOWN';
  }

  const rows = useMemo(() => {
    return calendarDays.map((c, idx) => {
      const key = c.date.slice(0, 10);
      const record = attendanceMap.get(key);

      let locationLabel = '—';
      let lat: number | null = null;
      let lng: number | null = null;
      let mapsUrl: string | null = null;

      if (record) {
        const latRaw = record.check_in?.latitude;
        const lngRaw = record.check_in?.longitude;

        if (latRaw != null && lngRaw != null) {
          const lt = Number(latRaw);
          const lg = Number(lngRaw);

          if (isFinite(lt) && isFinite(lg)) {
            lat = lt;
            lng = lg;
            mapsUrl = `https://www.google.com/maps?q=${lt},${lg}`;
            locationLabel = `Lat ${lt.toFixed(5)}, Lng ${lg.toFixed(5)}`;
          }
        }
      }

      let statusKey: StatusKey;

      if (!record) {
        statusKey = !c.is_weekend && c.is_working_day ? 'ABSENT' : getCalendarStatus(c);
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
        id: record?.id,
        no: idx + 1,
        tanggal: `${c.day_name}, ${formatDateLong(c.date)}`,
        scanIn: record?.check_in?.taken_at ? formatToTimeStringLong(record.check_in.taken_at) : '-',
        scanOut: record?.check_out?.taken_at
          ? formatToTimeStringLong(record.check_out.taken_at)
          : '-',
        duration,
        keterangan: statusTone[statusKey].label,
        bgColor: statusTone[statusKey].bgColor,
        textColor: statusTone[statusKey].textColor,
        catatan: record?.note || c.description || '-',
        statusKey,

        locationLabel,
        lat,
        lng,
        mapsUrl,
      };
    });
  }, [calendarDays, attendanceMap]);

  const totalDurasi = rows.reduce(
    (sum, r) => sum + (typeof r.duration === 'number' ? r.duration : 0),
    0
  );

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
  const monthLabel = useMemo(() => {
    if (!filterMonth) return '-';

    const [y, m] = filterMonth.split('-').map(Number);
    const date = new Date(y, m - 1);

    return format(date, 'MMMM yyyy');
  }, [filterMonth]);
  //================================================================================================================================
  //================================================================================================================================
  // LOCATION DATA
  useEffect(() => {
    if (!rows.length) {
      setLocations((prev) => {
        if (Object.keys(prev).length === 0) return prev;
        return {};
      });
      return;
    }

    let cancelled = false;
    const coordCache = new Map<string, string>();

    const run = async () => {
      const map: Record<string, string> = {};

      for (const r of rows) {
        const idKey = String(r.id ?? r.no);
        map[idKey] = r.lat != null && r.lng != null ? 'Mencari lokasi…' : '—';
      }

      setLocations((prev) => {
        if (JSON.stringify(prev) === JSON.stringify(map)) return prev;
        return map;
      });

      for (const r of rows) {
        if (cancelled) return;

        const idKey = String(r.id ?? r.no);
        if (r.lat == null || r.lng == null) continue;

        const cacheKey = `${r.lat.toFixed(6)},${r.lng.toFixed(6)}`;

        try {
          if (coordCache.has(cacheKey)) {
            map[idKey] = coordCache.get(cacheKey)!;
          } else {
            const addr = await reverseGeocode(r.lat, r.lng);
            coordCache.set(cacheKey, addr);
            map[idKey] = addr;
          }

          if (!cancelled) {
            setLocations((prev) => {
              if (JSON.stringify(prev) === JSON.stringify(map)) return prev;
              return { ...map };
            });
          }
        } catch {
          map[idKey] = 'Lokasi tidak diketahui';
        }
      }
    };

    run();

    return () => {
      cancelled = true;
    };
  }, [rows]);

  //================================================================================================================================

  if (attendanceLoading || userLoading || calendarLoading) {
    return <div>Loading...</div>;
  }

  if (!user || !attendance || !calendarDays) {
    return <div>Data tidak ditemukan</div>;
  }

  //================================================================================================================================
  const handleDownloadPdf = async () => {
    try {
      setPdfLoading(true);

      const data = await AttendancePdf({
        from: range.from,
        to: range.to,
        employeeId: employeeId,
      });

      const blob = await pdf(
        <SummaryMonth
          user={user}
          attendance={data.attendance}
          calendarDays={data.calendarDays}
          yearMonth={filterMonth}
        />
      ).toBlob();

      const url = URL.createObjectURL(blob);

      const link = document.createElement('a');
      link.href = url;
      link.download = `absensi-${user.nip}-${filterMonth}.pdf`;
      link.click();

      URL.revokeObjectURL(url);

      alert.success('PDF berhasil di download');
    } catch {
      alert.error('Gagal menyiapkan PDF');
    } finally {
      setPdfLoading(false);
    }
  };

  return (
    <div className="container max-w-screen-2xl space-y-5">
      {/* Header */}
      <div className="print-hidden">
        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <div className="min-w-0">
            <h2 className="text-xl leading-tight font-semibold text-black md:text-2xl">
              Riwayat Absensi Karyawan
            </h2>
            <p className="mt-1 text-sm text-gray-700">
              Menampilkan seluruh tanggal dalam 1 bulan. Hari kerja tanpa absensi akan ditandai{' '}
              <span className="font-semibold text-black">Mangkir</span>.
            </p>
          </div>

          {/* Toolbar desktop/tablet */}
          <div className="hidden flex-wrap items-center justify-end gap-2 md:flex">
            <Button
              variant="outline-general"
              onClick={() =>
                setFilterMonth(format(subMonths(parseISO(`${filterMonth}-01`), 1), 'yyyy-MM'))
              }
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <MonthPicker ym={filterMonth} onChange={setFilterMonth} />
            <Button
              variant="outline-general"
              onClick={() =>
                setFilterMonth(format(addMonths(parseISO(`${filterMonth}-01`), 1), 'yyyy-MM'))
              }
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
            {/* ------------------------------------------------------------------------------------------------------------------------ */}
            <Button asChild variant="black" className="hidden h-10 md:inline-flex">
              <a
                href={`/attendance/${encodeId(employeeId)}?yearMonth=${filterMonth}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <FileArchive className="mr-2 h-4 w-4" />
                Lihat Rekap
              </a>
            </Button>
            <Button
              variant="outline-general"
              disabled={pdfLoading}
              onClick={handleDownloadPdf}
              className="h-11 justify-center"
            >
              {pdfLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Menyiapkan PDF...
                </>
              ) : (
                <>
                  <Download className="mr-2 h-4 w-4" />
                  Download
                </>
              )}
            </Button>

            <Button
              variant="black"
              onClick={() => router.push(`${paths.absensi.root}`)}
              className="rounded-full px-4"
            >
              <ArrowLeft className="h-4 w-4" />
              Kembali
            </Button>
          </div>
        </div>

        {/* Toolbar mobile */}
        <div className="mt-3 space-y-2 md:hidden">
          <Card className="bg-light-theme border border-gray-300 p-3 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <Button
                variant="outline-general"
                onClick={() =>
                  setFilterMonth(format(subMonths(parseISO(`${filterMonth}-01`), 1), 'yyyy-MM'))
                }
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <MonthPicker ym={filterMonth} onChange={setFilterMonth} />
              <Button
                variant="outline-general"
                onClick={() =>
                  setFilterMonth(format(addMonths(parseISO(`${filterMonth}-01`), 1), 'yyyy-MM'))
                }
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </Card>
          <div className="flex gap-2">
            <Button
              variant="outline-general"
              onClick={() => router.push(`${paths.absensi.root}`)}
              className="h-11 px-4"
            >
              <ArrowLeft className="h-4 w-4" />
              Kembali
            </Button>
            <Button
              variant="black"
              disabled={pdfLoading}
              onClick={handleDownloadPdf}
              className="h-11 justify-center"
            >
              {pdfLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Menyiapkan PDF...
                </>
              ) : (
                <>
                  <Download className="mr-2 h-4 w-4" />
                  Download
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      <Card className="border border-gray-300 p-4 shadow-sm md:p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <Avatar
              src={cdnUrl(user?.photo_url || '/images/avatar.svg')}
              alt={user?.first_name + ' ' + user?.last_name}
              size={72}
              className="cursor-pointer transition hover:scale-105"
              onClick={() => setPhotoModalOpen(true)}
            />

            <PreviewPhoto
              isOpen={photoModalOpen}
              onClose={() => setPhotoModalOpen(false)}
              src={user?.photo_url ? cdnUrl(user.photo_url) : '/images/avatar.svg'}
              alt={user?.first_name + ' ' + user?.last_name}
            />

            <div className="min-w-0">
              <div className="truncate text-base font-semibold text-black">
                {user?.first_name} {user?.last_name}
              </div>
              <div className="text-xs text-gray-700">
                NIP: <span className="font-semibold text-black">{user?.nip}</span>
              </div>
              <div className="text-xs text-gray-700">
                Jabatan: <span className="font-semibold text-black">{user?.position.name}</span>
              </div>
            </div>
          </div>

          <div className="grid w-full grid-cols-2 gap-2 md:w-auto md:grid-cols-7">
            <MiniStat label="Periode" value={monthLabel} />
            <MiniStat label="Hadir" value={`${totalHadir} hari`} />
            <MiniStat label="Terlambat" value={`${totalTerlambat} hari`} />
            <MiniStat label="Mangkir" value={`${totalMangkir} hari`} />
            <MiniStat label="Izin" value={`${totalIzin} hari`} />
            <MiniStat label="Cuti" value={`${totalCuti} hari`} />
            <MiniStat label="Lama Kerja" value={`${totalDurasi} Menit`} />
          </div>
        </div>
      </Card>

      <Card className="overflow-hidden border border-gray-300 shadow-sm">
        <div className="w-full overflow-x-auto md:block">
          <table className="w-full min-w-275 table-fixed text-sm">
            <thead className="bg-black text-white">
              <tr className="[&>th]:px-4 [&>th]:py-3 [&>th]:text-left [&>th]:font-semibold">
                <th className="w-8 text-center">No</th>
                <th className="w-60">Tanggal</th>
                <th className="w-70">Lokasi Absen</th>
                <th className="w-20">Scan Masuk</th>
                <th className="w-20">Scan Pulang</th>
                <th className="w-10 text-center">Durasi (menit)</th>
                <th className="w-30">Status</th>
                <th className="w-25 text-right">Aksi</th>
              </tr>
            </thead>

            <tbody>
              {rows.map((r) => {
                const isWeekend = r.statusKey === 'WEEKEND';
                const badge = statusTone[r.statusKey] ?? statusTone.UNKNOWN;
                const canOpen = !!r?.id; // kalau ada rule sendiri tinggal ganti
                const detailUrl = `${paths.absensi.employee}/${encodeId(employeeId)}/${encodeId(r.id ?? '')}`;
                return (
                  <tr
                    key={r.no}
                    onClick={() => {
                      if (!r.id) return;
                      router.push(detailUrl);
                    }}
                    className={`transition-colors ${
                      r.id ? 'cursor-pointer hover:bg-gray-200 active:bg-gray-300' : ''
                    }`}
                    style={{
                      backgroundColor: isWeekend ? '#ffe4e6' : '#ffffff',
                    }}
                  >
                    <td className="px-4 py-3 text-center font-semibold text-gray-700">{r.no}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-gray-200 p-1 ring-1 ring-gray-300">
                          <CalendarDays className="h-4 w-4 text-black" />
                        </span>
                        <span className="font-semibold text-black">{r.tanggal}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-start gap-2">
                        <span className="mt-0.5 rounded bg-gray-200 p-1 ring-1 ring-gray-300">
                          <MapPin className="h-4 w-4 text-black" />
                        </span>

                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold text-black">
                            {locations[String(r.id ?? r.no)] || r.locationLabel || '—'}
                          </div>

                          {r.lat != null && r.lng != null ? (
                            <div className="mt-0.5 flex items-center gap-2">
                              <span className="text-[11px] text-gray-700">
                                Lat {r.lat.toFixed(5)}, Lng {r.lng.toFixed(5)}
                              </span>

                              {r.mapsUrl && (
                                <Button
                                  asChild
                                  variant="outline-general"
                                  size="small"
                                  className="h-7"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <a href={r.mapsUrl} target="_blank" rel="noreferrer">
                                    Maps <ExternalLink className="h-4 w-4" />
                                  </a>
                                </Button>
                              )}
                            </div>
                          ) : (
                            <div className="mt-0.5 text-[11px] text-gray-700">—</div>
                          )}
                        </div>
                      </div>
                    </td>
                    {/* IN */}
                    <td className="px-4 py-3">
                      <div className="inline-flex items-center gap-1 font-semibold text-black">
                        <Clock className="h-4 w-4" /> {r.scanIn}
                      </div>
                    </td>

                    {/* OUT */}
                    <td className="px-4 py-3">
                      <div className="inline-flex items-center gap-1 font-semibold text-black">
                        <Clock className="h-4 w-4" /> {r.scanOut}
                      </div>
                    </td>

                    {/* DURATION */}
                    <td className="px-4 py-3 text-center font-semibold text-black">{r.duration}</td>

                    {/* STATUS */}
                    <td className="px-4 py-3">
                      <span
                        className="inline-flex items-center rounded-full px-2 py-1 text-xs font-semibold"
                        style={{
                          backgroundColor: badge.bgColor,
                          color: badge.textColor,
                        }}
                      >
                        {r.keterangan}
                      </span>
                    </td>

                    {/* ACTION */}
                    <td className="px-4 py-3 text-right">
                      <Button
                        size="small"
                        variant="outline-general"
                        className="gap-1"
                        disabled={!canOpen}
                        onClick={(e) => {
                          e.stopPropagation();
                          router.push(detailUrl);
                        }}
                      >
                        Lihat <ExternalLink className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
      <div className="text-xs text-gray-700">
        * Daftar menampilkan seluruh tanggal dalam 1 bulan. Hari kerja tanpa absensi diberi status{' '}
        <span className="italic">Mangkir</span>, sedangkan Sabtu/Minggu ditandai{' '}
        <span className="italic">Akhir Pekan</span>. Cetak/PDF tetap memuat seluruh hari dalam 1
        bulan.
      </div>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-gray-300 bg-white p-3 shadow-sm">
      <div className="text-[11px] text-gray-700">{label}</div>
      <div className="mt-1 text-sm font-semibold text-black">{value}</div>
    </div>
  );
}
