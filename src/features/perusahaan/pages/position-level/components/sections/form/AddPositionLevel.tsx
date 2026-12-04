'use client';

import React, { useState, useEffect } from 'react';
import { CreatePositionLevelForm } from '@/types/company';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { getLocal, setLocal } from '@/utils/clientStorage';

interface AddPositionLevelFormProps {
  formData?: CreatePositionLevelForm;
  onChange?: (data: CreatePositionLevelForm) => void;
}

const STORAGE_KEY = 'add_position_level_form';

export default function AddPositionLevelForm({ formData, onChange }: AddPositionLevelFormProps) {
  const [form, setForm] = useState<CreatePositionLevelForm>(
    formData || {
      name: '',
      description: '',
    }
  );

  // ✅ Load dari localStorage
  useEffect(() => {
    const saved = getLocal(STORAGE_KEY);
    if (saved) {
      try {
        const parsed: Partial<CreatePositionLevelForm> = JSON.parse(saved);
        setForm((prev) => ({ ...prev, ...parsed }));
      } catch {
        console.warn('Gagal parse data form dari localStorage');
      }
    }
  }, []);

  useEffect(() => {
    setLocal(STORAGE_KEY, JSON.stringify(form));
    onChange?.(form);
  }, [form, onChange]);

  const handleChange = <K extends keyof CreatePositionLevelForm>(
    field: K,
    value: CreatePositionLevelForm[K]
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="mb-1 block text-sm font-medium text-gray-700">Nama Jadwal Kerja</label>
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
