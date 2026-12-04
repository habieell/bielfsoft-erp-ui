'use client';

import React from 'react';
import { IAttendance } from '@/types/attendance';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from '@/components/ui/table';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { MapPin, Clock, LogIn, LogOut, CheckCircle2, Info } from 'lucide-react';
import SkeletonCard from './SkeletonCard';
import { paths } from '@/routes/paths';
import { cn } from '@/utils/utils';

import { formatToTimeStringLong, formatDateLong } from '@/utils/datetime';

export default function OneWeekAttendanceActivity({
  data,
  loading,
}: {
  data: IAttendance[];
  loading?: boolean;
}) {
  const filtered = data.filter((att) => att.day_status === 'PRESENT');
  const router = useRouter();
  const noData = !loading && filtered.length === 0;

  return (
    <Card className="shadow-none">
      <CardContent className="p-0">
        <div className="space-y-3 p-3 md:hidden">
          {loading && (
            <div className="space-y-3">
              <SkeletonCard />
              <SkeletonCard />
              <SkeletonCard />
            </div>
          )}

          {noData && (
            <div className="grid place-items-center rounded-3xl border border-black/10 bg-white p-8 text-center shadow-sm">
              <div className="text-sm font-semibold text-black">Belum ada aktivitas</div>
              <div className="mt-1 text-xs text-black/60">
                Catatan akan muncul setelah Anda absen masuk/pulang.
              </div>
            </div>
          )}

          {!loading &&
            filtered.map((att) => {
              const isLate = att.status?.includes('LATE');
              const isIncomplete = att.check_in && !att.check_out;

              return (
                <Link key={att.id} href={`${paths.absensi.root}/${att.id}`}>
                  <div className="mb-2 cursor-pointer rounded-3xl border border-black/10 bg-white p-4 shadow-sm transition hover:-translate-y-px hover:shadow-md">
                    {/* HEADER */}
                    <div className="mb-3 flex items-center justify-between">
                      <div>
                        <div className="text-xs text-black/60">Tanggal</div>
                        <div className="text-sm font-semibold">{formatDateLong(att.date)}</div>
                      </div>

                      {/* STATUS */}
                      {isLate ? (
                        <Badge variant="danger" icon={<Clock className="h-3.5 w-3.5" />}>
                          Terlambat
                        </Badge>
                      ) : isIncomplete ? (
                        <Badge variant="orange" icon={<Clock className="h-3.5 w-3.5" />}>
                          Belum lengkap
                        </Badge>
                      ) : (
                        <Badge variant="green" icon={<CheckCircle2 className="h-3.5 w-3.5" />}>
                          Tepat Waktu
                        </Badge>
                      )}
                    </div>

                    {/* MASUK & PULANG */}
                    <div className="grid grid-cols-2 gap-3">
                      {/* MASUK */}
                      <div className="rounded-xl border border-black/10 p-3">
                        <div className="mb-1 flex items-center gap-2 text-xs text-black/60">
                          <LogIn className="h-3.5 w-3.5" />
                          Masuk
                        </div>
                        <div className="text-sm font-semibold">
                          {att.check_in?.taken_at
                            ? formatToTimeStringLong(att.check_in.taken_at)
                            : '-'}
                        </div>
                      </div>

                      {/* PULANG */}
                      <div className="rounded-xl border border-black/10 p-3">
                        <div className="mb-1 flex items-center gap-2 text-xs text-black/60">
                          <LogOut className="h-3.5 w-3.5" />
                          Pulang
                        </div>
                        <div className="text-sm font-semibold">
                          {att.check_out?.taken_at
                            ? formatToTimeStringLong(att.check_out.taken_at)
                            : '-'}
                        </div>
                      </div>
                    </div>

                    {/* FOOTER */}
                    <div className="mt-3 flex items-center justify-between">
                      <Badge variant="grey" icon={<Info className="h-3.5 w-3.5" />}>
                        {isIncomplete ? 'Perlu Absen Pulang' : 'Ringkasan'}
                      </Badge>

                      <Badge variant="outline">
                        {att.work_minutes ? `${att.work_minutes} mnt` : '—'}
                      </Badge>
                    </div>
                  </div>
                </Link>
              );
            })}
        </div>

        <div className="hidden md:block">
          <div className="overflow-hidden rounded-xl border border-black/10 bg-white shadow-sm">
            {/* HEADER */}
            <div className="overflow-hidden rounded-xl border border-black/10 bg-white shadow-sm">
              <Table>
                {/* HEADER */}
                <TableHeader className="sticky top-0 z-10 bg-black">
                  <TableRow className="[&_th]:h-12 [&_th]:font-semibold [&_th]:text-white">
                    <TableHead className="w-[220px]">Tanggal</TableHead>
                    <TableHead>Masuk</TableHead>
                    <TableHead>Pulang</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Durasi</TableHead>
                  </TableRow>
                </TableHeader>

                {/* BODY */}
                <TableBody>
                  {loading &&
                    [...Array(4)].map((_, i) => (
                      <TableRow key={i} className="animate-pulse">
                        <TableCell>
                          <div className="h-3 w-40 rounded bg-black/10" />
                        </TableCell>
                        <TableCell>
                          <div className="h-3 w-32 rounded bg-black/10" />
                        </TableCell>
                        <TableCell>
                          <div className="h-3 w-32 rounded bg-black/10" />
                        </TableCell>
                        <TableCell>
                          <div className="h-6 w-20 rounded-full bg-black/10" />
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="ml-auto h-3 w-10 rounded bg-black/10" />
                        </TableCell>
                      </TableRow>
                    ))}

                  {noData && (
                    <TableRow>
                      <TableCell colSpan={5} className="py-10 text-center text-sm text-black/60">
                        Belum ada data absensi.
                      </TableCell>
                    </TableRow>
                  )}

                  {!loading &&
                    filtered.map((att, idx) => {
                      const isLate = att.status?.includes('LATE');
                      const isIncomplete = att.check_in && !att.check_out;

                      return (
                        <TableRow
                          key={att.id}
                          className={cn(
                            idx % 2 ? 'bg-white' : 'bg-gray-50',
                            'cursor-pointer transition hover:bg-gray-100'
                          )}
                          onClick={() => router.push(`${paths.absensi.root}/${att.id}`)}
                        >
                          <TableCell className="font-semibold">
                            {formatDateLong(att.date)}
                          </TableCell>
                          {/* Masuk */}
                          <TableCell className="align-top">
                            <div className="flex items-start gap-3">
                              <Badge variant="default" icon={<LogIn className="h-3.5 w-3.5" />}>
                                Masuk
                              </Badge>
                              <div className="min-w-0">
                                <div className="text-sm font-medium text-black">
                                  {formatToTimeStringLong(att.check_in?.taken_at ?? '—')}
                                </div>
                                <div className="mt-0.5 flex items-center gap-1.5 text-xs text-black/60">
                                  <MapPin className="h-3.5 w-3.5" />
                                  <span className="truncate"></span>
                                </div>
                              </div>
                            </div>
                          </TableCell>

                          <TableCell className="align-top">
                            <div className="flex items-start gap-3">
                              <Badge icon={<LogOut className="h-3.5 w-3.5" />}>Pulang</Badge>
                              <div className="min-w-0">
                                <div className="text-sm font-medium text-black">
                                  {att.check_out?.taken_at
                                    ? formatToTimeStringLong(att.check_out.taken_at)
                                    : '-'}
                                </div>
                                <div className="mt-0.5 flex items-center gap-1.5 text-xs text-black/60">
                                  <MapPin className="h-3.5 w-3.5" />
                                  <span className="truncate"></span>
                                </div>
                              </div>
                            </div>
                          </TableCell>

                          <TableCell className="align-top">
                            {isLate ? (
                              <Badge variant="danger" icon={<Clock className="h-3.5 w-3.5" />}>
                                Terlambat
                              </Badge>
                            ) : isIncomplete ? (
                              <Badge variant="orange" icon={<Clock className="h-3.5 w-3.5" />}>
                                Belum lengkap
                              </Badge>
                            ) : (
                              <Badge
                                variant="green"
                                icon={<CheckCircle2 className="h-3.5 w-3.5" />}
                              >
                                Tepat Waktu
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            {att.work_minutes ? `${att.work_minutes} mnt` : '—'}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                </TableBody>
              </Table>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
