// src/features/absensi/pages/izin/components/add/AddIzinForm.tsx
'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Button } from '@/components/ui/button';
import { Calendar, Paperclip, SendHorizontal, Search, Clock, Clock3, LogOut } from 'lucide-react';
import { useDebouncedEffect } from '@/hooks/useDebounce';

import type { RequestType } from '@/types/request-type';

export type AddIzinFormValues = {
  type_id?: string;
  type_code: string;

  tanggal: string;

  start_time?: string;
  end_time?: string;

  keterangan?: string;
  lampiran?: File | null;
};

export type AddIzinFormProps = {
  onSubmit: (values: AddIzinFormValues) => Promise<void> | void;
  submitting?: boolean;
  submitLabel?: string;
  onDraftChange?: (values: AddIzinFormValues) => void;

  /** list dari hook (bisa campur); kita filter di form */
  permitTypes: RequestType[];
  permitTypesLoading?: boolean;

  defaultValues?: Partial<AddIzinFormValues>;
};

function fmt(d: Date) {
  const y = d.getFullYear();
  const m = `${d.getMonth() + 1}`.padStart(2, '0');
  const dd = `${d.getDate()}`.padStart(2, '0');
  return `${y}-${m}-${dd}`;
}

function norm(v?: string | null) {
  return (v || '').toString().toUpperCase().trim();
}

function isPermit(t: any) {
  return norm(t?.kind) === 'PERMIT';
}

function getTimeRule(code?: string) {
  const c = norm(code);
  if (c === 'LATE_ARRIVAL') return { needStart: true, needEnd: false, mode: 'single' as const };
  if (c === 'EARLY_LEAVE') return { needStart: false, needEnd: true, mode: 'single' as const };
  if (c === 'LEAVE_DURING_WORK_HOURS')
    return { needStart: true, needEnd: true, mode: 'range' as const };
  return { needStart: false, needEnd: false, mode: 'none' as const };
}

function getIconByCode(code?: string) {
  const c = norm(code);
  if (c === 'LATE_ARRIVAL') return Clock;
  if (c === 'EARLY_LEAVE') return LogOut;
  if (c === 'LEAVE_DURING_WORK_HOURS') return Clock3;
  return Calendar;
}

function SoftSkeleton({ className = '' }: { className?: string }) {
  return <div className={['animate-pulse rounded-2xl bg-black/[0.04]', className].join(' ')} />;
}

export default function AddIzinForm({
  onSubmit,
  submitting,
  submitLabel = 'Kirim Pengajuan',
  onDraftChange,
  defaultValues,
  permitTypes,
  permitTypesLoading,
}: AddIzinFormProps) {
  const [query, setQuery] = useState('');

  const filteredPermitTypes = useMemo(() => {
    const list = (permitTypes || []).filter(isPermit);

    const q = query.trim().toLowerCase();
    const searched = !q
      ? list
      : list.filter((t: any) => {
          const name = String(t?.name || '').toLowerCase();
          const code = String(t?.code || '').toLowerCase();
          return name.includes(q) || code.includes(q);
        });

    searched.sort((a: any, b: any) => String(a?.name || '').localeCompare(String(b?.name || '')));
    return searched;
  }, [permitTypes, query]);

  // states
  const [typeCode, setTypeCode] = useState<string>(defaultValues?.type_code ?? '');
  const [typeId, setTypeId] = useState<string | undefined>(defaultValues?.type_id);

  const [tanggal, setTanggal] = useState(defaultValues?.tanggal ?? fmt(new Date()));
  const [startTime, setStartTime] = useState(defaultValues?.start_time ?? '');
  const [endTime, setEndTime] = useState(defaultValues?.end_time ?? '');
  const [keterangan, setKeterangan] = useState(defaultValues?.keterangan ?? '');
  const [lampiran, setLampiran] = useState<File | null>(defaultValues?.lampiran ?? null);

  const selectedType = useMemo(() => {
    return (filteredPermitTypes || []).find((t: any) => String(t.code) === String(typeCode)) as any;
  }, [filteredPermitTypes, typeCode]);

  // auto select first item if empty (when data arrives)
  useEffect(() => {
    if (!typeCode && filteredPermitTypes.length > 0) {
      const first: any = filteredPermitTypes[0];
      setTypeCode(String(first.code));
      setTypeId(first?.id ? String(first.id) : undefined);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredPermitTypes]);

  // sync typeId when code changes
  useEffect(() => {
    if (selectedType?.id) setTypeId(String(selectedType.id));
  }, [selectedType?.id]);

  const rule = useMemo(() => getTimeRule(typeCode), [typeCode]);

  // validation
  const timeValid =
    rule.mode === 'none' ||
    (rule.needStart && !rule.needEnd && !!startTime) ||
    (!rule.needStart && rule.needEnd && !!endTime) ||
    (rule.needStart && rule.needEnd && !!startTime && !!endTime);

  const canSubmit = useMemo(
    () => !!tanggal && !!typeCode && timeValid && !submitting,
    [tanggal, typeCode, timeValid, submitting]
  );

  useDebouncedEffect(
    () => {
      onDraftChange?.({
        type_id: typeId,
        type_code: typeCode,
        tanggal,
        start_time: rule.needStart ? startTime : undefined,
        end_time: rule.needEnd ? endTime : undefined,
        keterangan,
        lampiran,
      });
    },
    300,
    typeId,
    typeCode,
    tanggal,
    startTime,
    endTime,
    keterangan,
    lampiran
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;

    await onSubmit({
      type_id: typeId,
      type_code: typeCode,
      tanggal,
      start_time: rule.needStart ? startTime : undefined,
      end_time: rule.needEnd ? endTime : undefined,
      keterangan,
      lampiran,
    });
  }

  const Icon = getIconByCode(typeCode);

  return (
    <form onSubmit={handleSubmit} className="grid max-w-full min-w-0 gap-5">
      {/* Section: jenis */}
      <div className="min-w-0 space-y-3">
        <div>
          <div className="text-sm font-semibold text-black">Jenis Izin</div>
          <div className="text-xs text-black/50">Pilih jenis izin sesuai kebutuhan</div>
        </div>

        <div className="relative min-w-0">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-black/40" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari jenis izin…"
            className="h-10 w-full min-w-0 rounded-2xl pl-9"
            disabled={submitting}
          />
        </div>

        {/* list container */}
        <div className="max-w-full min-w-0 overflow-hidden rounded-3xl border border-black/10 bg-black/[0.02] p-3">
          {permitTypesLoading ? (
            <div className="grid gap-2 sm:grid-cols-2">
              <SoftSkeleton className="h-16" />
              <SoftSkeleton className="h-16" />
              <SoftSkeleton className="h-16" />
              <SoftSkeleton className="h-16" />
            </div>
          ) : filteredPermitTypes.length === 0 ? (
            <div className="rounded-2xl border border-black/10 bg-white p-4 text-sm text-black/60">
              Tidak ada jenis izin (PERMIT) yang aktif.
            </div>
          ) : (
            <div className="max-h-[340px] overflow-auto pr-1">
              <RadioGroup
                value={typeCode}
                onValueChange={(v: string) => {
                  setTypeCode(v);
                  setStartTime('');
                  setEndTime('');
                }}
                className="grid gap-2 sm:grid-cols-2"
                disabled={submitting}
              >
                {filteredPermitTypes.map((t: any) => {
                  const code = String(t?.code || '');
                  const name = String(t?.name || '—');
                  const active = String(typeCode) === code;
                  const Ico = getIconByCode(code);

                  return (
                    <label
                      key={String(t.id)}
                      className={[
                        'group relative flex min-w-0 cursor-pointer items-center gap-3 rounded-2xl border p-4 transition',
                        'bg-white hover:bg-black/[0.02]',
                        active
                          ? 'border-black/20 shadow-[0_10px_20px_rgba(0,0,0,0.08)]'
                          : 'border-black/10',
                        submitting ? 'opacity-70' : '',
                      ].join(' ')}
                    >
                      <RadioGroupItem value={code} />

                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-black/10 bg-black/[0.03]">
                        <Ico className="h-4 w-4 text-black/70" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-semibold text-black">{name}</div>
                      </div>
                    </label>
                  );
                })}
              </RadioGroup>
            </div>
          )}
        </div>

        {/* Jam dynamic */}
        {rule.mode !== 'none' && (
          <div className="min-w-0 rounded-3xl border border-black/10 bg-white p-4 shadow-[0_10px_30px_rgba(0,0,0,0.04)]">
            <div className="mb-3 flex min-w-0 items-center gap-2">
              <div className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl border border-black/10 bg-black/[0.03]">
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-black">Jam</div>
                <div className="text-xs text-black/50">Isi jam sesuai jenis izin yang dipilih</div>
              </div>
            </div>

            {rule.mode === 'single' && rule.needStart && (
              <div className="grid min-w-0 gap-2 sm:max-w-sm">
                <div className="text-xs font-semibold text-black/50">Jam Mulai</div>
                <Input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  required
                  disabled={submitting}
                  className="h-11 w-full min-w-0 rounded-2xl"
                />
              </div>
            )}

            {rule.mode === 'single' && rule.needEnd && (
              <div className="grid min-w-0 gap-2 sm:max-w-sm">
                <div className="text-xs font-semibold text-black/50">Jam Selesai</div>
                <Input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  required
                  disabled={submitting}
                  className="h-11 w-full min-w-0 rounded-2xl"
                />
              </div>
            )}

            {rule.mode === 'range' && (
              <div className="grid min-w-0 gap-3 sm:max-w-sm sm:grid-cols-2">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-black/50">Dari</div>
                  <Input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    required
                    disabled={submitting}
                    className="mt-2 h-11 w-full min-w-0 rounded-2xl"
                  />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-black/50">Sampai</div>
                  <Input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    required
                    disabled={submitting}
                    className="mt-2 h-11 w-full min-w-0 rounded-2xl"
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Section: tanggal & alasan */}
      <div className="grid min-w-0 gap-3 sm:grid-cols-2">
        <div className="min-w-0">
          <div className="text-xs font-semibold text-black/50">Tanggal izin</div>
          <div className="relative mt-2 min-w-0">
            <Calendar className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-black/40" />
            <Input
              className="h-11 w-full min-w-0 rounded-2xl pl-9"
              type="date"
              value={tanggal}
              onChange={(e) => setTanggal(e.target.value)}
              required
              disabled={submitting}
            />
          </div>
        </div>

        <div className="min-w-0 sm:col-span-2">
          <div className="text-xs font-semibold text-black/50">Keterangan / Alasan</div>
          <Textarea
            rows={5}
            value={keterangan}
            onChange={(e) => setKeterangan(e.target.value)}
            disabled={submitting}
            className="mt-2 w-full min-w-0 rounded-2xl"
            placeholder="Tulis alasan singkat dan jelas…"
          />
        </div>
      </div>

      {/* Section: lampiran */}
      <div className="min-w-0 rounded-3xl border border-black/10 bg-black/[0.02] p-4">
        <div className="text-sm font-semibold text-black">Lampiran</div>
        <div className="text-xs text-black/50">Opsional (image / pdf / doc)</div>

        {/* Custom file picker (anti offside) */}
        <div className="mt-3 min-w-0">
          <label className="flex w-full min-w-0 cursor-pointer items-center gap-3 rounded-2xl border border-dashed border-black/10 bg-white px-3 py-3 shadow-[0_10px_30px_rgba(0,0,0,0.04)]">
            <input
              type="file"
              className="sr-only"
              accept="image/*,.pdf,.doc,.docx"
              disabled={submitting}
              onChange={(e) => setLampiran(e.currentTarget.files?.[0] || null)}
            />

            <div className="flex min-w-0 flex-1 items-center gap-2">
              <Paperclip className="h-4 w-4 shrink-0 text-black/60" />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-black/50">Pilih file</div>
                <div className="truncate text-sm font-semibold text-black/70">
                  {lampiran?.name || 'Tidak ada file dipilih'}
                </div>
              </div>
            </div>

            <span className="shrink-0 rounded-xl border border-black/10 bg-black/[0.03] px-3 py-2 text-xs font-semibold text-black/70">
              Choose
            </span>
          </label>
        </div>
      </div>

      {/* Submit */}
      <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
        <Button
          variant="black"
          type="submit"
          disabled={!canSubmit}
          className="h-11 w-full min-w-0 rounded-2xl sm:w-auto sm:min-w-[220px]"
        >
          <SendHorizontal className="mr-2 h-4 w-4 shrink-0" />
          <span className="truncate">{submitting ? 'Mengirim…' : submitLabel}</span>
        </Button>
      </div>
    </form>
  );
}
