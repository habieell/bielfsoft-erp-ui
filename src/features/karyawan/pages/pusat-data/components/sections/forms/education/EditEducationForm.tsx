'use client';

import React, { useState, useEffect } from 'react';
import { IUpdateEducation, LevelEducation } from '@/types/employee';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';

interface EditEducationFormProps {
  userId: string;
  formData?: IUpdateEducation;
  onChange?: (data: IUpdateEducation) => void;
}

export default function EditEducationForm({ userId, formData, onChange }: EditEducationFormProps) {
  const [form, setForm] = useState<IUpdateEducation>(() => ({
    user_id: userId,
    ...formData,
  }));

  // Sinkronisasi formData dari parent
  useEffect(() => {
    if (formData) {
      setForm((prev) => ({
        ...prev,
        ...formData,
        user_id: userId,
      }));
    }
  }, [formData, userId]);

  // Kirim perubahan ke parent
  useEffect(() => {
    onChange?.(form);
  }, [form, onChange]);

  const handleChange = <K extends keyof IUpdateEducation>(field: K, value: IUpdateEducation[K]) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {/* Level */}
      <div>
        <label className="mb-1 block text-sm font-medium">Level Pendidikan</label>
        <Select
          value={form.level ?? ''}
          onValueChange={(val) => handleChange('level', val as LevelEducation)}
        >
          <SelectTrigger>
            <SelectValue placeholder="Pilih Level Pendidikan" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="PRIMARY">Sekolah Dasar</SelectItem>
            <SelectItem value="LOWER_SECONDARY">SMP</SelectItem>
            <SelectItem value="UPPER_SECONDARY">SMA</SelectItem>
            <SelectItem value="VOCATIONAL">Kejuruan</SelectItem>
            <SelectItem value="DIPLOMA">Diploma</SelectItem>
            <SelectItem value="BACHELOR">Sarjana</SelectItem>
            <SelectItem value="MASTER">Magister</SelectItem>
            <SelectItem value="DOCTORATE">Doktor</SelectItem>
            <SelectItem value="OTHER">Lainnya</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Institusi */}
      <div className="md:col-span-2">
        <label className="mb-1 block text-sm font-medium">Institusi</label>
        <Input
          uppercase
          value={form.institution ?? ''}
          onChange={(e) => handleChange('institution', e.target.value)}
        />
      </div>

      {/* Lokasi */}
      <div className="md:col-span-2">
        <label className="mb-1 block text-sm font-medium">Lokasi</label>
        <Input
          value={form.location ?? ''}
          uppercase
          placeholder="Kota, Provinsi"
          onChange={(e) => handleChange('location', e.target.value)}
        />
      </div>

      {/* Jurusan */}
      <div>
        <label className="mb-1 block text-sm font-medium">Jurusan</label>
        <Input value={form.major ?? ''} onChange={(e) => handleChange('major', e.target.value)} />
      </div>

      {/* Gelar */}
      <div>
        <label className="mb-1 block text-sm font-medium">Gelar</label>
        <Input value={form.title ?? ''} onChange={(e) => handleChange('title', e.target.value)} />
      </div>

      {/* Tanggal */}
      <div>
        <label className="mb-1 block text-sm font-medium">Tanggal Masuk</label>
        <Input
          type="date"
          value={form.entry_year ? form.entry_year.split('T')[0] : ''}
          onChange={(e) => handleChange('entry_year', e.target.value)}
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">Tanggal Lulus</label>
        <Input
          type="date"
          value={form.graduation_year ? form.graduation_year.split('T')[0] : ''}
          onChange={(e) => handleChange('graduation_year', e.target.value || null)}
        />
      </div>

      {/* GPA */}
      <div className="md:col-span-2">
        <label className="mb-1 block text-sm font-medium">IPK / GPA</label>

        <Input
          type="text"
          inputMode="decimal"
          placeholder="Contoh: 3.70"
          value={form.gpa ?? ''}
          onChange={(e) => {
            let value = e.target.value;

            // hanya angka dan titik
            value = value.replace(/[^0-9.]/g, '');

            // hanya boleh 1 titik
            const parts = value.split('.');
            if (parts.length > 2) {
              value = parts[0] + '.' + parts.slice(1).join('');
            }

            handleChange('gpa', value);
          }}
        />
      </div>
    </div>
  );
}
