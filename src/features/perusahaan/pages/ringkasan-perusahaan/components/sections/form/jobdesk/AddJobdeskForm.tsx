'use client';

import React, { useState, useEffect } from 'react';
import { CreateJobdeskForm } from '@/types/company';
import { Textarea } from '@/components/ui/textarea';
import { getLocal } from '@/utils/clientStorage';

interface AddJobdeskFormProps {
  positionId: string;
  formData?: CreateJobdeskForm;
  onChange?: (data: CreateJobdeskForm) => void;
}

const STORAGE_KEY = 'add_jobdesk_form';

export default function AddJobdeskForm({ positionId, formData, onChange }: AddJobdeskFormProps) {
  const [form, setForm] = useState<CreateJobdeskForm>(
    formData || {
      task: '',
      position_id: positionId,
    }
  );

  // Load data dari localStorage
  useEffect(() => {
    const saved = getLocal(STORAGE_KEY);
    if (saved) {
      try {
        const parsed: Partial<CreateJobdeskForm> = JSON.parse(saved);
        setForm((prev) => ({ ...prev, ...parsed, position_id: positionId }));
      } catch {
        console.warn('Gagal parse data form dari localStorage');
      }
    }
  }, [positionId]);

  // Simpan ke localStorage & trigger onChange
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(form));
    onChange?.(form);
  }, [form, onChange]);

  const handleChange = <K extends keyof CreateJobdeskForm>(
    field: K,
    value: CreateJobdeskForm[K]
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-1">
      <div>
        <label className="mb-1 block text-sm font-medium">Deskripsi Tugas</label>
        <Textarea
          value={form.task || ''}
          onChange={(e) => handleChange('task', e.target.value)}
          placeholder="Masukkan deskripsi (opsional)"
          rows={3}
        />
      </div>
    </div>
  );
}
