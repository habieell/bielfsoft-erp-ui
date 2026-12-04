'use client';

import React, { useState, useEffect } from 'react';
import { EditHoliday } from '@/types/company';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
interface EditHolidayFormProps {
  formData?: EditHoliday;
  onChange?: (data: EditHoliday) => void;
}

export default function EditHolidayForm({ formData, onChange }: EditHolidayFormProps) {
  const [form, setForm] = useState<EditHoliday>({
    id: formData?.id || '',
    name: formData?.name || '',
    date: formData?.date ? new Date(formData.date) : new Date(),
    scope: formData?.scope || '',
    is_official: formData?.is_official ?? false,
  });

  // ✅ Update ketika formData dari luar berubah
  useEffect(() => {
    if (formData) {
      setForm({
        id: formData.id || '',
        name: formData.name || '',
        date: formData.date ? new Date(formData.date) : new Date(),
        scope: formData.scope || '',
        is_official: formData.is_official ?? false,
      });
    }
  }, [formData]);

  useEffect(() => {
    if (form.id) onChange?.(form);
  }, [form, onChange]);

  const handleChange = <K extends keyof EditHoliday>(field: K, value: EditHoliday[K]) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {/* Nama Libur */}
      <div>
        <label className="mb-1 block text-sm font-medium">Nama Libur</label>
        <Input
          type="text"
          value={form.name}
          onChange={(e) => handleChange('name', e.target.value)}
          placeholder="Masukkan nama libur"
        />
      </div>

      {/* Tanggal */}
      <div>
        <label className="mb-1 block text-sm font-medium">Tanggal</label>
        <Input
          type="date"
          value={form.date ? form.date.toISOString().split('T')[0] : ''}
          onChange={(e) => handleChange('date', new Date(e.target.value))}
        />
      </div>

      {/* Scope */}
      <div className="md:col-span-2">
        <label className="mb-1 block text-sm font-medium">Scope</label>
        <Input
          type="text"
          value={form.scope}
          onChange={(e) => handleChange('scope', e.target.value)}
          placeholder="Misal: Nasional, Perusahaan, atau Regional"
        />
      </div>

      {/* Resmi / Tidak */}
      <div className="flex items-center space-x-2 md:col-span-2">
        <Switch
          checked={form.is_official}
          onCheckedChange={(checked) => handleChange('is_official', checked)}
        />
        <label>Libur Resmi</label>
      </div>
    </div>
  );
}
