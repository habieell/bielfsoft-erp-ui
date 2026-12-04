'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  Hash,
  Users2,
  FileText,
  Eye,
  Pencil,
} from 'lucide-react';

import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { paths } from '@/routes/paths';

import { useGetOneCompensationEvent } from '@/api/compensation';
import type { CompensationEvent } from '@/types/compensation';

import CompensationDetailModal from '../modals/CompensationDetailModal';
import EditCompensationModal from '../modals/EditCompensationModal';

type Props = {
  compensationId: string;
};

function InfoRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="bg-light-theme/70 mt-0.5 flex h-9 w-9 items-center justify-center rounded-xl border border-gray-300/50">
        {icon}
      </div>
      <div className="min-w-0">
        <div className="text-xs font-semibold text-gray-700">{label}</div>
        <div className="text-sm font-medium break-words text-black">{value}</div>
      </div>
    </div>
  );
}

export default function AdminSection({ compensationId }: Props) {
  const router = useRouter();

  const [openDetail, setOpenDetail] = useState(true); // default: detail page = detail modal open feel
  const [openEdit, setOpenEdit] = useState(false);

  const { compensationEvent, compensationEventLoading, compensationEventError } =
    useGetOneCompensationEvent(compensationId);

  const ev = compensationEvent as CompensationEvent | null;

  const eventDates = useMemo(() => {
    const dates = (ev?.dates || []).map((d) => d.event_date).filter(Boolean) as string[];
    return Array.from(new Set(dates)).sort();
  }, [ev]);

  const memberCount = useMemo(() => {
    if (typeof ev?.member_count === 'number') return ev.member_count;
    if (ev?.members?.length) return ev.members.length;
    return 0;
  }, [ev]);

  const goBack = useCallback(() => {
    router.push(paths.absensi.compensation.root);
  }, [router]);

  const openEditFromDetail = useCallback((_id: string) => {
    setOpenDetail(false);
    setOpenEdit(true);
  }, []);

  return (
    <div className="container space-y-4 py-4">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <div className="text-lg font-semibold text-black">Detail Compensation Event</div>
          <div className="text-sm text-gray-700">
            Halaman detail untuk HR/HC. Aksi utama pakai modal biar cepat.
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Button variant="outline" className="gap-2" onClick={goBack}>
            <ArrowLeft className="h-4 w-4" />
            Kembali
          </Button>

          <Button
            variant="outline"
            className="gap-2"
            onClick={() => setOpenDetail(true)}
            disabled={!compensationId}
          >
            <Eye className="h-4 w-4" />
            Lihat Detail
          </Button>

          <Button className="gap-2" onClick={() => setOpenEdit(true)} disabled={!compensationId}>
            <Pencil className="h-4 w-4" />
            Edit
          </Button>
        </div>
      </div>

      {/* Quick summary card (premium) */}
      <Card className="shadow-3xl rounded-2xl border border-gray-300/60">
        <div className="bg-light-theme/60 border-b border-gray-300/60 px-5 py-4 sm:px-6">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <Badge className="bg-light-theme text-primary rounded-full border border-gray-300/60 px-3 py-1">
                  {memberCount} anggota
                </Badge>
                <Badge className="rounded-full border border-gray-300/60 bg-gray-100 px-3 py-1 text-black">
                  {eventDates.length} tanggal event
                </Badge>
                <Badge className="rounded-full border border-gray-300/60 bg-white px-3 py-1 text-black">
                  ID: <span className="ml-1 font-mono text-xs">{compensationId}</span>
                </Badge>
              </div>
              <div className="mt-2 text-sm text-gray-700">
                Ringkasan cepat untuk memastikan data yang lo buka benar.
              </div>
            </div>
          </div>
        </div>

        <div className="p-5 sm:p-6">
          {compensationEventLoading ? (
            <div className="animate-pulse space-y-4">
              <div className="h-7 w-2/3 rounded-xl bg-gray-300/60" />
              <div className="h-5 w-1/2 rounded-xl bg-gray-300/60" />
              <div className="h-28 rounded-xl bg-gray-300/60" />
            </div>
          ) : compensationEventError ? (
            <div className="border-danger-light bg-danger-light/40 text-danger rounded-xl border px-4 py-3 text-sm">
              Gagal memuat detail compensation.
            </div>
          ) : !ev ? (
            <div className="rounded-xl border border-gray-300/60 bg-gray-100 px-4 py-3 text-sm text-gray-700">
              Data tidak ditemukan.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-6">
                <InfoRow
                  icon={<FileText className="h-4 w-4 text-gray-700" />}
                  label="Nama"
                  value={ev.name}
                />
                <InfoRow
                  icon={<Building2 className="h-4 w-4 text-gray-700" />}
                  label="Office"
                  value={
                    <div className="flex flex-wrap items-center gap-2">
                      <span>{ev.office?.name || ev.office_id}</span>
                      {ev.office?.office_type ? (
                        <Badge className="rounded-full border border-gray-300/60 bg-gray-100 px-2 py-0.5 text-xs text-black">
                          {ev.office.office_type}
                        </Badge>
                      ) : null}
                    </div>
                  }
                />
                <InfoRow
                  icon={<Users2 className="h-4 w-4 text-gray-700" />}
                  label="Jumlah Anggota"
                  value={<span>{memberCount}</span>}
                />
              </div>

              <div className="space-y-4 lg:col-span-6">
                <InfoRow
                  icon={<Hash className="h-4 w-4 text-gray-700" />}
                  label="ID"
                  value={<span className="font-mono text-xs sm:text-sm">{ev.id}</span>}
                />

                <InfoRow
                  icon={<CalendarDays className="h-4 w-4 text-gray-700" />}
                  label="Tanggal Event"
                  value={
                    eventDates.length ? (
                      <div className="flex flex-wrap gap-2">
                        {eventDates.slice(0, 6).map((d) => (
                          <Badge
                            key={d}
                            className="rounded-full border border-gray-300/60 bg-gray-100 px-3 py-1 text-black"
                          >
                            {d}
                          </Badge>
                        ))}
                        {eventDates.length > 6 ? (
                          <Badge className="rounded-full border border-gray-300/60 bg-white px-3 py-1 text-black">
                            +{eventDates.length - 6} lagi
                          </Badge>
                        ) : null}
                      </div>
                    ) : (
                      <span className="text-gray-700">-</span>
                    )
                  }
                />

                <InfoRow
                  icon={<FileText className="h-4 w-4 text-gray-700" />}
                  label="Deskripsi"
                  value={
                    ev.description ? (
                      <span className="text-gray-700">{ev.description}</span>
                    ) : (
                      <span className="text-gray-700">-</span>
                    )
                  }
                />
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* Modals */}
      <CompensationDetailModal
        open={openDetail}
        onOpenChange={setOpenDetail}
        id={compensationId}
        onEdit={openEditFromDetail}
        onDeleted={() => {
          // kalau dihapus, balik ke list biar ga stuck di detail
          goBack();
        }}
      />

      <EditCompensationModal
        open={openEdit}
        onOpenChange={setOpenEdit}
        id={compensationId}
        onSaved={() => {
          // modal close handled inside modal; SWR detail/list ke-refresh via mutate di api layer
          // tetap aman karena api/compensation.ts udah mutate list+detail
        }}
      />
    </div>
  );
}
