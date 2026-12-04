// ui-hris/src/features/absensi/pages/compensation/components/modals/EditCompensationModal.tsx
'use client';

import React, { useCallback, useMemo } from 'react';
import { X, Pencil } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';

import CompensationForm from '../forms/CompensationForm';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;

  id?: string | null;
  compensationId?: string | null;

  onSaved?: (result: any) => void;
};

export default function EditCompensationModal({
  open,
  onOpenChange,
  id,
  compensationId,
  onSaved,
}: Props) {
  const effectiveId = useMemo(
    () => ((id ?? compensationId) ? String(id ?? compensationId) : ''),
    [id, compensationId]
  );

  const handleClose = useCallback(() => {
    onOpenChange(false);
  }, [onOpenChange]);

  const handleSuccess = useCallback(
    (res: any) => {
      onSaved?.(res);
      onOpenChange(false);
    },
    [onSaved, onOpenChange]
  );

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
        {/* Header */}
        <div className="border-b border-black/10 bg-white px-5 py-4 sm:px-6">
          <DialogHeader>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <DialogTitle className="flex items-center gap-2 truncate text-base font-semibold text-black sm:text-lg">
                  <span className="flex h-9 w-9 items-center justify-center rounded-2xl border border-black/10 bg-black/[0.03]">
                    <Pencil className="h-5 w-5 text-black/70" />
                  </span>
                  Edit Compensation
                </DialogTitle>
                <DialogDescription className="text-xs font-medium text-black/50 sm:text-sm">
                  Perbarui informasi event, tanggal, dan anggota kompensasi.
                </DialogDescription>
              </div>

              <Button
                type="button"
                variant="outline-general"
                size="small"
                className="h-10 rounded-2xl"
                onClick={handleClose}
              >
                <X className="mr-1 h-4 w-4" />
                Tutup
              </Button>
            </div>
          </DialogHeader>
        </div>

        {/* Body scroll */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {!effectiveId ? (
            <div className="rounded-2xl border border-black/10 bg-black/[0.03] px-4 py-3 text-sm font-semibold text-black/55">
              ID compensation tidak ditemukan.
            </div>
          ) : (
            <CompensationForm
              mode="edit"
              id={effectiveId}
              onSuccess={handleSuccess}
              onCancel={handleClose}
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
