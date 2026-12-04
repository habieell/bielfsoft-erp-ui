'use client';

import React, { useState, useEffect } from 'react';
import { CreateWorkSchedule } from '@/types/company';
import { Input } from '@/components/ui/input';
import { getLocal } from '@/utils/clientStorage';

interface AddJadwalKerjaFormProps {
  formData?: CreateWorkSchedule;
  onChange?: (data: CreateWorkSchedule) => void;
}

const STORAGE_KEY = 'add_jadwal_kerja_form';

export default function AddWorkScheduleForm({ formData, onChange }: AddJadwalKerjaFormProps) {
  const [form, setForm] = useState<CreateWorkSchedule>(
    formData || {
      name: '',
    }
  );

  // ✅ Load dari localStorage
  useEffect(() => {
    const saved = getLocal(STORAGE_KEY);
    if (saved) {
      try {
        const parsed: Partial<CreateWorkSchedule> = JSON.parse(saved);
        setForm((prev) => ({ ...prev, ...parsed }));
      } catch {
        console.warn('Gagal parse data form dari localStorage');
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(form));
    onChange?.(form);
  }, [form, onChange]);

  const handleChange = <K extends keyof CreateWorkSchedule>(
    field: K,
    value: CreateWorkSchedule[K]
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
    </div>
  );
}
