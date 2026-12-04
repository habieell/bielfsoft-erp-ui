'use client';

import React from 'react';
import Image from 'next/image';

import { AttedanceCorrectionType } from '@/types/attendance-correction';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

import { formatIsoDate, formatIsoDateTime } from '@/utils/format-time';

type DetailDialogItem = AttedanceCorrectionType | null;

type DetailDialogState = {
  open: boolean;
  item: DetailDialogItem;
};

type Props = {
  state: DetailDialogState;
  onClose: () => void;
};

function formatCorrectionTypeLabel(type?: string | null) {
  if (!type) return '-';

  const map: Record<string, string> = {
    LATE: 'Koreksi Telat',
    ABSENT: 'Koreksi Tidak Absen',
  };

  return map[type] || type;
}

function formatPunchStatusLabel(status?: string | null) {
  if (!status) return '-';

  const map: Record<string, string> = {
    ON_TIME: 'Tepat Waktu',
    LATE: 'Terlambat',
    GO_HOME_EARLY: 'Pulang Cepat',
    ABSENT: 'Tidak Hadir',
    EARLY_LEAVE: 'Pulang Cepat',
    HOLIDAY_WORK: 'Masuk Hari Libur',
    OUT_OF_SCHEDULE: 'Di Luar Jadwal',
  };

  return map[status] || status;
}

function formatDayStatusLabel(status?: string | null) {
  if (!status) return '-';

  const map: Record<string, string> = {
    PRESENT: 'Hadir',
    ABSENT: 'Tidak Hadir',
    ON_LEAVE: 'Cuti',
    ON_PERMIT: 'Izin',
    ON_TRIP: 'Dinas',
    SICK: 'Sakit',
    OFFSITE: 'Offsite',
    COMPENSATION: 'Kompensasi',
  };

  return map[status] || status;
}

function formatStatusLabel(status?: string | null) {
  if (!status) return '-';

  const map: Record<string, string> = {
    SUBMITTED: 'Diajukan',
    APPROVED: 'Disetujui',
    REJECTED: 'Ditolak',
  };

  return map[status] || status;
}

function resolveFileUrl(path?: string | null) {
  if (!path) return '#';
  if (/^https?:\/\//i.test(path)) return path;

  const rawBase = String(process.env.NEXT_PUBLIC_HRIS_CDN_BASE || '').trim();
  if (!rawBase) return path;

  const normalizedBase = rawBase.replace(/\/+$/, '');
  const baseWithoutDuplicateBucket = normalizedBase.replace(/\/jkerp-erp$/, '');
  const normalizedPath = String(path).replace(/^\/+/, '');

  return `${baseWithoutDuplicateBucket}/${normalizedPath}`;
}

function isImageFile(path?: string | null) {
  if (!path) return false;
  return /\.(jpg|jpeg|png|webp|gif|bmp|svg)$/i.test(path);
}

function StatusBadge({ value }: { value?: string | null }) {
  const styles: Record<string, string> = {
    SUBMITTED: 'border-black/15 bg-white text-black',
    APPROVED: 'border-emerald-200 bg-success-light text-emerald-700',
    REJECTED: 'border-red-200 bg-danger-light text-red-700',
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
  const attachment = item?.attachment || null;
  const href = resolveFileUrl(attachment?.url);
  const previewable = isImageFile(attachment?.url);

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
            Detail Koreksi Absensi
          </DialogTitle>
          <DialogDescription className="text-center text-sm text-black/50">
            Informasi lengkap pengajuan koreksi absensi.
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[68vh] overflow-y-auto px-4 py-4 sm:px-5">
          {item ? (
            <div className="space-y-4">
              <DetailRow label="Tanggal Koreksi" value={formatIsoDate(item.correction_date)} />
              <DetailRow
                label="Jenis Koreksi"
                value={formatCorrectionTypeLabel(item.correction_type)}
              />
              <DetailRow label="Status" value={<StatusBadge value={item.status} />} />
              <DetailRow
                label="Status Absensi"
                value={formatPunchStatusLabel(item.attendance?.punch_status)}
              />
              <DetailRow
                label="Status Hari"
                value={formatDayStatusLabel(item.attendance?.day_status)}
              />
              <DetailRow label="Catatan" value={item.note || '-'} />
              <DetailRow label="Dibuat" value={formatIsoDateTime(item.created_at)} />
              <DetailRow label="Diperbarui" value={formatIsoDateTime(item.updated_at)} />

              {item.approved_at ? (
                <DetailRow label="Disetujui Pada" value={formatIsoDateTime(item.approved_at)} />
              ) : null}

              {item.rejected_at ? (
                <>
                  <DetailRow label="Ditolak Pada" value={formatIsoDateTime(item.rejected_at)} />
                  <DetailRow label="Alasan Penolakan" value={item.reject_reason || '-'} />
                </>
              ) : null}

              {attachment ? (
                <div className="space-y-3 border-t border-black/10 pt-4">
                  <div className="text-center text-sm font-semibold text-black">Lampiran</div>

                  {previewable ? (
                    <div className="flex justify-center">
                      <div className="overflow-hidden rounded-2xl border border-black/10 bg-black/2">
                        <Image
                          src={href}
                          alt={attachment.filename || 'Lampiran koreksi absensi'}
                          width={900}
                          height={900}
                          className="h-auto max-h-[34vh] w-auto max-w-full object-contain"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="flex min-h-44 flex-col items-center justify-center rounded-2xl border border-dashed border-black/10 bg-black/2 px-4 text-center">
                      <div className="text-sm font-semibold text-black">Preview tidak tersedia</div>
                      <div className="mt-2 text-xs font-medium break-all text-black/45">{href}</div>
                    </div>
                  )}
                </div>
              ) : null}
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
