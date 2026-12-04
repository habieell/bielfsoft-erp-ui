'use client';

// react
import React from 'react';

// next
import Image from 'next/image';

// types
import { AttendanceCorrectionAttachment } from '@/types/attendance-correction';

// components
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

// -----------------------------------------------------------------

type AttachmentDialogItem = {
  attachment?: AttendanceCorrectionAttachment;
} | null;

type AttachmentDialogState = {
  open: boolean;
  item: AttachmentDialogItem;
};

type Props = {
  state: AttachmentDialogState;
  onClose: () => void;
};

// -----------------------------------------------------------------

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

// -----------------------------------------------------------------

export default function AttachmentDialog({ state, onClose }: Props) {
  const attachment = state.item?.attachment || null;
  const href = resolveFileUrl(attachment?.url);
  const previewable = isImageFile(attachment?.url);

  return (
    <Dialog open={state.open} onOpenChange={() => {}}>
      <DialogContent
        hideCloseButton
        className="rounded-3xl p-0"
        style={{
          width: 'calc(100vw - 40px)',
          maxWidth: '720px',
        }}
      >
        <DialogHeader className="space-y-1 border-b border-black/10 pb-4">
          <DialogTitle className="text-center text-lg font-semibold text-black">
            Lampiran Koreksi Absensi
          </DialogTitle>
          <DialogDescription className="text-center text-sm text-black/50">
            Bukti lampiran pengajuan koreksi absensi.
          </DialogDescription>
        </DialogHeader>

        <div className="flex max-h-[68vh] items-center justify-center overflow-y-auto px-4 py-4 sm:px-5">
          {!attachment ? (
            <div className="min-h-44 rounded-2xl border border-dashed border-black/10 bg-black/2 px-4 text-center text-sm font-medium text-black/50">
              Tidak ada lampiran
            </div>
          ) : previewable ? (
            <div className="w-fit overflow-hidden rounded-2xl border border-black/10 bg-black/2">
              <Image
                src={href}
                alt={attachment.filename || 'Lampiran koreksi absensi'}
                width={1200}
                height={1200}
                className="h-auto max-h-[52vh] w-full object-contain"
              />
            </div>
          ) : (
            <div className="flex min-h-56 flex-col items-center justify-center rounded-2xl border border-dashed border-black/10 bg-black/2 px-4 text-center">
              <div className="text-sm font-semibold text-black">Preview tidak tersedia</div>
              <div className="mt-2 text-xs font-medium break-all text-black/45">{href}</div>
            </div>
          )}
        </div>

        <DialogFooter className="flex items-center justify-center border-t border-black/10 pt-4">
          <Button
            type="button"
            variant="outline-black"
            className="h-10 w-full rounded-xl px-4 text-sm sm:w-auto"
            onClick={onClose}
          >
            Tutup
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
