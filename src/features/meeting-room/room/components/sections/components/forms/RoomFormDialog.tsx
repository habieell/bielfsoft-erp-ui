'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircleIcon, Save, SendHorizontal } from 'lucide-react';

import { addMeetingRoom, updateMeetingRoom } from '@/api/meeting-room';
import { MeetingRoomStatus, MeetingRoomType } from '@/types/meeting-room';
import { ICompany, IOffice } from '@/types/company';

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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

type Props = {
  open: boolean;
  mode: 'create' | 'edit';
  item?: MeetingRoomType | null;
  companyOptions: ICompany[];
  officeOptions: IOffice[];
  companyLoading?: boolean;
  officeLoading?: boolean;
  onCompanyChange?: (companyId?: string) => void;
  onClose: () => void;
  onSuccess?: () => void;
};

type FormState = {
  company_id: string;
  office_id: string;
  code: string;
  name: string;
  description: string;
  capacity: string;
  floor: string;
  status: MeetingRoomStatus;
};

function getInitialForm(item?: MeetingRoomType | null): FormState {
  return {
    company_id: item?.company?.id || '',
    office_id: item?.office?.id || '',
    code: item?.code || '',
    name: item?.name || '',
    description: item?.description || '',
    capacity: item?.capacity != null ? String(item.capacity) : '',
    floor: item?.floor || '',
    status: item?.status || 'ACTIVE',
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

  return 'Terjadi kesalahan saat menyimpan ruang meeting.';
}

function OptionalLabel({ htmlFor, children }: { htmlFor: string; children: React.ReactNode }) {
  return (
    <Label htmlFor={htmlFor}>
      {children} <span className="text-black/45">(Opsional)</span>
    </Label>
  );
}

export default function RoomFormDialog({
  open,
  mode,
  item,
  companyOptions,
  officeOptions,
  companyLoading,
  officeLoading,
  onCompanyChange,
  onClose,
  onSuccess,
}: Props) {
  const [form, setForm] = useState<FormState>(getInitialForm(item));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    const next = getInitialForm(item);
    setForm(next);
    setErrorMessage('');
    onCompanyChange?.(next.company_id || undefined);
  }, [open, item, onCompanyChange]);

  const title = useMemo(
    () => (mode === 'create' ? 'Tambah Ruang Meeting' : 'Edit Ruang Meeting'),
    [mode]
  );

  const description = useMemo(
    () =>
      mode === 'create' ? 'Lengkapi data ruang meeting baru.' : 'Perbarui data ruang meeting.',
    [mode]
  );

  const submitLabel = useMemo(() => {
    if (isSubmitting) return 'Menyimpan...';
    return mode === 'create' ? 'Simpan Ruang' : 'Update Ruang';
  }, [isSubmitting, mode]);

  const canSubmit = Boolean(form.code.trim() && form.name.trim() && form.status && !isSubmitting);

  const handleClose = () => {
    if (isSubmitting) return;
    onClose();
  };

  const handleCompanyChange = (value: string) => {
    const nextCompanyId = value === 'NONE' ? '' : value;

    setForm((prev) => ({
      ...prev,
      company_id: nextCompanyId,
      office_id: '',
    }));

    onCompanyChange?.(nextCompanyId || undefined);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage('');

    if (!form.code.trim()) {
      setErrorMessage('Kode wajib diisi.');
      return;
    }

    if (!form.name.trim()) {
      setErrorMessage('Nama ruang meeting wajib diisi.');
      return;
    }

    if (!form.status) {
      setErrorMessage('Status wajib dipilih.');
      return;
    }

    const capacityValue =
      form.capacity.trim() === ''
        ? null
        : Number.isNaN(Number(form.capacity))
          ? null
          : Number(form.capacity);

    if (form.capacity.trim() !== '' && capacityValue !== null && capacityValue < 0) {
      setErrorMessage('Kapasitas tidak boleh kurang dari 0.');
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        office_id: form.office_id || null,
        code: form.code.trim(),
        name: form.name.trim(),
        description: form.description.trim() || null,
        capacity: capacityValue,
        floor: form.floor.trim() || null,
        status: form.status,
      };

      if (mode === 'create') {
        await addMeetingRoom(payload);
      } else {
        if (!item?.id) {
          setErrorMessage('Data ruang meeting tidak ditemukan.');
          setIsSubmitting(false);
          return;
        }

        await updateMeetingRoom(item.id, payload);
      }

      onClose();
      onSuccess?.();
    } catch (error: any) {
      setErrorMessage(extractErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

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
              {title}
            </DialogTitle>
            <DialogDescription className="text-center text-sm text-black/50">
              {description}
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
                <Field className="space-y-1">
                  <OptionalLabel htmlFor="room-company">Perusahaan</OptionalLabel>
                  <Select
                    value={form.company_id || 'NONE'}
                    onValueChange={handleCompanyChange}
                    disabled={isSubmitting || companyLoading}
                  >
                    <SelectTrigger id="room-company" className="h-10 rounded-2xl">
                      <SelectValue placeholder="Pilih perusahaan" />
                    </SelectTrigger>
                    <SelectContent className="z-80">
                      <SelectItem value="NONE">Tanpa perusahaan</SelectItem>
                      {companyOptions.map((company) => (
                        <SelectItem key={company.id} value={company.id}>
                          {company.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>

                <Field className="space-y-1">
                  <OptionalLabel htmlFor="room-office">Office</OptionalLabel>
                  <Select
                    value={form.office_id || 'NONE'}
                    onValueChange={(value) =>
                      setForm((prev) => ({
                        ...prev,
                        office_id: value === 'NONE' ? '' : value,
                      }))
                    }
                    disabled={isSubmitting || officeLoading}
                  >
                    <SelectTrigger id="room-office" className="h-10 rounded-2xl">
                      <SelectValue placeholder="Pilih office" />
                    </SelectTrigger>
                    <SelectContent className="z-80">
                      <SelectItem value="NONE">Tanpa office</SelectItem>
                      {officeOptions.map((office) => (
                        <SelectItem key={office.id} value={office.id}>
                          {office.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>

                <Field className="space-y-1">
                  <Label htmlFor="room-code">
                    Kode <span className="text-danger">*</span>
                  </Label>
                  <Input
                    id="room-code"
                    value={form.code}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        code: e.target.value,
                      }))
                    }
                    placeholder="Contoh: MR-01"
                    disabled={isSubmitting}
                    className="h-10 rounded-2xl"
                  />
                </Field>

                <Field className="space-y-1">
                  <Label htmlFor="room-name">
                    Nama Ruang <span className="text-danger">*</span>
                  </Label>
                  <Input
                    id="room-name"
                    value={form.name}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        name: e.target.value,
                      }))
                    }
                    placeholder="Masukkan nama ruang meeting"
                    disabled={isSubmitting}
                    className="h-10 rounded-2xl"
                  />
                </Field>

                <Field className="space-y-1">
                  <Label htmlFor="room-description">Deskripsi</Label>
                  <Textarea
                    id="room-description"
                    rows={4}
                    value={form.description}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        description: e.target.value,
                      }))
                    }
                    placeholder="Tulis deskripsi ruang meeting..."
                    disabled={isSubmitting}
                    className="min-h-24 rounded-2xl"
                  />
                </Field>

                <Field className="space-y-1">
                  <Label htmlFor="room-capacity">Kapasitas</Label>
                  <Input
                    id="room-capacity"
                    type="number"
                    min={0}
                    value={form.capacity}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        capacity: e.target.value,
                      }))
                    }
                    placeholder="Masukkan kapasitas"
                    disabled={isSubmitting}
                    className="h-10 rounded-2xl"
                  />
                </Field>

                <Field className="space-y-1">
                  <Label htmlFor="room-floor">Lantai</Label>
                  <Input
                    id="room-floor"
                    value={form.floor}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        floor: e.target.value,
                      }))
                    }
                    placeholder="Contoh: Lantai 2"
                    disabled={isSubmitting}
                    className="h-10 rounded-2xl"
                  />
                </Field>

                <Field className="relative z-70 space-y-2">
                  <Label htmlFor="room-status">
                    Status <span className="text-danger">*</span>
                  </Label>
                  <Select
                    value={form.status}
                    onValueChange={(value) =>
                      setForm((prev) => ({
                        ...prev,
                        status: value as MeetingRoomStatus,
                      }))
                    }
                    disabled={isSubmitting}
                  >
                    <SelectTrigger id="room-status" className="h-10 w-full rounded-2xl">
                      <SelectValue placeholder="Pilih status" />
                    </SelectTrigger>
                    <SelectContent className="z-80">
                      <SelectItem value="ACTIVE">Aktif</SelectItem>
                      <SelectItem value="INACTIVE">Tidak Aktif</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
              </FieldGroup>
            </div>
          </div>

          <DialogFooter className="gap-3 border-t border-black/10 pt-4">
            <Button type="submit" variant="black" disabled={!canSubmit} size="large">
              {mode === 'create' ? (
                <SendHorizontal className="mr-2 h-4 w-4" />
              ) : (
                <Save className="mr-2 h-4 w-4" />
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
