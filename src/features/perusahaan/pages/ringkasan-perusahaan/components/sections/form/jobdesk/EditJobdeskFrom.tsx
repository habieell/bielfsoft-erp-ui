'use client';

import React, { useState, useEffect } from 'react';
import { EditJobdesk as EditJobdeskFormType } from '@/types/company';
import { Textarea } from '@/components/ui/textarea';

interface EditJobdeskFormProps {
  positionId: string;
  formData?: EditJobdeskFormType;
  onChange?: (data: EditJobdeskFormType) => void;
}

export default function EditJobdeskForm({ positionId, formData, onChange }: EditJobdeskFormProps) {
  const [form, setForm] = useState<EditJobdeskFormType>({
    task: '',
    position_id: positionId,
    ...formData,
  });

  // Update state jika formData berubah
  useEffect(() => {
    if (formData) {
      setForm({
        task: formData.task || '',
        position_id: positionId,
      });
    }
  }, [formData, positionId]);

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
        <label className="mb-1 block text-sm font-medium">Deskripsi Tugas</label>
        <Textarea
          value={form.task || ''}
          onChange={(e) => handleChange('task', e.target.value || null)}
          placeholder="Masukkan deskripsi (opsional)"
          rows={3}
        />
      </div>
    </div>
  );
}
