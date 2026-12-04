'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { id as localeID } from 'date-fns/locale';
import { Card, CardContent } from '@/components/ui/card';
import { Hand, TrendingUp, UserCircle, BarChart3 } from 'lucide-react';
import PhotoCheckDialog from '@/components/attendance/PhotoCheckDialog';
import TodayPanel from '@/components/attendance/TodayPanel';
import MonthlySummaryContainer from '@/features/dashboard/components/MonthlySummaryContainer';
import Avatar from '@/components/ui/Avatar';
import PreviewPhoto from '@/components/ui/preview-photo';
import { useAlert } from '@/components/providers/alert-dialog-global';

import { useGetUserMe } from '@/api/employee';
import { checkIn, checkOut } from '@/api/attendance';
import OneWeekAttendanceActivity from '../helper/OneWeekAttendanceActivity';
import { useGetOneWeekMeAttendance } from '@/api/attendance';
import { getLocal } from '@/utils/clientStorage';

/**
 * ======================================================
 * LAYOUT ONLY – NO DATA / NO FETCH / NO LOGIC
 * ======================================================
 */
export default function EmployeeSection() {
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const router = useRouter();
  const { user: fetchedUser = null } = useGetUserMe();
  const alert = useAlert();
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const dateText = format(now, 'EEEE, dd MMMM yyyy', { locale: localeID });
  const [photoOpen, setPhotoOpen] = useState(false);
  const [mode, setMode] = useState<'in' | 'out'>('in');
  const { oneWeekAttendance, oneWeekAttendanceLoading } = useGetOneWeekMeAttendance();

  const openMasuk = () => {
    setMode('in');
    setPhotoOpen(true);
  };

  const openPulang = () => {
    setMode('out');
    setPhotoOpen(true);
  };

  const handleSubmitPhoto = async ({
    photoDataUrl,
    coords,
  }: {
    photoDataUrl: string;
    coords?: { lat: number; lng: number };
  }) => {
    if (!coords) {
      alert.error('Lokasi belum terdeteksi');
      return;
    }

    const isMasuk = mode === 'in';

    alert.confirm(
      isMasuk ? 'Yakin ingin absen masuk sekarang?' : 'Yakin ingin absen pulang sekarang?',
      async () => {
        try {
          if (isMasuk) {
            const res = await checkIn({
              photoDataUrl,
              lat: coords.lat,
              lng: coords.lng,
            });

            if (res?.id) {
              localStorage.setItem('attendance_active_id', res.id);
            }

            alert.success('Absen masuk berhasil!');
          } else {
            const attendanceId = getLocal('attendance_active_id');
            if (!attendanceId) {
              alert.error('Belum ada absen masuk');
              return;
            }

            await checkOut({
              id: attendanceId,
              photoDataUrl,
              lat: coords.lat,
              lng: coords.lng,
            });

            getLocal('attendance_active_id');

            alert.success('Absen pulang berhasil!');
          }

          setPhotoOpen(false);
        } catch (e: any) {
          const message = e?.response?.data?.message || e?.message || 'Gagal menyimpan absen';

          alert.error(message);
        }
      }
    );
  };
  return (
    <div className="mx-2 space-y-4">
      {/* dialog (dummy) */}
      <PhotoCheckDialog
        open={photoOpen}
        onOpenChange={setPhotoOpen}
        mode={mode}
        onSubmit={handleSubmitPhoto}
      />

      {/* ================= DATE & CLOCK ================= */}
      <div className="rounded-xl border border-gray-400 bg-white px-4 py-3 text-center text-sm shadow-sm">
        <span>{dateText}</span>
        <span className="mx-1">•</span>
        <span className="font-semibold text-black">{format(now, 'HH:mm:ss')}</span>
      </div>

      {/* ================= PROFILE + TODAY ================= */}
      <div className="grid gap-2 md:auto-rows-fr md:grid-cols-2 md:items-stretch">
        <Card className="h-full shadow-none">
          <CardContent className="flex h-full flex-col justify-between p-4 md:p-5">
            <div className="flex flex-col items-center gap-3 text-center md:flex-row md:items-start md:gap-4 md:text-left">
              <Avatar
                src={fetchedUser?.photo_url || '/images/avatar.svg'}
                alt={fetchedUser?.nickname || 'nickname'}
                size={70}
                className="cursor-pointer transition hover:scale-105"
                onClick={() => setPhotoModalOpen(true)}
              />
              <div className="min-w-0">
                <div className="truncate font-semibold text-black">
                  {fetchedUser?.first_name} {fetchedUser?.last_name}
                </div>
                <div className="text-muted-foreground truncate text-xs">
                  {fetchedUser?.position?.name ?? '-'} • {fetchedUser?.department?.name ?? '-'}
                </div>
                <div className="text-muted-foreground mt-1 truncate text-xs">
                  {fetchedUser?.nip ?? '-'} • {fetchedUser?.company?.name ?? '-'} -{' '}
                  {fetchedUser?.office?.name ?? '-'}
                </div>
              </div>
            </div>

            <div className="mx-auto mt-2 grid w-full max-w-md grid-cols-2 gap-2 md:max-w-none">
              <div className="rounded-xl border border-gray-400 p-2 text-center shadow-sm sm:text-left">
                <div className="text-muted-foreground text-[11px]">Kehadiran bulan ini</div>
                <div className="mt-0.5 flex items-center justify-center gap-1 sm:justify-start">
                  <TrendingUp className="h-4 w-4" />
                  <span className="text-base font-semibold text-black">—</span>
                </div>
              </div>

              <div className="rounded-xl border border-gray-400 p-2 text-center shadow-sm sm:text-left">
                <div className="text-muted-foreground text-[11px]">Sisa Cuti</div>
                <div className="mt-0.5 text-base font-semibold text-black">9 / 12 hari</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="-mt-1 h-full md:mt-0">
          <TodayPanel onAbsenMasuk={openMasuk} onAbsenPulang={openPulang} />
        </div>
      </div>

      {/* ================= MONTHLY SUMMARY ================= */}
      <MonthlySummaryContainer showQuickAccess detailHref="/absensi" />

      {/* ================= ACTIVITY TABLE ================= */}
      <div className="grid gap-3">
        <OneWeekAttendanceActivity data={oneWeekAttendance} loading={oneWeekAttendanceLoading} />
      </div>

      {/* ================= QUICK ACTIONS ================= */}
      <div className="grid gap-2 sm:grid-cols-3">
        <Card
          role="button"
          tabIndex={0}
          onClick={() => router.push('/karyawan/slip-gaji')}
          className="cursor-pointer shadow-none transition hover:bg-gray-50"
        >
          <CardContent className="flex items-center gap-3 p-4">
            <UserCircle className="h-5 w-5" />
            <div>
              <div className="text-sm font-medium text-black">Slip Gaji</div>
              <div className="text-muted-foreground text-xs">Lihat & unduh slip gaji Anda</div>
            </div>
          </CardContent>
        </Card>

        <Card
          role="button"
          tabIndex={0}
          onClick={() => router.push('/absensi/cuti')}
          className="cursor-pointer shadow-none transition hover:bg-gray-50"
        >
          <CardContent className="flex items-center gap-3 p-4">
            <Hand className="h-5 w-5" />
            <div>
              <div className="text-sm font-medium text-black">Ajukan Cuti</div>
              <div className="text-muted-foreground text-xs">Buat permohonan cuti baru</div>
            </div>
          </CardContent>
        </Card>

        <Card
          role="button"
          tabIndex={0}
          onClick={() => router.push('/dinas/pengajuan')}
          className="cursor-pointer shadow-none transition hover:bg-gray-50"
        >
          <CardContent className="flex items-center gap-3 p-4">
            <BarChart3 className="h-5 w-5" />
            <div>
              <div className="text-sm font-medium text-black">Perjalanan Dinas</div>
              <div className="text-muted-foreground text-xs">Ajukan dinas & pantau statusnya</div>
            </div>
          </CardContent>
        </Card>
      </div>
      <PreviewPhoto
        isOpen={photoModalOpen}
        onClose={() => setPhotoModalOpen(false)}
        src={fetchedUser?.photo_url ?? '/images/avatar.svg'}
        alt={fetchedUser?.nickname ?? 'nickname'}
      />
    </div>
  );
}
