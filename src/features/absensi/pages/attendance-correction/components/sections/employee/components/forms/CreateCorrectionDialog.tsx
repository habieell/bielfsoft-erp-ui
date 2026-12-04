'use client';

// react
import React, { ChangeEvent, useEffect, useRef, useState } from 'react';
import { AlertCircleIcon, Paperclip, SendHorizontal } from 'lucide-react';

// api
import { addAttendanceCorrection } from '@/api/attendance-correction';

// type
import {
  AttendanceCorrectionCreatePayload,
  AttendanceCorrectionTypeValue,
} from '@/types/attendance-correction';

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
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Field, FieldGroup } from '@/components/ui/field';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

// -----------------------------------------------------------------

type Props = {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
};

type FormState = {
  correction_type: AttendanceCorrectionTypeValue | '';
  correction_date: string;
  note: string;
  attachment: File | null;
};

function pad2(n: number) {
  return String(n).padStart(2, '0');
}

function getTodayDate() {
  const now = new Date();
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

function getInitialForm(): FormState {
  return {
    correction_type: '',
    correction_date: getTodayDate(),
    note: '',
    attachment: null,
  };
}

function RequiredLabel({ htmlFor, children }: { htmlFor: string; children: React.ReactNode }) {
  return (
    <Label htmlFor={htmlFor}>
      {children} <span className="text-danger">*</span>
    </Label>
  );
}

function extractErrorMessage(error: any) {
  const responseData = error?.response?.data;

  if (typeof responseData === 'string' && responseData.trim()) {
    return responseData;
  }

  if (responseData?.message && typeof responseData.message === 'string') {
    return responseData.message;
  }

  if (responseData?.error && typeof responseData.error === 'string') {
    return responseData.error;
  }

  if (Array.isArray(responseData?.errors) && responseData.errors.length > 0) {
    const firstError = responseData.errors[0];

    if (typeof firstError === 'string') {
      return firstError;
    }

    if (firstError?.message && typeof firstError.message === 'string') {
      return firstError.message;
    }
  }

  if (responseData?.errors && typeof responseData.errors === 'object') {
    const firstKey = Object.keys(responseData.errors)[0];
    const firstValue = responseData.errors[firstKey];

    if (Array.isArray(firstValue) && firstValue.length > 0) {
      return String(firstValue[0]);
    }

    if (typeof firstValue === 'string') {
      return firstValue;
    }
  }

  if (error?.message && typeof error.message === 'string') {
    return error.message;
  }

  return 'Terjadi kesalahan saat mengajukan koreksi absensi.';
}

// -----------------------------------------------------------------

export default function CreateCorrectionDialog({ open, onClose, onSuccess }: Props) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // state
  const [form, setForm] = useState<FormState>(getInitialForm());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    setForm(getInitialForm());
    setErrorMessage('');

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, [open]);

  // -----------------------------------------------------------------

  const handleClose = () => {
    if (isSubmitting) return;
    onClose();
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.currentTarget.files?.[0] || null;

    setForm((prev) => ({
      ...prev,
      attachment: file,
    }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage('');

    if (!form.correction_type) {
      setErrorMessage('Jenis koreksi wajib dipilih.');
      return;
    }

    if (!form.correction_date) {
      setErrorMessage('Tanggal koreksi wajib diisi.');
      return;
    }

    if (!form.note.trim()) {
      setErrorMessage('Catatan wajib diisi.');
      return;
    }

    setIsSubmitting(true);

    try {
      const payload: AttendanceCorrectionCreatePayload = {
        correction_type: form.correction_type,
        correction_date: form.correction_date,
        note: form.note.trim(),
        attachment: form.attachment,
      };

      await addAttendanceCorrection(payload);

      onClose();
      onSuccess?.();
    } catch (error: any) {
      setErrorMessage(extractErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  // -----------------------------------------------------------------

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent
        hideCloseButton
        className="overflow-hidden rounded-3xl p-0"
        style={{
          width: 'calc(100vw - 32px)',
          maxWidth: '560px',
        }}
      >
        <form onSubmit={handleSubmit} className="space-y-0">
          <DialogHeader className="space-y-1 border-b border-black/10 pb-4">
            <DialogTitle className="text-center text-lg font-semibold text-black">
              Ajukan Koreksi Absensi
            </DialogTitle>
            <DialogDescription className="text-center text-sm text-black/50">
              Lengkapi data koreksi absensi untuk diajukan ke HR.
            </DialogDescription>
          </DialogHeader>

          <div className="max-h-[60vh] overflow-y-auto px-4">
            <div className="space-y-3 py-4">
              {errorMessage ? (
                <Alert variant="destructive">
                  <AlertCircleIcon className="h-4 w-4" />
                  <AlertTitle>Pengajuan gagal</AlertTitle>
                  <AlertDescription>{errorMessage}</AlertDescription>
                </Alert>
              ) : null}

              <FieldGroup className="w-full gap-5">
                <Field className="relative z-70 space-y-2">
                  <RequiredLabel htmlFor="correction-type">Jenis Koreksi</RequiredLabel>
                  <Select
                    value={form.correction_type || undefined}
                    onValueChange={(value) =>
                      setForm((prev) => ({
                        ...prev,
                        correction_type: value as AttendanceCorrectionTypeValue,
                      }))
                    }
                    disabled={isSubmitting}
                  >
                    <SelectTrigger id="correction-type" className="h-10 w-full rounded-2xl">
                      <SelectValue placeholder="Pilih jenis koreksi" />
                    </SelectTrigger>
                    <SelectContent className="z-80">
                      <SelectItem value="LATE">Koreksi Telat</SelectItem>
                      <SelectItem value="ABSENT">Koreksi Tidak Absen</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>

                <Field className="space-y-1">
                  <RequiredLabel htmlFor="correction-date">Tanggal Koreksi</RequiredLabel>
                  <Input
                    id="correction-date"
                    type="date"
                    value={form.correction_date}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        correction_date: e.target.value,
                      }))
                    }
                    max={getTodayDate()}
                    disabled={isSubmitting}
                    className="h-10 rounded-2xl"
                  />
                </Field>

                <Field className="space-y-1">
                  <RequiredLabel htmlFor="correction-note">Catatan</RequiredLabel>
                  <Textarea
                    id="correction-note"
                    rows={4}
                    value={form.note}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        note: e.target.value,
                      }))
                    }
                    placeholder="Tulis alasan pengajuan koreksi absensi..."
                    disabled={isSubmitting}
                    className="min-h-24 rounded-2xl"
                  />
                </Field>

                <Field className="space-y-1">
                  <Label htmlFor="correction-attachment">Lampiran Bukti</Label>

                  <div className="rounded-3xl border border-black/10 bg-black/2 p-4">
                    <label className="flex w-full cursor-pointer items-center gap-3 rounded-2xl border border-dashed border-black/10 bg-white px-3 py-3 shadow-[0_10px_30px_rgba(0,0,0,0.04)]">
                      <input
                        ref={fileInputRef}
                        id="correction-attachment"
                        type="file"
                        className="sr-only"
                        accept="image/*,.pdf,.doc,.docx"
                        disabled={isSubmitting}
                        onChange={handleFileChange}
                      />

                      <div className="flex min-w-0 flex-1 items-center gap-2">
                        <Paperclip className="h-4 w-4 shrink-0 text-black/60" />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-black/50">Pilih file</div>
                          <div className="truncate text-sm font-semibold text-black/70">
                            {form.attachment?.name || 'Tidak ada file dipilih'}
                          </div>
                        </div>
                      </div>

                      <span className="shrink-0 rounded-xl border border-black/10 bg-black/3 px-3 py-2 text-xs font-semibold text-black/70">
                        Choose
                      </span>
                    </label>
                  </div>
                </Field>
              </FieldGroup>
            </div>
          </div>

          <DialogFooter className="gap-3 border-t border-black/10 pt-4">
            <Button type="submit" variant="black" disabled={isSubmitting} size="large">
              {isSubmitting ? 'Menyimpan...' : 'Ajukan Koreksi'}
              <SendHorizontal className="mr-2 h-4 w-4" />
            </Button>

            <Button
              type="button"
              variant="outline-black"
              onClick={handleClose}
              disabled={isSubmitting}
              size="large"
            >
              Batal
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
