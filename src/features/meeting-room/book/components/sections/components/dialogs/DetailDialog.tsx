'use client';

import React from 'react';
import {
  CalendarDays,
  Clock3,
  Pencil,
  Plus,
  Trash2,
  User2,
  Building2,
  FileText,
} from 'lucide-react';

import { MeetingRoomBookingItem } from '@/types/meeting-room-book';
import { BookingDayCard } from '../../types';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { formatDateLabelFromYmd, formatIsoDateTime, formatIsoTime } from '@/utils/format-time';

type Props = {
  open: boolean;
  day: BookingDayCard | null;
  onClose: () => void;
  onCreate: (date: string) => void;
  onEdit: (item: MeetingRoomBookingItem) => void;
  onDelete: (item: MeetingRoomBookingItem) => void;
  deletingId?: string | null;
  canManageBookingItem?: (item?: MeetingRoomBookingItem | null) => boolean;
  canCreateBookingDate?: (date?: string | null) => boolean;
};

function InfoCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-black/8 bg-black/2 px-3 py-3">
      <div className="flex items-center justify-center gap-2 text-[11px] font-semibold tracking-wide text-black/45 uppercase">
        <span className="text-black/55">{icon}</span>
        <span>{label}</span>
      </div>
      <div className="text-center text-sm leading-6 font-medium wrap-break-word text-black">
        {value}
      </div>
    </div>
  );
}

function EmptyState({ dateLabel }: { dateLabel?: string }) {
  return (
    <div className="rounded-3xl border border-dashed border-black/10 bg-black/2 px-4 py-10 text-center">
      <div className="text-sm font-semibold text-black">Belum ada booking</div>
      <div className="mt-1 text-xs font-medium text-black/45">
        {dateLabel
          ? `Belum ada booking ruang meeting pada ${dateLabel}.`
          : 'Belum ada booking ruang meeting pada tanggal ini.'}
      </div>
    </div>
  );
}

export default function DetailDialog({
  open,
  day,
  onClose,
  onCreate,
  onEdit,
  onDelete,
  deletingId,
  canManageBookingItem,
  canCreateBookingDate,
}: Props) {
  const items = day?.items || [];
  const dateLabel = day?.date ? formatDateLabelFromYmd(day.date) : '';
  const canCreate = canCreateBookingDate?.(day?.date) ?? true;

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent
        hideCloseButton
        className="z-40 overflow-hidden rounded-3xl p-0"
        style={{
          width: 'calc(100vw - 24px)',
          maxWidth: '820px',
        }}
      >
        <DialogHeader className="border-b border-black/10 pb-4">
          <DialogTitle className="text-center text-lg font-semibold text-black">
            Detail Booking Ruang Meeting
          </DialogTitle>
          <DialogDescription className="text-center text-sm text-black/50">
            Ringkasan booking untuk {dateLabel || 'tanggal terpilih'}.
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[70vh] overflow-y-auto px-4 py-4 sm:px-5">
          <div className="space-y-4">
            <div className="rounded-3xl border border-black/10 bg-white p-4 shadow-[0_10px_30px_rgba(0,0,0,0.04)]">
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-2 text-xs font-semibold text-black/45">
                    <CalendarDays className="h-4 w-4" />
                    {day ? `${day.day_label}, ${day.date_label} ${day.month_label}` : '-'}
                  </div>
                  <div className="text-base font-semibold text-black">
                    {day?.total_booking || 0} booking pada tanggal ini
                  </div>
                </div>

                {canCreate ? (
                  <Button
                    type="button"
                    variant="black"
                    className="h-10 rounded-2xl"
                    onClick={() => {
                      if (day?.date) onCreate(day.date);
                    }}
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Tambah Booking
                  </Button>
                ) : null}
              </div>
            </div>

            {items.length === 0 ? (
              <EmptyState dateLabel={dateLabel} />
            ) : (
              <div className="space-y-3">
                {items.map((item, index) => {
                  const canManage = (canManageBookingItem?.(item) || false) && canCreate;

                  return (
                    <div
                      key={item.id}
                      className="rounded-3xl border border-black/10 bg-white p-4 shadow-[0_12px_34px_rgba(0,0,0,0.05)]"
                    >
                      <div className="flex flex-col gap-4">
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="text-xs font-semibold tracking-wide text-black/45 uppercase">
                              Booking #{index + 1}
                            </div>
                            <div className="text-base font-semibold wrap-break-word text-black">
                              {item.title || '-'}
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <InfoCard
                            icon={<CalendarDays className="h-3.5 w-3.5" />}
                            label="Tanggal Booking"
                            value={dateLabel || '-'}
                          />

                          <InfoCard
                            icon={<Clock3 className="h-3.5 w-3.5" />}
                            label="Waktu"
                            value={`${formatIsoTime(item.start_at)} - ${formatIsoTime(item.end_at)}`}
                          />

                          <InfoCard
                            icon={<Building2 className="h-3.5 w-3.5" />}
                            label="Ruangan"
                            value={item.room || '-'}
                          />

                          <InfoCard
                            icon={<User2 className="h-3.5 w-3.5" />}
                            label="Pemesan"
                            value={item.user || '-'}
                          />
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <InfoCard
                            icon={<CalendarDays className="h-3.5 w-3.5" />}
                            label="Dibuat Pada"
                            value={formatIsoDateTime(item.created_at)}
                          />

                          <InfoCard
                            icon={<CalendarDays className="h-3.5 w-3.5" />}
                            label="Terakhir Diperbarui"
                            value={formatIsoDateTime(item.updated_at)}
                          />
                        </div>

                        <InfoCard
                          icon={<FileText className="h-3.5 w-3.5" />}
                          label="Agenda"
                          value={
                            <div className="text-center">{item.agenda || 'Tidak ada agenda'}</div>
                          }
                        />

                        {canManage ? (
                          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                            <Button
                              type="button"
                              variant="outline-black"
                              className="h-10 rounded-2xl"
                              onClick={() => onEdit(item)}
                            >
                              <Pencil className="mr-2 h-4 w-4" />
                              Edit Booking
                            </Button>

                            <Button
                              type="button"
                              variant="outline-black"
                              className="h-10 rounded-2xl border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
                              onClick={() => onDelete(item)}
                              disabled={deletingId === item.id}
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              {deletingId === item.id ? 'Menghapus...' : 'Hapus Booking'}
                            </Button>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <DialogFooter className="justify-center border-t border-black/10 pt-4">
          <Button
            type="button"
            variant="outline-black"
            className="h-10 rounded-xl px-8 text-sm"
            onClick={onClose}
          >
            Tutup
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
