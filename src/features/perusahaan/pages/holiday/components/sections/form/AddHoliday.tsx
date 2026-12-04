'use client';

import React, { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import type { CreateHoliday } from '@/types/company';
import { getLocal } from '@/utils/clientStorage';

interface AddHolidayFormProps {
  formData?: CreateHoliday;
  onChange?: (data: CreateHoliday) => void;
}

const STORAGE_KEY = 'add_holiday_form';

export default function AddHolidayForm({ formData, onChange }: AddHolidayFormProps) {
  const [form, setForm] = useState<CreateHoliday>(
    formData || {
      name: '',
      date: new Date(),
      scope: '',
      is_official: false,
    }
  );

  // ✅ Load dari localStorage
  useEffect(() => {
    const saved = getLocal(STORAGE_KEY);
    if (saved) {
      try {
        const parsed: Partial<CreateHoliday> = JSON.parse(saved);
        setForm((prev) => ({
          ...prev,
          ...parsed,
          date: parsed.date ? new Date(parsed.date) : prev.date,
        }));
      } catch {
        console.warn('Gagal parse data form dari localStorage');
      }
    }
  }, []);

  // ✅ Simpan otomatis dan kirim ke parent
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(form));
    onChange?.(form);
  }, [form, onChange]);

  const handleChange = <K extends keyof CreateHoliday>(field: K, value: CreateHoliday[K]) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <div className="space-y-4">
      {/* Nama */}
      <div>
        <label className="mb-1 block text-sm font-medium text-gray-700">Nama Hari Libur</label>
        <Input
          type="text"
          value={form.name}
          onChange={(e) => handleChange('name', e.target.value)}
          placeholder="Masukkan nama hari libur"
        />
      </div>

      {/* Tanggal */}
      <div>
        <label className="mb-1 block text-sm font-medium text-gray-700">Tanggal</label>
        <Input
          type="date"
          value={form.date.toISOString().split('T')[0]}
          onChange={(e) => handleChange('date', new Date(e.target.value))}
        />
      </div>

      {/* Scope */}
      <div>
        <label className="mb-1 block text-sm font-medium text-gray-700">Cakupan (Scope)</label>
        <Select value={form.scope} onValueChange={(value) => handleChange('scope', value)}>
          <SelectTrigger>
            <SelectValue placeholder="Pilih cakupan" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="national">Nasional</SelectItem>
            <SelectItem value="regional">Regional</SelectItem>
            <SelectItem value="company">Perusahaan</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Status Resmi */}
      <div className="flex items-center space-x-2">
        <Checkbox
          checked={form.is_official}
          onCheckedChange={(checked) => handleChange('is_official', !!checked)}
          id="official"
        />
        <label htmlFor="official" className="text-sm font-medium text-gray-700">
          Hari libur resmi pemerintah
        </label>
      </div>
    </div>
  );
}
