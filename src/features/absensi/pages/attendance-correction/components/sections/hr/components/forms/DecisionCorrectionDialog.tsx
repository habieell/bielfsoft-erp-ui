'use client';

// react
import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircleIcon, CheckCircle2, CircleX } from 'lucide-react';

// api
import {
  approveAttendanceCorrection,
  rejectAttendanceCorrection,
} from '@/api/attendance-correction';

// components
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Field, FieldGroup } from '@/components/ui/field';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

// ----------------------------------------------------------------------

type DecisionType = 'APPROVE' | 'REJECT' | '';

type Props = {
  open: boolean;
  correctionId?: string | null;
  onClose: () => void;
  onSuccess?: () => void;
};

type DecisionNotesState = {
  APPROVE: string;
  REJECT: string;
};

type FormState = {
  decision: DecisionType;
  notes: DecisionNotesState;
};

// ----------------------------------------------------------------------

const APPROVE_TEMPLATE = 'Pengajuan koreksi absensi disetujui.';
const REJECT_TEMPLATE = 'Pengajuan ditolak karena bukti yang dilampirkan belum sesuai.';

function getInitialForm(): FormState {
  return {
    decision: '',
    notes: {
      APPROVE: APPROVE_TEMPLATE,
      REJECT: REJECT_TEMPLATE,
    },
  };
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

  return 'Terjadi kesalahan saat memproses keputusan koreksi absensi.';
}

// ----------------------------------------------------------------------

function DecisionCorrectionDialog({ open, correctionId, onClose, onSuccess }: Props) {
  const [form, setForm] = useState<FormState>(getInitialForm());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    setForm(getInitialForm());
    setErrorMessage('');
  }, [open]);

  const activeNote = useMemo(() => {
    if (!form.decision) return '';
    return form.notes[form.decision];
  }, [form.decision, form.notes]);

  const canSubmit = Boolean(form.decision && activeNote.trim() && correctionId && !isSubmitting);

  const handleClose = () => {
    if (isSubmitting) return;
    onClose();
  };

  const handleDecisionChange = (value: string) => {
    const nextDecision = value as DecisionType;

    setForm((prev) => ({
      ...prev,
      decision: nextDecision,
    }));

    setErrorMessage('');
  };

  const handleNoteChange = (value: string) => {
    if (!form.decision) return;

    setForm((prev) => ({
      ...prev,
      notes: {
        ...prev.notes,
        [form.decision]: value,
      },
    }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage('');

    if (!correctionId) {
      setErrorMessage('Data pengajuan tidak ditemukan.');
      return;
    }

    if (!form.decision) {
      setErrorMessage('Keputusan wajib dipilih.');
      return;
    }

    if (!activeNote.trim()) {
      setErrorMessage(
        form.decision === 'APPROVE'
          ? 'Catatan persetujuan wajib diisi.'
          : 'Alasan penolakan wajib diisi.'
      );
      return;
    }

    setIsSubmitting(true);

    try {
      if (form.decision === 'APPROVE') {
        await approveAttendanceCorrection(correctionId, {
          note: form.notes.APPROVE.trim(),
        });
      } else {
        await rejectAttendanceCorrection(correctionId, {
          note: form.notes.REJECT.trim(),
        });
      }

      onClose();
      onSuccess?.();
    } catch (error: any) {
      setErrorMessage(extractErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const submitLabel =
    form.decision === 'REJECT'
      ? isSubmitting
        ? 'Menyimpan...'
        : 'Tolak'
      : isSubmitting
        ? 'Menyimpan...'
        : 'Simpan Keputusan';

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
              Keputusan Koreksi Absensi
            </DialogTitle>
            <DialogDescription className="text-center text-sm text-black/50">
              Pilih keputusan lalu isi catatan untuk pengajuan koreksi absensi.
            </DialogDescription>
          </DialogHeader>

          <div className="max-h-[60vh] overflow-y-auto px-4">
            <div className="space-y-3 py-4">
              {errorMessage ? (
                <Alert variant="destructive">
                  <AlertCircleIcon className="h-4 w-4" />
                  <AlertTitle>Proses gagal</AlertTitle>
                  <AlertDescription>{errorMessage}</AlertDescription>
                </Alert>
              ) : null}

              <FieldGroup className="w-full gap-5">
                <Field className="space-y-2">
                  <Label htmlFor="decision-type">
                    Keputusan <span className="text-danger">*</span>
                  </Label>

                  <Select
                    value={form.decision || undefined}
                    onValueChange={handleDecisionChange}
                    disabled={isSubmitting}
                  >
                    <SelectTrigger id="decision-type" className="h-10 w-full rounded-2xl">
                      <SelectValue placeholder="Pilih keputusan" />
                    </SelectTrigger>
                    <SelectContent className="z-80">
                      <SelectItem value="APPROVE">Setujui</SelectItem>
                      <SelectItem value="REJECT">Tolak</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>

                {form.decision ? (
                  <Field className="space-y-1">
                    <Label htmlFor="decision-note">
                      {form.decision === 'REJECT' ? 'Alasan Penolakan' : 'Catatan'}{' '}
                      <span className="text-danger">*</span>
                    </Label>

                    <Textarea
                      id="decision-note"
                      rows={4}
                      value={activeNote}
                      onChange={(e) => handleNoteChange(e.target.value)}
                      placeholder={
                        form.decision === 'REJECT'
                          ? 'Tulis alasan penolakan...'
                          : 'Tulis catatan keputusan...'
                      }
                      disabled={isSubmitting}
                      className="min-h-24 rounded-2xl"
                    />
                  </Field>
                ) : null}
              </FieldGroup>
            </div>
          </div>

          <DialogFooter className="gap-3 border-t border-black/10 pt-4">
            <Button type="submit" variant="black" disabled={!canSubmit} size="large">
              {form.decision === 'REJECT' ? (
                <CircleX className="mr-2 h-4 w-4" />
              ) : (
                <CheckCircle2 className="mr-2 h-4 w-4" />
              )}
              {submitLabel}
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

export default DecisionCorrectionDialog;
