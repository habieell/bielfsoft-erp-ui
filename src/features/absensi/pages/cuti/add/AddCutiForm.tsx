// ui-hris\src\features\absensi\pages\cuti\add\AddCutiForm.tsx

'use client';

import { ChangeEvent, FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CalendarDays, Paperclip, Sparkles, Info, Trash2, X } from 'lucide-react';

import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import { Calendar } from '@/components/ui/calendar';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

import type { LeaveTypeCode } from '@/types/leave';
import type { LeaveTypeRow } from '@/api/leave';

/* =========================
 * Date helpers (calendar-safe)
 * ========================= */
function pad2(n: number) {
  return String(n).padStart(2, '0');
}
function isoToLocalDate(iso: string) {
  const [y, m, d] = String(iso)
    .split('-')
    .map((x) => Number(x));
  if (!y || !m || !d) return null;
  const dt = new Date(y, m - 1, d);
  if (Number.isNaN(dt.getTime())) return null;
  return dt;
}
function localDateToISO(dt: Date) {
  return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`;
}
function uniqSortISO(list: string[]) {
  return Array.from(new Set((list || []).filter(Boolean))).sort();
}
function toID(iso: string) {
  const d = isoToLocalDate(iso);
  if (!d) return iso;
  return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
}

/* =========================
 * Calendar classNames: responsive (no offside)
 * - pakai grid cols-7 biar auto fit semua lebar layar
 * ========================= */
const calendarClassNames = {
  months: 'flex flex-col gap-4 w-full',
  month: 'space-y-4 w-full',
  caption: 'relative flex items-center justify-center pt-1',
  caption_label: 'text-sm font-semibold text-black/80',
  nav: 'flex items-center gap-1',
  nav_button:
    'inline-flex h-8 w-8 items-center justify-center rounded-xl border border-black/10 bg-white text-black/70 shadow-sm hover:bg-black/[0.04]',
  nav_button_previous: 'absolute left-1',
  nav_button_next: 'absolute right-1',
  table: 'w-full border-collapse',
  head_row: 'grid grid-cols-7 w-full',
  head_cell: 'text-center text-[11px] font-semibold text-black/50',
  row: 'mt-2 grid grid-cols-7 w-full',
  cell: 'p-0 text-center [&:has([aria-selected])]:bg-black/[0.04] first:[&:has([aria-selected])]:rounded-l-xl last:[&:has([aria-selected])]:rounded-r-xl',
  day: 'h-9 w-full rounded-xl font-semibold text-black/80 hover:bg-black/[0.06] focus:bg-black/[0.06] sm:h-10',
  day_selected:
    'bg-black text-white hover:bg-black hover:text-white focus:bg-black focus:text-white',
  day_today: 'bg-black/[0.06] text-black',
  day_outside: 'text-black/30 opacity-50 aria-selected:bg-black/[0.03] aria-selected:text-black/40',
  day_disabled: 'text-black/20 opacity-40',
  day_hidden: 'invisible',
} as const;

export type AddCutiFormProps = {
  jenis: LeaveTypeCode;
  dates: string[]; // YYYY-MM-DD (multi)
  keterangan: string;
  lampiran: File[];

  submitting: boolean;
  totalHari: number;
  canSubmit: boolean;

  leaveTypes: LeaveTypeRow[];
  leaveTypesLoading?: boolean;

  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  onChangeJenis: (code: LeaveTypeCode) => void;
  onChangeDates: (next: string[]) => void;
  onChangeKeterangan: (value: string) => void;
  onChangeLampiran: (files: File[]) => void;
};

export default function AddCutiForm(props: AddCutiFormProps) {
  const {
    jenis,
    dates,
    keterangan,
    lampiran,
    submitting,
    totalHari,
    canSubmit,
    leaveTypes,
    leaveTypesLoading,
    onSubmit,
    onChangeJenis,
    onChangeDates,
    onChangeKeterangan,
    onChangeLampiran,
  } = props;

  const [openCalendar, setOpenCalendar] = useState(false);

  /* =========================
   * Keterangan debounce (biar nggak ngelag)
   * ========================= */
  const [localKet, setLocalKet] = useState(keterangan);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => setLocalKet(keterangan), [keterangan]);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => onChangeKeterangan(localKet), 350);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [localKet, onChangeKeterangan]);

  /* =========================
   * Labels
   * ========================= */
  const jenisLabel = useMemo(() => {
    return leaveTypes.find((t) => t.code === jenis)?.name ?? (jenis as any) ?? '—';
  }, [jenis, leaveTypes]);

  const sortedDates = useMemo(() => uniqSortISO(dates), [dates]);

  const rangeLabel = useMemo(() => {
    if (!sortedDates.length) return 'Belum ada tanggal';
    const first = sortedDates[0];
    const last = sortedDates[sortedDates.length - 1];
    if (first === last) return toID(first);
    return `${toID(first)} — ${toID(last)}`;
  }, [sortedDates]);

  const totalHariLabel = useMemo(() => {
    if (Number.isFinite(totalHari) && totalHari > 0) return `${totalHari} hari (dipilih)`;
    return 'Pilih tanggal cuti';
  }, [totalHari]);

  /* =========================
   * Calendar selection (multiple)
   * ========================= */
  const selectedLocalDates = useMemo(() => {
    return sortedDates.map(isoToLocalDate).filter(Boolean) as Date[];
  }, [sortedDates]);

  const onCalendarSelect = useCallback(
    (next: Date[] | undefined) => {
      const list = (next || []).map(localDateToISO);
      onChangeDates(uniqSortISO(list));
    },
    [onChangeDates]
  );

  const removeDate = useCallback(
    (iso: string) => {
      onChangeDates(sortedDates.filter((d) => d !== iso));
    },
    [onChangeDates, sortedDates]
  );

  const clearDates = useCallback(() => onChangeDates([]), [onChangeDates]);

  /* =========================
   * Attachments
   * ========================= */
  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    onChangeLampiran([...lampiran, ...files]);
    e.target.value = '';
  };

  const removeFile = (idx: number) => onChangeLampiran(lampiran.filter((_, i) => i !== idx));
  const clearFiles = () => onChangeLampiran([]);

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {/* Jenis + Summary */}
      <div className="grid gap-4 lg:grid-cols-[2fr,1fr]">
        <div className="rounded-3xl border border-black/10 bg-white p-4 shadow-sm">
          <div className="mb-3">
            <label className="text-sm font-semibold text-black">Jenis Cuti</label>
            <div className="text-[11px] font-medium text-black/50">
              Pilih jenis sesuai kebutuhan.
            </div>
          </div>

          <Select
            value={jenis}
            onValueChange={(v) => onChangeJenis(v as LeaveTypeCode)}
            disabled={submitting || leaveTypesLoading}
          >
            <SelectTrigger className="h-11 rounded-2xl border-black/10 bg-white text-sm shadow-sm">
              <SelectValue placeholder={leaveTypesLoading ? 'Loading…' : 'Pilih jenis cuti'} />
            </SelectTrigger>
            <SelectContent className="rounded-2xl">
              {leaveTypes.map((t) => (
                <SelectItem key={t.id} value={t.code}>
                  {t.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="mt-3 flex items-start gap-2 rounded-2xl border border-black/10 bg-black/[0.03] px-3 py-2">
            <Info className="mt-0.5 h-4 w-4 text-black/50" />
            <p className="text-[11px] leading-relaxed font-medium text-black/70">
              Jenis cuti menentukan hak cuti dan alur persetujuan. Pastikan pilihan sesuai kebijakan
              perusahaan.
            </p>
          </div>
        </div>

        <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-sm">
          <div className="flex items-start gap-3">
            <span className="inline-flex size-10 items-center justify-center rounded-2xl bg-black/[0.06] ring-1 ring-black/10">
              <CalendarDays className="h-5 w-5 text-black/70" />
            </span>

            <div className="min-w-0">
              <div className="text-xs font-semibold text-black/60">Ringkasan</div>
              <div className="mt-1 text-sm font-semibold text-black">{totalHariLabel}</div>
              <div className="mt-1 truncate text-[11px] font-medium text-black/50">
                {jenisLabel !== '—' ? `Jenis: ${jenisLabel}` : '—'}
              </div>
              <div className="mt-1 truncate text-[11px] font-medium text-black/50">
                Rentang: {rangeLabel}
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Dates: button -> modal (NOT fullscreen, responsive) */}
      <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-sm">
        <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="text-sm font-semibold text-black">Tanggal Cuti</div>
            <div className="text-[11px] font-medium text-black/50">
              Klik tombol untuk pilih beberapa tanggal (selang-seling juga bisa).
            </div>
          </div>

          <Dialog open={openCalendar} onOpenChange={setOpenCalendar}>
            <DialogTrigger asChild>
              <Button
                type="button"
                variant="black"
                className="h-10 w-full rounded-2xl sm:w-auto"
                disabled={submitting}
              >
                <CalendarDays className="mr-2 h-4 w-4" />
                Pilih Tanggal
              </Button>
            </DialogTrigger>

            <DialogContent className="w-[calc(100vw-2rem)] max-w-[460px] rounded-3xl border border-black/10 p-0 shadow-2xl">
              <div className="flex max-h-[85vh] flex-col overflow-hidden">
                <DialogHeader className="border-b border-black/10 px-4 py-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <DialogTitle className="text-base font-semibold text-black">
                        Pilih Tanggal Cuti
                      </DialogTitle>
                      <div className="text-[11px] font-medium text-black/50">
                        Tap tanggal untuk toggle.
                      </div>
                    </div>

                    {sortedDates.length > 0 ? (
                      <Button
                        type="button"
                        variant="outline-general"
                        className="h-9 rounded-2xl"
                        onClick={clearDates}
                        disabled={submitting}
                      >
                        Clear
                      </Button>
                    ) : null}
                  </div>
                </DialogHeader>

                <div className="flex-1 overflow-auto px-4 py-4">
                  <div className="mx-auto w-full max-w-sm rounded-3xl border border-black/10 bg-white p-3 shadow-sm">
                    <Calendar
                      mode="multiple"
                      selected={selectedLocalDates}
                      onSelect={onCalendarSelect}
                      disabled={submitting}
                      numberOfMonths={1}
                      showOutsideDays
                      className="w-full"
                      classNames={calendarClassNames as any}
                    />
                  </div>

                  <div className="mt-3 rounded-2xl border border-black/10 bg-black/[0.03] px-3 py-2 text-[11px] font-medium text-black/60">
                    Klik tanggal untuk toggle. Bisa pilih tanggal selang-seling.
                  </div>

                  {sortedDates.length ? (
                    <div className="mt-3">
                      <div className="text-[11px] font-semibold text-black/50">Tanggal dipilih</div>
                      <div className="mt-2 max-h-32 overflow-auto">
                        <div className="flex flex-wrap gap-2">
                          {sortedDates.map((d) => (
                            <Badge
                              key={d}
                              className="rounded-full border border-black/10 bg-black/[0.03] px-3 py-1 text-[12px] font-semibold text-black/80"
                            >
                              {toID(d)}
                              <button
                                type="button"
                                className="ml-2 inline-flex items-center justify-center rounded-full p-0.5 hover:bg-black/10"
                                onClick={() => removeDate(d)}
                                disabled={submitting}
                                aria-label="Remove date"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-3 rounded-2xl border border-black/10 bg-black/[0.03] p-3 text-[12px] font-medium text-black/60">
                      Belum ada tanggal dipilih.
                    </div>
                  )}
                </div>

                <div className="border-t border-black/10 px-4 py-3">
                  <Button
                    type="button"
                    variant="black"
                    className="h-11 w-full rounded-2xl"
                    onClick={() => setOpenCalendar(false)}
                  >
                    Pakai {sortedDates.length || 0} Tanggal
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Chips (outside, in form) */}
        {sortedDates.length ? (
          <div className="mt-2 max-h-28 overflow-auto">
            <div className="flex flex-wrap gap-2">
              {sortedDates.map((d) => (
                <Badge
                  key={d}
                  className="rounded-full border border-black/10 bg-black/[0.03] px-3 py-1 text-[12px] font-semibold text-black/80"
                >
                  {toID(d)}
                  <button
                    type="button"
                    className="ml-2 inline-flex items-center justify-center rounded-full p-0.5 hover:bg-black/10"
                    onClick={() => removeDate(d)}
                    disabled={submitting}
                    aria-label="Remove date"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </Badge>
              ))}
            </div>
          </div>
        ) : (
          <div className="mt-2 rounded-2xl border border-black/10 bg-black/[0.03] p-3 text-[12px] font-medium text-black/60">
            Belum ada tanggal dipilih. Klik <b>Pilih Tanggal</b>.
          </div>
        )}
      </Card>

      {/* Notes */}
      <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-sm">
        <div className="mb-2 text-sm font-semibold text-black">Keterangan / Alasan</div>
        <Textarea
          rows={4}
          value={localKet}
          onChange={(e) => setLocalKet(e.target.value)}
          className="min-h-[120px] rounded-2xl border-black/10 bg-white text-sm shadow-sm"
          placeholder="Contoh: Cuti tahunan untuk keperluan keluarga."
          disabled={submitting}
        />
      </Card>

      {/* Attachment */}
      <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <div className="text-sm font-semibold text-black">Lampiran</div>
          <span className="text-[11px] font-semibold text-black/40">Opsional (PDF/JPG/PNG)</span>
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-dashed border-black/15 bg-black/[0.03] px-4 py-2.5 text-xs font-semibold text-black/70 hover:bg-black/[0.06]">
                <Paperclip className="h-4 w-4" />
                <span>Tambah file</span>
                <input
                  type="file"
                  className="hidden"
                  onChange={handleFileChange}
                  accept="image/*,application/pdf"
                  multiple
                  disabled={submitting}
                />
              </label>

              <div className="text-[11px] font-medium text-black/50">
                {lampiran.length ? `${lampiran.length} file dipilih` : 'Belum ada file'}
              </div>
            </div>

            {lampiran.length ? (
              <Button
                type="button"
                variant="outline-general"
                className="h-10 rounded-2xl"
                onClick={clearFiles}
                disabled={submitting}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Hapus semua
              </Button>
            ) : null}
          </div>

          {lampiran.length ? (
            <div className="space-y-2">
              {lampiran.map((f, idx) => (
                <div
                  key={`${f.name}-${idx}`}
                  className="flex items-center justify-between rounded-2xl border border-black/10 bg-white px-3 py-2"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-black/80">{f.name}</div>
                    <div className="text-[11px] font-medium text-black/50">
                      {(f.size / 1024).toFixed(1)} KB
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline-general"
                    className="h-9 rounded-2xl"
                    onClick={() => removeFile(idx)}
                    disabled={submitting}
                  >
                    <X className="mr-2 h-4 w-4" />
                    Remove
                  </Button>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </Card>

      {/* Submit */}
      <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:items-center sm:justify-end">
        <div className="flex items-center gap-2 text-[11px] font-semibold text-black/50">
          <Sparkles className="h-3.5 w-3.5" />
          Pastikan tanggal yang dipilih sudah benar sebelum kirim
        </div>

        <Button
          variant="black"
          type="submit"
          disabled={!canSubmit || submitting || leaveTypesLoading}
          className="h-11 rounded-2xl px-6 text-sm font-semibold"
        >
          {submitting ? 'Mengirim…' : 'Kirim Pengajuan'}
        </Button>
      </div>
    </form>
  );
}
