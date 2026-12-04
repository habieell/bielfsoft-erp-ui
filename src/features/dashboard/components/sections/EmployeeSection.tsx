// src/features/dashboard/components/sections/EmployeeSection.tsx

'use client';

import { useEffect, useState, useRef } from 'react';
import { format, startOfMonth } from 'date-fns';
import { id as localeID } from 'date-fns/locale';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { Hand, TrendingUp, BarChart3 } from 'lucide-react';

import PhotoCheckDialog from '@/components/attendance/PhotoCheckDialog';
import TodayPanel from '@/components/attendance/TodayPanel';
import MonthlySummaryContainer from '@/features/dashboard/components/MonthlySummaryContainer';

import Avatar from '@/components/ui/Avatar';
import PreviewPhoto from '@/components/ui/preview-photo';
import { useAlert } from '@/components/providers/alert-dialog-global';

import { useGetAttendanceMeToday } from '@/api/attendance';
import { checkIn, checkOut } from '@/api/attendance';
import { paths } from '@/routes/paths';

import OneWeekAttendanceActivity from '../helper/OneWeekAttendanceActivity';
import { useAttendanceSummaryMe } from '@/features/dashboard/hooks/useAttendanceSummaryMe';
import { useGetOneWeekMeAttendance } from '@/api/attendance';
import { useAuthContext } from '@/auth/hooks';

function pad2(n: number) {
  return String(n).padStart(2, '0');
}
function toYMD(d: Date) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}
function monthRange(d: Date) {
  const start = new Date(d.getFullYear(), d.getMonth(), 1);
  const end = new Date(d.getFullYear(), d.getMonth() + 1, 0);
  return { start, end };
}

export default function EmployeeSection() {
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const { user, contract } = useAuthContext();
  const alert = useAlert();

  const [now, setNow] = useState(new Date());
  const thisMonth = startOfMonth(new Date());
  const { start: mStart, end: mEnd } = monthRange(thisMonth);

  const { summary: summaryMe } = useAttendanceSummaryMe({
    start_date: toYMD(mStart),
    end_date: toYMD(mEnd),
  });

  const totalPresent = summaryMe?.attendance?.detail?.total_present ?? 0;
  const totalLate = summaryMe?.attendance?.detail?.total_late ?? 0;
  const hadirBulanIni = totalPresent + totalLate;

  const quota = summaryMe?.summary?.leave?.quota_days ?? 0;
  const remaining = summaryMe?.summary?.leave?.remaining_days ?? 0;

  const isSubmittingRef = useRef(false);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const dateText = format(now, 'EEEE, dd MMMM yyyy', { locale: localeID });

  const [photoOpen, setPhotoOpen] = useState(false);
  const [mode, setMode] = useState<'in' | 'out'>('in');

  const { oneWeekAttendance, oneWeekAttendanceLoading } = useGetOneWeekMeAttendance();
  const { attendanceId, refetchAttendanceToday } = useGetAttendanceMeToday();

  const openMasuk = () => {
    setMode('in');
    setPhotoOpen(true);
  };

  const openPulang = () => {
    setMode('out');
    setPhotoOpen(true);
  };

  const handleSubmitPhoto = async ({ photoDataUrl, coords }: any) => {
    if (isSubmittingRef.current) return;

    if (!coords) {
      alert.error('Lokasi belum terdeteksi');
      return;
    }
    isSubmittingRef.current = true;
    try {
      if (mode === 'in') {
        await checkIn({
          photoDataUrl,
          lat: coords.lat,
          lng: coords.lng,
        });

        alert.success('Absen masuk berhasil!');
      } else {
        if (!attendanceId) {
          alert.error('Attendance hari ini tidak ditemukan');
          return;
        }

        await checkOut({
          id: attendanceId,
          photoDataUrl,
          lat: coords.lat,
          lng: coords.lng,
        });

        alert.success('Absen pulang berhasil!');
      }

      await refetchAttendanceToday();
      setPhotoOpen(false);
    } catch (e: any) {
      alert.error(e?.response?.data?.message || e?.message || 'Gagal menyimpan absen');
    } finally {
      isSubmittingRef.current = false;
    }
  };

  return (
    <div className="mx-2 space-y-4">
      <PhotoCheckDialog
        open={photoOpen}
        onOpenChange={setPhotoOpen}
        mode={mode}
        onSubmit={handleSubmitPhoto}
      />

      <div className="rounded-xl border border-gray-400 bg-white px-4 py-3 text-center text-sm shadow-sm">
        <span className="break-words">{dateText}</span>
        <span className="mx-1">•</span>
        <span className="font-semibold text-black">{format(now, 'HH:mm:ss')}</span>
      </div>

      <div className="grid gap-2 md:auto-rows-fr md:grid-cols-2 md:items-stretch">
        <Card className="h-full shadow-none">
          <CardContent className="flex h-full flex-col justify-between gap-3 p-4 md:p-5">
            {/* PROFILE HEADER */}
            <div className="flex flex-col items-center gap-3 text-center md:flex-row md:items-start md:gap-4 md:text-left">
              <Avatar
                src={user?.photo_url || '/images/avatar.svg'}
                alt={user?.nickname || 'nickname'}
                size={70}
                className="cursor-pointer transition hover:scale-105"
                onClick={() => setPhotoModalOpen(true)}
              />

              {/* penting: w-full + min-w-0 biar wrap/truncate aman */}
              <div className="w-full min-w-0">
                {/* Mobile: wrap. Desktop: truncate */}
                <div className="leading-tight font-semibold break-words whitespace-normal text-black sm:truncate sm:whitespace-nowrap">
                  {user?.first_name} {user?.last_name}
                </div>

                <div className="text-muted-foreground mt-1 text-xs leading-snug break-words whitespace-normal sm:truncate sm:whitespace-nowrap">
                  {contract?.position?.level?.name ?? '-'}
                </div>

                <div className="text-muted-foreground mt-1 text-xs leading-snug break-words whitespace-normal sm:truncate sm:whitespace-nowrap">
                  {contract?.department?.name ?? '-'}
                </div>

                <div className="text-muted-foreground mt-1 text-xs leading-snug break-words whitespace-normal sm:truncate sm:whitespace-nowrap">
                  {user?.nip ?? '-'}
                </div>
              </div>
            </div>

            {/* STATS */}
            <div className="mx-auto mt-1 grid w-full max-w-md grid-cols-2 gap-2 md:max-w-none">
              <div className="min-w-0 rounded-xl border border-gray-400 p-2 text-center shadow-sm sm:text-left">
                <div className="text-muted-foreground truncate text-[11px]">
                  Kehadiran bulan ini
                </div>

                <div className="mt-0.5 flex min-w-0 items-center justify-center gap-1 sm:justify-start">
                  <TrendingUp className="h-4 w-4 shrink-0" />
                  <span className="min-w-0 truncate text-base font-semibold text-black">
                    {hadirBulanIni}
                  </span>
                </div>
              </div>

              <div className="min-w-0 rounded-xl border border-gray-400 p-2 text-center shadow-sm sm:text-left">
                <div className="text-muted-foreground truncate text-[11px]">Sisa Cuti</div>

                {/* value juga dikasih min-w-0 + truncate biar ga "meledak" */}
                <div className="mt-0.5 min-w-0 truncate text-base font-semibold text-black">
                  {quota > 0 ? `${remaining} / ${quota} hari` : '—'}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="-mt-1 h-full md:mt-0">
          <TodayPanel onAbsenMasuk={openMasuk} onAbsenPulang={openPulang} />
        </div>
      </div>

      <MonthlySummaryContainer showQuickAccess detailHref="/absensi" />

      <div className="grid gap-3">
        <OneWeekAttendanceActivity data={oneWeekAttendance} loading={oneWeekAttendanceLoading} />
      </div>

      <div className="grid gap-2 sm:grid-cols-3">
        <Link href={paths.absensi.izin.root} className="block">
          <Card className="shadow-none transition hover:bg-gray-50">
            <CardContent className="flex items-center gap-3 p-4">
              <BarChart3 className="h-5 w-5 shrink-0" />
              <div className="min-w-0">
                <div className="truncate text-sm font-medium text-black">Ajukan Izin</div>
                <div className="text-muted-foreground truncate text-xs">Ajukan Permohonan Izin</div>
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link href={paths.absensi.cuti.root} className="block">
          <Card className="cursor-pointer shadow-none transition hover:bg-gray-50">
            <CardContent className="flex items-center gap-3 p-4">
              <Hand className="h-5 w-5 shrink-0" />
              <div className="min-w-0">
                <div className="truncate text-sm font-medium text-black">Ajukan Cuti</div>
                <div className="text-muted-foreground truncate text-xs">
                  Buat permohonan cuti baru
                </div>
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link href={paths.dinas.pengajuanDinas} className="block">
          <Card className="cursor-pointer shadow-none transition hover:bg-gray-50">
            <CardContent className="flex items-center gap-3 p-4">
              <BarChart3 className="h-5 w-5 shrink-0" />
              <div className="min-w-0">
                <div className="truncate text-sm font-medium text-black">Perjalanan Dinas</div>
                <div className="text-muted-foreground truncate text-xs">
                  Ajukan dinas & pantau statusnya
                </div>
              </div>
            </CardContent>
          </Card>
        </Link>
      </div>

      <PreviewPhoto
        isOpen={photoModalOpen}
        onClose={() => setPhotoModalOpen(false)}
        src={user?.photo_url ?? '/images/avatar.svg'}
        alt={user?.nickname ?? 'nickname'}
      />
    </div>
  );
}
