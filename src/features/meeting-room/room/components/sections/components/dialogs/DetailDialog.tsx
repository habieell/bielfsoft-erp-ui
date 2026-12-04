'use client';

import React from 'react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

import { MeetingRoomType } from '@/types/meeting-room';
import { formatIsoDateTime } from '@/utils/format-time';

type DetailDialogItem = MeetingRoomType | null;

type DetailDialogState = {
  open: boolean;
  item: DetailDialogItem;
};

type Props = {
  state: DetailDialogState;
  onClose: () => void;
};

function formatStatusLabel(status?: string | null) {
  if (!status) return '-';

  const map: Record<string, string> = {
    ACTIVE: 'Aktif',
    INACTIVE: 'Tidak Aktif',
  };

  return map[status] || status;
}

function StatusBadge({ value }: { value?: string | null }) {
  const styles: Record<string, string> = {
    ACTIVE: 'border-emerald-200 bg-success text-emerald-700',
    INACTIVE: 'border-red-200 bg-danger text-red-700',
  };

  return (
    <span
      className={`inline-flex items-center justify-center rounded-full border px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${
        styles[value || ''] || 'border-black/10 bg-black/5 text-black/70'
      }`}
    >
      {formatStatusLabel(value)}
    </span>
  );
}

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-[180px_minmax(0,1fr)] sm:items-start sm:gap-4">
      <div className="text-xs leading-5 font-semibold tracking-wide text-black/45 uppercase">
        {label}
      </div>
      <div className="text-sm leading-6 font-medium wrap-break-word text-black">{value}</div>
    </div>
  );
}

export default function DetailDialog({ state, onClose }: Props) {
  const item = state.item;

  return (
    <Dialog open={state.open} onOpenChange={() => {}}>
      <DialogContent
        hideCloseButton
        className="overflow-hidden rounded-3xl p-0"
        style={{
          width: 'calc(100vw - 40px)',
          maxWidth: '680px',
        }}
      >
        <DialogHeader className="border-b border-black/10 pb-4">
          <DialogTitle className="text-center text-lg font-semibold text-black">
            Detail Ruang Meeting
          </DialogTitle>
          <DialogDescription className="text-center text-sm text-black/50">
            Informasi lengkap ruang meeting.
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[68vh] overflow-y-auto px-4 py-4 sm:px-5">
          {item ? (
            <div className="space-y-4">
              <DetailRow label="Kode" value={item.code || '-'} />
              <DetailRow label="Nama Ruang" value={item.name || '-'} />
              <DetailRow label="Deskripsi" value={item.description || '-'} />
              <DetailRow label="Kapasitas" value={item.capacity ?? '-'} />
              <DetailRow label="Perusahaan" value={item.company?.name || '-'} />
              <DetailRow label="Office" value={item.office?.name || '-'} />
              <DetailRow label="Lantai" value={item.floor || '-'} />
              <DetailRow label="Status" value={<StatusBadge value={item.status} />} />
              <DetailRow label="Dibuat Pada" value={formatIsoDateTime(item.created_at)} />
              <DetailRow label="Diperbarui Pada" value={formatIsoDateTime(item.updated_at)} />
            </div>
          ) : null}
        </div>

        <DialogFooter className="justify-center border-t border-black/10 pt-4">
          <Button
            type="button"
            variant="outline-black"
            className="h-10 rounded-xl px-6 text-sm"
            onClick={onClose}
          >
            Tutup
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
