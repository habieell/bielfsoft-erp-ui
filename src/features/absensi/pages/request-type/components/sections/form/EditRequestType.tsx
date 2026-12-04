'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { UpdateRequestType } from '@/types/attendance';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import { CalendarDays, Clock4, Hash, Tag } from 'lucide-react';

interface EditRequestTypeFormProps {
  formData?: UpdateRequestType;
  onChange?: (data: UpdateRequestType) => void;
}

export default function EditRequestTypeForm({ formData, onChange }: EditRequestTypeFormProps) {
  const initial = useMemo<UpdateRequestType>(
    () => ({
      id: formData?.id,
      name: '',
      kind: '',
      code: '',
      max_days: null,
      max_minutes: undefined,
      ...(formData ?? {}),
    }),
    [formData]
  );

  const [form, setForm] = useState<UpdateRequestType>(initial);

  useEffect(() => {
    if (!formData) return;
    setForm((prev) => ({ ...prev, ...formData }));
  }, [formData]);

  useEffect(() => {
    if (!formData?.id) return;
    onChange?.({ ...form, id: formData.id });
  }, [form, onChange, formData?.id]);

  const setField = (field: keyof UpdateRequestType, value: any) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const kindBadge = useMemo(() => {
    if (form.kind === 'LEAVE') return { label: 'CUTI', variant: 'success' as const };
    if (form.kind === 'PERMIT') return { label: 'IZIN', variant: 'pending' as const };
    if (form.kind === 'BUSINESS_TRIP') return { label: 'DINAS', variant: 'outline' as const };
    return null;
  }, [form.kind]);

  return (
    <div className="space-y-4">
      <div className="rounded-3xl border border-black/10 bg-black/[0.02] p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="text-sm font-semibold text-black">Edit Request Type</div>
            <div className="text-xs font-medium text-black/55">
              Perubahan akan berlaku ke pilihan jenis request di modul terkait.
            </div>
          </div>
          {kindBadge ? (
            <Badge variant={kindBadge.variant as any} size="small" className="shrink-0">
              {kindBadge.label}
            </Badge>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {/* Name */}
        <div className="md:col-span-2">
          <label className="mb-1 block text-sm font-semibold text-black/70">
            Nama Tipe Request
          </label>
          <div className="relative">
            <Tag className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-black/35" />
            <Input
              type="text"
              value={form.name || ''}
              onChange={(e) => setField('name', e.target.value)}
              placeholder="Contoh: Cuti Tahunan"
              className="h-11 rounded-2xl border border-black/10 pl-9 text-sm font-medium text-black/80 shadow-sm focus-visible:ring-2 focus-visible:ring-black/20"
            />
          </div>
        </div>

        {/* Code */}
        <div>
          <label className="mb-1 block text-sm font-semibold text-black/70">Kode</label>
          <div className="relative">
            <Hash className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-black/35" />
            <Input
              type="text"
              value={form.code || ''}
              onChange={(e) => setField('code', e.target.value)}
              placeholder="Contoh: CT_TAHUNAN"
              className="h-11 rounded-2xl border border-black/10 pl-9 text-sm font-medium text-black/80 shadow-sm focus-visible:ring-2 focus-visible:ring-black/20"
            />
          </div>
        </div>

        {/* Kind */}
        <div>
          <label className="mb-1 block text-sm font-semibold text-black/70">Jenis Request</label>
          <Select value={form.kind || ''} onValueChange={(val) => setField('kind', val)}>
            <SelectTrigger className="h-11 rounded-2xl border border-black/10 bg-white px-3 text-sm font-semibold text-black/70 shadow-sm">
              <SelectValue placeholder="Pilih Jenis Request" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="LEAVE">Cuti</SelectItem>
              <SelectItem value="PERMIT">Izin</SelectItem>
              <SelectItem value="BUSINESS_TRIP">Perjalanan Dinas</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Max Days */}
        <div>
          <label className="mb-1 block text-sm font-semibold text-black/70">Maksimal Hari</label>
          <div className="relative">
            <CalendarDays className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-black/35" />
            <Input
              type="number"
              min={0}
              inputMode="numeric"
              value={form.max_days ?? ''}
              onChange={(e) => setField('max_days', e.target.value ? Number(e.target.value) : null)}
              placeholder="Contoh: 3"
              className="h-11 rounded-2xl border border-black/10 pl-9 text-sm font-medium text-black/80 shadow-sm focus-visible:ring-2 focus-visible:ring-black/20"
            />
          </div>
        </div>

        {/* Max Minutes */}
        <div>
          <label className="mb-1 block text-sm font-semibold text-black/70">Maksimal Menit</label>
          <div className="relative">
            <Clock4 className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-black/35" />
            <Input
              type="number"
              min={0}
              inputMode="numeric"
              value={form.max_minutes ?? ''}
              onChange={(e) =>
                setField('max_minutes', e.target.value ? Number(e.target.value) : undefined)
              }
              placeholder="Contoh: 120"
              className="h-11 rounded-2xl border border-black/10 pl-9 text-sm font-medium text-black/80 shadow-sm focus-visible:ring-2 focus-visible:ring-black/20"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
