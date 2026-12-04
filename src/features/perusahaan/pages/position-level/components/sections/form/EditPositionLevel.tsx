'use client';

import React, { useState, useEffect } from 'react';
import { EditPositionLevel } from '@/types/company';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

interface EditPositionLevelFormProps {
  formData?: EditPositionLevel;
  onChange?: (data: EditPositionLevel) => void;
}

export default function EditPositionLevelForm({ formData, onChange }: EditPositionLevelFormProps) {
  const [form, setForm] = useState<EditPositionLevel>({
    name: '',
    description: '',
    ...formData,
  });

  // Update state jika formData berubah
  useEffect(() => {
    if (formData) {
      setForm({
        name: formData.name || '',
        description: formData.description || '',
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
      <div>
        <label className="mb-1 block text-sm font-medium">Deskripsi Level Posisi</label>
        <Textarea
          value={form.description || ''}
          onChange={(e) => handleChange('description', e.target.value)}
          placeholder="Masukkan deskripsi (opsional)"
          rows={3}
        />
      </div>
    </div>
  );
}
