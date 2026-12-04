'use client';

import React, { useEffect, useState } from 'react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { UpdateCalendarForm } from '@/types/calendar';

interface Props {
  formData?: UpdateCalendarForm;
  onChange?: (data: UpdateCalendarForm) => void;
}

export default function UpdateCalendar({ formData, onChange }: Props) {
  const [form, setForm] = useState<UpdateCalendarForm>({
    is_holiday: false,
    is_national_holiday: false,
    is_joint_leave: false,
    description: '',
    source: 'COMPANY', // 🔒 AUTO, TIDAK BISA DIUBAH
    ref: '',
    ...formData,
  });

  /* ================= SYNC DARI PROPS ================= */
  useEffect(() => {
    if (formData) {
      setForm((prev) => ({
        ...prev,
        ...formData,
        source: 'COMPANY', // pastikan tetap COMPANY
      }));
    }
  }, [formData]);

  /* ================= EMIT KE PARENT ================= */
  useEffect(() => {
    onChange?.(form);
  }, [form, onChange]);

  /* ================= HANDLE CHANGE ================= */
  const handleChange = <K extends keyof UpdateCalendarForm>(
    field: K,
    value: UpdateCalendarForm[K]
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {/* ================= SWITCHES ================= */}

      <div className="flex items-center gap-3">
        <Switch checked={form.is_holiday} onCheckedChange={(v) => handleChange('is_holiday', v)} />
        <div>
          <p className="text-sm font-medium">Hari Libur</p>
          <p className="text-xs text-gray-500">Centang jika tidak masuk kerja</p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Switch
          checked={form.is_national_holiday}
          onCheckedChange={(v) => handleChange('is_national_holiday', v)}
        />
        <div>
          <p className="text-sm font-medium">Libur Nasional</p>
          <p className="text-xs text-gray-500">Hanya penanda jenis libur</p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Switch
          checked={form.is_joint_leave}
          onCheckedChange={(v) => handleChange('is_joint_leave', v)}
        />
        <div>
          <p className="text-sm font-medium">Cuti Bersama</p>
          <p className="text-xs text-gray-500">Berlaku jika hari libur</p>
        </div>
      </div>

      {/* ================= REF ================= */}
      <div>
        <label className="mb-1 block text-sm font-medium">Referensi (Opsional)</label>
        <Input
          value={form.ref ?? ''}
          onChange={(e) => handleChange('ref', e.target.value)}
          placeholder="Surat Edaran / SK / Memo"
        />
      </div>

      {/* ================= DESCRIPTION ================= */}
      <div className="md:col-span-2">
        <label className="mb-1 block text-sm font-medium">Keterangan / Catatan</label>
        <Textarea
          value={form.description ?? ''}
          onChange={(e) => handleChange('description', e.target.value)}
          placeholder="Contoh: Town Hall Akhir Tahun / Libur Perusahaan"
        />
        <p className="mt-1 text-xs text-gray-500">Bisa diisi walaupun bukan hari libur</p>
      </div>

      {/* ================= SOURCE (HIDDEN / LOCKED) ================= */}
      <input type="hidden" value="COMPANY" />
    </div>
  );
}
