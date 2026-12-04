// ui-hris/src/features/absensi/pages/compensation/components/modals/CompensationDetailModal.tsx
'use client';

import React, { useMemo, useState, useCallback } from 'react';
import { CalendarDays, Building2, Users2, Hash, FileText, Trash2, Pencil, X } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';

import { useGetOneCompensationEvent, deleteCompensationEvent } from '@/api/compensation';
import type { CompensationEvent } from '@/types/compensation';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;

  /**
   * Support dua nama prop biar gak error sama usage kamu:
   * - CompensationPage kamu passing `compensationId`
   * - file awal kamu pake `id`
   */
  id?: string | null;
  compensationId?: string | null;

  onEdit?: (id: string) => void;
  onDeleted?: () => void;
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
      <div className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-2xl border border-black/10 bg-black/[0.03]">
        {icon}
      </div>
      <div className="min-w-0">
        <div className="text-[11px] font-semibold text-black/55">{label}</div>
        <div className="text-sm font-semibold break-words text-black">{value}</div>
      </div>
    </div>
  );
}

function SectionTitle({
  icon,
  title,
  subtitle,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="flex items-start gap-2">
      <div className="flex h-9 w-9 items-center justify-center rounded-2xl border border-black/10 bg-white shadow-sm">
        {icon}
      </div>
      <div>
        <div className="text-sm font-semibold text-black sm:text-base">{title}</div>
        {subtitle ? <div className="text-xs font-medium text-black/50">{subtitle}</div> : null}
      </div>
    </div>
  );
}

export default function CompensationDetailModal({
  open,
  onOpenChange,
  id,
  compensationId,
  onEdit,
  onDeleted,
}: Props) {
  const [deleting, setDeleting] = useState(false);

  const effectiveId = useMemo(
    () => ((id ?? compensationId) ? String(id ?? compensationId) : ''),
    [id, compensationId]
  );

  const { compensationEvent, compensationEventLoading, compensationEventError } =
    useGetOneCompensationEvent(open && effectiveId ? effectiveId : undefined);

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

  const membersFlat = useMemo(() => {
    const rows: Array<{
      userId: string;
      name: string;
      nip?: string;
      event_date: string;
      compensation_date: string;
      basis: string;
      time: string | null;
      note: string | null;
    }> = [];

    (ev?.members || []).forEach((m) => {
      const userId = String(m.user?.id || '');
      const name =
        m.user?.name || [m.user?.first_name, m.user?.last_name].filter(Boolean).join(' ') || userId;
      const nip = m.user?.nip;

      (m.dates || []).forEach((d) => {
        rows.push({
          userId,
          name,
          nip,
          event_date: d.event_date,
          compensation_date: d.compensation_date,
          basis: d.basis,
          time: d.compensated_start_time,
          note: d.note ?? null,
        });
      });
    });

    return rows;
  }, [ev]);

  const handleDelete = useCallback(async () => {
    if (!effectiveId) return;

    const yes = window.confirm('Yakin hapus compensation event ini?');
    if (!yes) return;

    try {
      setDeleting(true);
      const res = await deleteCompensationEvent(String(effectiveId));
      if (!res?.success) {
        alert(res?.message || 'Gagal menghapus.');
        return;
      }

      onOpenChange(false);
      onDeleted?.();
    } catch (e: any) {
      alert(e?.message || 'Terjadi kesalahan saat menghapus.');
    } finally {
      setDeleting(false);
    }
  }, [effectiveId, onOpenChange, onDeleted]);

  /**
   * FIX utama:
   * - Tutup Detail dulu, baru trigger Edit
   * - Ini mencegah “double dialog stack” yg bikin modal jadi aneh/besar
   */
  const handleEdit = useCallback(() => {
    if (!effectiveId) return;

    onOpenChange(false);
    // kasih 1 frame supaya dialog unmount dulu (biar gak ketumpuk)
    requestAnimationFrame(() => onEdit?.(String(effectiveId)));
  }, [effectiveId, onEdit, onOpenChange]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={[
          'p-0',
          'w-[calc(100vw-1.5rem)] sm:max-w-[980px]',
          'max-h-[90vh]',
          'overflow-hidden',
          'rounded-3xl border border-black/10',
          'shadow-[0_18px_60px_rgba(0,0,0,0.18)]',
          'flex flex-col',
        ].join(' ')}
      >
        {/* Header (fixed height, black accent) */}
        <div className="border-b border-black/10 bg-white px-5 py-4 sm:px-6">
          <DialogHeader>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <DialogTitle className="truncate text-base font-semibold text-black sm:text-lg">
                  Detail Compensation
                </DialogTitle>
                <DialogDescription className="text-xs font-medium text-black/50 sm:text-sm">
                  Ringkasan event, tanggal, dan anggota kompensasi.
                </DialogDescription>
              </div>

              <Button
                type="button"
                variant="outline-general"
                size="small"
                className="h-10 rounded-2xl"
                onClick={() => onOpenChange(false)}
              >
                <X className="mr-1 h-4 w-4" />
                Tutup
              </Button>
            </div>
          </DialogHeader>
        </div>

        {/* Body: scroll area (ini yang bikin modal gak “gede”) */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {compensationEventLoading ? (
            <div className="animate-pulse space-y-4">
              <div className="h-10 rounded-2xl bg-black/10" />
              <div className="h-24 rounded-2xl bg-black/10" />
              <div className="h-40 rounded-2xl bg-black/10" />
            </div>
          ) : compensationEventError ? (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
              Gagal memuat detail compensation.
            </div>
          ) : !ev ? (
            <div className="rounded-2xl border border-black/10 bg-black/[0.03] px-4 py-3 text-sm font-semibold text-black/55">
              Data tidak ditemukan.
            </div>
          ) : (
            <div className="space-y-5">
              {/* Top actions */}
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge className="rounded-full border border-black/10 bg-black/[0.03] px-3 py-1 text-[12px] font-semibold text-black/70">
                    {memberCount} anggota
                  </Badge>
                  <Badge className="rounded-full border border-black/10 bg-black/[0.03] px-3 py-1 text-[12px] font-semibold text-black/70">
                    {eventDates.length} tanggal event
                  </Badge>
                </div>

                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <Button
                    type="button"
                    variant="outline-general"
                    className="h-11 rounded-2xl"
                    onClick={handleDelete}
                    disabled={deleting}
                  >
                    <Trash2 className="mr-1 h-4 w-4" />
                    {deleting ? 'Menghapus...' : 'Hapus'}
                  </Button>

                  <Button
                    type="button"
                    variant="black"
                    className="h-11 rounded-2xl"
                    onClick={handleEdit}
                  >
                    <Pencil className="mr-1 h-4 w-4" />
                    Edit
                  </Button>
                </div>
              </div>

              {/* Summary card */}
              <Card className="rounded-3xl border border-black/10 bg-white shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
                <div className="space-y-4 p-4 sm:p-5">
                  <SectionTitle
                    icon={<FileText className="h-5 w-5 text-black/70" />}
                    title="Informasi Event"
                    subtitle="Data utama compensation event"
                  />

                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                    <div className="space-y-4 lg:col-span-6">
                      <InfoRow
                        icon={<Hash className="h-4 w-4 text-black/55" />}
                        label="ID"
                        value={<span className="font-mono text-xs sm:text-sm">{ev.id}</span>}
                      />
                      <InfoRow
                        icon={<Building2 className="h-4 w-4 text-black/55" />}
                        label="Office"
                        value={
                          <div className="flex flex-wrap items-center gap-2">
                            <span>{ev.office?.name || ev.office_id}</span>
                            {ev.office?.office_type ? (
                              <Badge className="rounded-full border border-black/10 bg-black/[0.03] px-2 py-0.5 text-[11px] font-semibold text-black/70">
                                {ev.office.office_type}
                              </Badge>
                            ) : null}
                          </div>
                        }
                      />
                      <InfoRow
                        icon={<CalendarDays className="h-4 w-4 text-black/55" />}
                        label="Tanggal Event"
                        value={
                          eventDates.length ? (
                            <div className="flex flex-wrap gap-2">
                              {eventDates.map((d) => (
                                <Badge
                                  key={d}
                                  className="rounded-full border border-black/10 bg-black/[0.03] px-3 py-1 text-[12px] font-semibold text-black/70"
                                >
                                  {d}
                                </Badge>
                              ))}
                            </div>
                          ) : (
                            <span className="text-black/50">-</span>
                          )
                        }
                      />
                    </div>

                    <div className="space-y-4 lg:col-span-6">
                      <InfoRow
                        icon={<FileText className="h-4 w-4 text-black/55" />}
                        label="Nama"
                        value={ev.name}
                      />
                      <InfoRow
                        icon={<FileText className="h-4 w-4 text-black/55" />}
                        label="Deskripsi"
                        value={
                          ev.description ? (
                            <span className="text-black/70">{ev.description}</span>
                          ) : (
                            <span className="text-black/50">-</span>
                          )
                        }
                      />
                      <InfoRow
                        icon={<Users2 className="h-4 w-4 text-black/55" />}
                        label="Jumlah Anggota"
                        value={<span>{memberCount}</span>}
                      />
                    </div>
                  </div>
                </div>
              </Card>

              {/* Members table */}
              <Card className="rounded-3xl border border-black/10 bg-white shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
                <div className="p-4 sm:p-5">
                  <SectionTitle
                    icon={<Users2 className="h-5 w-5 text-black/70" />}
                    title="Anggota"
                    subtitle="Detail kompensasi per anggota & tanggal"
                  />

                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full min-w-[860px] overflow-hidden rounded-2xl border border-black/10 text-sm">
                      <thead>
                        <tr className="bg-black text-left text-xs font-semibold tracking-wide text-white uppercase">
                          <th className="px-3 py-3">User</th>
                          <th className="px-3 py-3">NIP</th>
                          <th className="px-3 py-3">Event Date</th>
                          <th className="px-3 py-3">Comp. Date</th>
                          <th className="px-3 py-3">Basis</th>
                          <th className="px-3 py-3">Start Time</th>
                          <th className="px-3 py-3">Note</th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-black/10 bg-white">
                        {membersFlat.length ? (
                          membersFlat.map((r, i) => (
                            <tr key={i} className="transition hover:bg-black/[0.02]">
                              <td className="px-3 py-3 font-semibold text-black">
                                <div className="flex flex-col">
                                  <span>{r.name}</span>
                                  <span className="font-mono text-xs font-medium text-black/45">
                                    {r.userId}
                                  </span>
                                </div>
                              </td>
                              <td className="px-3 py-3 font-medium text-black/60">
                                {r.nip || '-'}
                              </td>
                              <td className="px-3 py-3 font-medium text-black">
                                {r.event_date || '-'}
                              </td>
                              <td className="px-3 py-3 font-medium text-black">
                                {r.compensation_date || '-'}
                              </td>
                              <td className="px-3 py-3">
                                <Badge className="rounded-full border border-black/10 bg-black/[0.03] px-2.5 py-1 text-[12px] font-semibold text-black/70">
                                  {r.basis}
                                </Badge>
                              </td>
                              <td className="px-3 py-3 font-medium text-black/60">
                                {r.time || '-'}
                              </td>
                              <td className="max-w-[280px] truncate px-3 py-3 font-medium text-black/60">
                                {r.note || '-'}
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td
                              colSpan={7}
                              className="px-3 py-8 text-center text-sm font-semibold text-black/50"
                            >
                              Belum ada anggota.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  <div className="mt-3 text-xs font-medium text-black/45">
                    Scroll horizontal di mobile untuk lihat kolom lengkap.
                  </div>
                </div>
              </Card>
            </div>
          )}
        </div>

        {/* Mobile sticky actions */}
        {open && ev ? (
          <div className="grid grid-cols-2 gap-2 border-t border-black/10 bg-white px-4 py-3 sm:hidden">
            <Button
              type="button"
              variant="outline-general"
              className="h-11 rounded-2xl"
              onClick={handleDelete}
              disabled={deleting}
            >
              <Trash2 className="mr-1 h-4 w-4" />
              Hapus
            </Button>
            <Button type="button" variant="black" className="h-11 rounded-2xl" onClick={handleEdit}>
              <Pencil className="mr-1 h-4 w-4" />
              Edit
            </Button>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
