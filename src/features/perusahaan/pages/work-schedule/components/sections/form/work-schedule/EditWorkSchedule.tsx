'use client';

import React, { useState, useEffect } from 'react';
import { EditWorkSchedule } from '@/types/company';
import { Input } from '@/components/ui/input';

interface EditJadwalKerjaFormProps {
  formData?: EditWorkSchedule;
  onChange?: (data: EditWorkSchedule) => void;
}

export default function EditWorkScheduleForm({ formData, onChange }: EditJadwalKerjaFormProps) {
  const [form, setForm] = useState<EditWorkSchedule>({
    name: '',
    ...formData,
  });

  // Update state jika formData berubah
  useEffect(() => {
    if (formData) {
      setForm({
        name: formData.name || '',
      });
    }
  }, [formData]);

  useEffect(() => {
    if (!formData?.id) return;
    onChange?.({ ...form, id: formData.id });
  }, [form, onChange, formData?.id]);

  const handleChange = (field: keyof typeof form, value: any) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-1">
      <div>
        <label className="mb-1 block text-sm font-medium">Nama Jawal Kerja</label>
        <Input
          type="text"
          value={form.name || ''}
          onChange={(e) => handleChange('name', e.target.value)}
          placeholder="Masukkan nama jadwal kerja"
        />
      </div>
    </div>
  );
}
