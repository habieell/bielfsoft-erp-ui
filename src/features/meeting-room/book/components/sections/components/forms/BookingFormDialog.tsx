'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircleIcon, Save, SendHorizontal } from 'lucide-react';

import {
  addMeetingRoomBooking,
  extractApiErrorMessage,
  updateMeetingRoomBooking,
} from '@/api/meeting-room-book';
import { MeetingRoomBookingItem, MeetingRoomOption } from '@/types/meeting-room-book';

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
import {
  isValidTimeValue,
  maskTimeInput,
  normalizeTimeValue,
  toDateInputValue,
  toTimeInputValue,
} from '@/utils/format-time';

type Props = {
  open: boolean;
  mode: 'create' | 'edit';
  item?: MeetingRoomBookingItem | null;
  defaultDate?: string;
  rooms: MeetingRoomOption[];
  roomsLoading?: boolean;
  defaultRoomId?: string;
  onClose: () => void;
  onSuccess?: () => void;
};

type FormState = {
  meeting_room_id: string;
  title: string;
  agenda: string;
  booking_date: string;
  start_time: string;
  end_time: string;
};

function getInitialMeetingRoomId(rooms?: MeetingRoomOption[], defaultRoomId?: string): string {
  if (defaultRoomId) return defaultRoomId;
  if (Array.isArray(rooms) && rooms.length > 0) return rooms[0]?.id || '';
  return '';
}

function getInitialBookingDate(item?: MeetingRoomBookingItem | null, defaultDate?: string): string {
  if (item?.start_at) return toDateInputValue(item.start_at);
  return defaultDate || '';
}

function getInitialForm(
  item?: MeetingRoomBookingItem | null,
  defaultDate?: string,
  rooms?: MeetingRoomOption[],
  defaultRoomId?: string
): FormState {
  return {
    meeting_room_id: getInitialMeetingRoomId(rooms, defaultRoomId),
    title: item?.title || '',
    agenda: item?.agenda || '',
    booking_date: getInitialBookingDate(item, defaultDate),
    start_time: item ? toTimeInputValue(item.start_at) : '',
    end_time: item ? toTimeInputValue(item.end_at) : '',
  };
}

export default function BookingFormDialog({
  open,
  mode,
  item,
  defaultDate,
  rooms,
  roomsLoading: _roomsLoading,
  defaultRoomId,
  onClose,
  onSuccess,
}: Props) {
  const [form, setForm] = useState<FormState>(
    getInitialForm(item, defaultDate, rooms, defaultRoomId)
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    setForm(getInitialForm(item, defaultDate, rooms, defaultRoomId));
    setErrorMessage('');
  }, [open, item, defaultDate, rooms, defaultRoomId]);

  const title = useMemo(
    () => (mode === 'create' ? 'Tambah Booking Ruang Meeting' : 'Edit Booking Ruang Meeting'),
    [mode]
  );

  const description = useMemo(
    () =>
      mode === 'create'
        ? 'Lengkapi data booking ruang meeting.'
        : 'Perbarui data booking ruang meeting.',
    [mode]
  );

  const submitLabel = useMemo(() => {
    if (isSubmitting) return 'Menyimpan...';
    return mode === 'create' ? 'Simpan Booking' : 'Update Booking';
  }, [isSubmitting, mode]);

  const selectedRoom = useMemo(() => {
    return rooms.find((room) => room.id === form.meeting_room_id) || rooms[0] || null;
  }, [rooms, form.meeting_room_id]);

  const canSubmit = Boolean(
    form.meeting_room_id &&
    form.title.trim() &&
    form.booking_date &&
    isValidTimeValue(form.start_time) &&
    isValidTimeValue(form.end_time) &&
    !isSubmitting
  );

  const handleClose = () => {
    if (isSubmitting) return;
    onClose();
  };

  const handleChangeStartTime = (value: string) => {
    setForm((prev) => ({
      ...prev,
      start_time: maskTimeInput(value),
    }));
  };

  const handleChangeEndTime = (value: string) => {
    setForm((prev) => ({
      ...prev,
      end_time: maskTimeInput(value),
    }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage('');

    if (!form.meeting_room_id) {
      setErrorMessage('Ruang meeting tidak tersedia.');
      return;
    }

    if (!form.title.trim()) {
      setErrorMessage('Judul booking wajib diisi.');
      return;
    }

    if (!form.booking_date) {
      setErrorMessage('Tanggal booking tidak ditemukan.');
      return;
    }

    if (!isValidTimeValue(form.start_time)) {
      setErrorMessage('Jam mulai wajib diisi dengan format HH:MM.');
      return;
    }

    if (!isValidTimeValue(form.end_time)) {
      setErrorMessage('Jam selesai wajib diisi dengan format HH:MM.');
      return;
    }

    const normalizedStartTime = normalizeTimeValue(form.start_time);
    const normalizedEndTime = normalizeTimeValue(form.end_time);

    if (normalizedStartTime >= normalizedEndTime) {
      setErrorMessage('Jam selesai harus lebih besar dari jam mulai.');
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        meeting_room_id: form.meeting_room_id,
        title: form.title.trim(),
        agenda: form.agenda.trim() || null,
        booking_date: form.booking_date,
        start_time: normalizedStartTime,
        end_time: normalizedEndTime,
      };

      if (mode === 'create') {
        await addMeetingRoomBooking(payload);
      } else {
        if (!item?.id) {
          setErrorMessage('Data booking tidak ditemukan.');
          setIsSubmitting(false);
          return;
        }

        await updateMeetingRoomBooking(item.id, payload);
      }

      onClose();
      onSuccess?.();
    } catch (error: any) {
      setErrorMessage(extractApiErrorMessage(error));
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
                  <Label htmlFor="booking-room">Ruang Meeting</Label>
                  <Select value={selectedRoom?.id || ''} disabled>
                    <SelectTrigger id="booking-room" className="h-10 rounded-2xl">
                      <SelectValue placeholder="Ruang meeting" />
                    </SelectTrigger>
                    <SelectContent>
                      {rooms.map((room) => (
                        <SelectItem key={room.id} value={room.id}>
                          {room.code} - {room.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>

                <Field className="space-y-1">
                  <Label htmlFor="booking-title">
                    Judul <span className="text-danger">*</span>
                  </Label>
                  <Input
                    id="booking-title"
                    value={form.title}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        title: e.target.value,
                      }))
                    }
                    placeholder="Masukkan judul booking"
                    disabled={isSubmitting}
                    className="h-10 rounded-2xl"
                  />
                </Field>

                <Field className="space-y-1">
                  <Label htmlFor="booking-agenda">Agenda</Label>
                  <Textarea
                    id="booking-agenda"
                    rows={4}
                    value={form.agenda}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        agenda: e.target.value,
                      }))
                    }
                    placeholder="Tulis agenda meeting..."
                    disabled={isSubmitting}
                    className="min-h-24 rounded-2xl"
                  />
                </Field>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <Field className="space-y-1">
                    <Label htmlFor="booking-start">
                      Jam Mulai <span className="text-danger">*</span>
                    </Label>
                    <Input
                      id="booking-start"
                      type="text"
                      inputMode="numeric"
                      maxLength={5}
                      value={form.start_time}
                      onChange={(e) => handleChangeStartTime(e.target.value)}
                      placeholder="08:00"
                      disabled={isSubmitting}
                      className="h-10 rounded-2xl"
                    />
                  </Field>

                  <Field className="space-y-1">
                    <Label htmlFor="booking-end">
                      Jam Selesai <span className="text-danger">*</span>
                    </Label>
                    <Input
                      id="booking-end"
                      type="text"
                      inputMode="numeric"
                      maxLength={5}
                      value={form.end_time}
                      onChange={(e) => handleChangeEndTime(e.target.value)}
                      placeholder="17:00"
                      disabled={isSubmitting}
                      className="h-10 rounded-2xl"
                    />
                  </Field>
                </div>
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
