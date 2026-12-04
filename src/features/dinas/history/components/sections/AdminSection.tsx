'use client';

import React, { useMemo, useState, useEffect } from 'react';
import { useGetAllBusinessTripsAdmin } from '@/api/attendance';
import { Timer } from 'lucide-react';
import { formatDateLong, formatToTimeString } from '@/utils/datetime';
import { cdnUrl } from '@/utils/cdn';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import Link from 'next/link';

function StatusBadge({ status }: { status: string }) {
  const style =
    status === 'APPROVED'
      ? 'bg-success text-green-700 border-b-success'
      : status === 'REJECTED'
        ? 'bg-danger text-red-700 border-danger'
        : 'bg-warning text-yellow-700 border-warning';

  return (
    <span className={`rounded-full border px-2 py-[2px] text-[11px] font-medium ${style}`}>
      {status === 'APPROVED' ? 'DISETUJUI' : status === 'REJECTED' ? 'DITOLAK' : 'PENDING'}
    </span>
  );
}

export default function AdminSection() {
  const [dateFilter, setDateFilter] = useState('');
  const [page, setPage] = useState(1);
  const [perPage] = useState(10);

  // ✅ PARAM KE API
  const params = useMemo(() => {
    const query = new URLSearchParams({
      page: String(page),
      per_page: String(perPage),
    });

    if (dateFilter) {
      query.append('date', dateFilter);
    }

    return `?${query.toString()}`;
  }, [page, perPage, dateFilter]);

  const { businessTrips, businessTripLoading, meta } = useGetAllBusinessTripsAdmin(params);

  // reset page kalau filter berubah
  useEffect(() => {
    setPage(1);
  }, [dateFilter]);

  return (
    <div className="p-4">
      {/* HEADER */}
      <div className="mb-4 flex items-center justify-between">
        <div>
          <div className="text-sm font-semibold">Data Perjalanan Dinas</div>
          <div className="text-[11px] text-black">
            Menampilkan {businessTrips?.length || 0} data
          </div>
        </div>

        <input
          type="date"
          className="rounded-lg border px-3 py-1 text-[12px]"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
        />
      </div>

      {/* LIST */}
      <div className="grid grid-cols-1 space-y-3 space-x-3 md:grid-cols-2 lg:grid-cols-2">
        {businessTripLoading &&
          [...Array(4)].map((_, i) => (
            <div key={i} className="h-[150px] animate-pulse rounded-xl border bg-white" />
          ))}

        {businessTrips?.map((trip: any) => {
          const pendingApprovals = trip.approvals?.filter((a: any) => a.status !== 'APPROVED');

          const nextApprover = pendingApprovals?.[0];

          return (
            <div
              key={trip.id}
              className={`rounded-xl border bg-white p-4 shadow-sm transition hover:shadow-md ${
                trip.status === 'APPROVED'
                  ? 'border-success'
                  : trip.status === 'REJECTED'
                    ? 'border-danger'
                    : 'border-black'
              }`}
            >
              <div className="grid grid-cols-2 gap-6">
                {/* LEFT */}
                <div className="space-y-2 text-[12px] text-black">
                  <div className="text-sm font-bold">
                    {trip.requester?.first_name} {trip.requester?.last_name}
                  </div>

                  <div className="font-semibold">{trip.type_info?.name}</div>

                  <div className="space-y-2">
                    <div className="flex">
                      <span className="w-28">Departemen</span>
                      <span className="flex-1">: {trip.requester?.department?.name}</span>
                    </div>

                    <div className="flex">
                      <span className="w-28">Tujuan</span>
                      <span className="flex-1">: {trip.trip_detail?.trip_destination}</span>
                    </div>

                    <div className="flex">
                      <span className="w-28">Kendaraan</span>
                      <span className="flex-1">
                        : {trip.trip_detail?.requires_company_vehicle ? 'Perusahaan' : 'Pribadi'}
                      </span>
                    </div>

                    <div className="flex">
                      <span className="w-28">Uang Muka</span>
                      <span className="flex-1">
                        : {trip.trip_detail?.needs_cash_advance ? 'Ya' : 'Tidak'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* RIGHT */}
                <div className="space-y-3 text-[12px]">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">Approver</span>
                    <StatusBadge status={trip.status} />
                  </div>

                  {nextApprover && (
                    <div className="rounded-md bg-red-50 text-[11px] text-red-600">
                      Menunggu: {nextApprover.approver?.first_name}{' '}
                      {nextApprover.approver?.last_name}
                      <span className="ml-1 text-black/40">({nextApprover.approver_level})</span>
                    </div>
                  )}

                  <div className="space-y-1">
                    <div className="text-[11px] font-medium">Approval Flow</div>

                    {trip.approvals?.map((a: any) => {
                      const color =
                        a.status === 'APPROVED'
                          ? 'text-green-600'
                          : a.status === 'REJECTED'
                            ? 'text-red-600'
                            : 'text-yellow-600';

                      return (
                        <div key={a.id} className="flex items-center justify-between text-[11px]">
                          <div>
                            {a.approver?.first_name} {a.approver?.last_name}
                            <span className="ml-1 text-black/40">({a.approver_level})</span>
                          </div>

                          <span className={`font-medium ${color}`}>{a.status}</span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-black/60">Attachment</span>
                      <span className="rounded bg-black/5 px-2 py-[2px] text-[11px]">
                        📎 {trip.attachments?.length || 0}
                      </span>
                    </div>

                    {trip.attachments?.map((file: any) => (
                      <Link
                        key={file.id}
                        href={cdnUrl(file.url)}
                        target="_blank"
                        className="flex items-center justify-between rounded-md border px-2 py-1 text-[11px] hover:bg-black/5"
                      >
                        <span className="truncate">{file.filename}</span>
                        <span className="text-blue-600">Open</span>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <span className="mt-2 text-[11px] font-bold">Tanggal Trip:</span>
                <div className="mt-1 text-[11px]">
                  {trip.start_date ? formatDateLong(trip.start_date) : '-'}
                  {trip.start_time ? ` (${formatToTimeString(trip.start_time)})` : ''} →
                  {trip.end_date ? ` ${formatDateLong(trip.end_date)}` : '-'}
                  {trip.end_time ? ` (${formatToTimeString(trip.end_time)})` : ''}
                </div>
              </div>

              <div className="mt-3 flex items-center gap-2 border-t pt-2 text-[11px]">
                <Timer className="size-4" />
                <span className="font-semibold">
                  Pengajuan: {trip.created_at ? formatDateLong(trip.created_at) : '-'}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* PAGINATION */}
      <div className="mt-6 flex justify-end">
        <Pagination>
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  if (meta?.has_prev) setPage((p) => p - 1);
                }}
                className={!meta?.has_prev ? 'pointer-events-none opacity-50' : ''}
              />
            </PaginationItem>

            <PaginationItem>
              <PaginationLink href="#" isActive>
                {page}
              </PaginationLink>
            </PaginationItem>

            <PaginationItem>
              <PaginationNext
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  if (meta?.has_next) setPage((p) => p + 1);
                }}
                className={!meta?.has_next ? 'pointer-events-none opacity-50' : ''}
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      </div>
    </div>
  );
}
