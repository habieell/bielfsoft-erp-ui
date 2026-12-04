'use client';

import React, { useState, useEffect } from 'react';
import { ICreateEducation } from '@/types/employee';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { LevelEducation } from '@/types/employee';

interface AddEducationFormProps {
  userId: string;
  formData?: ICreateEducation;
  onChange?: (data: ICreateEducation) => void;
}

export default function AddEducationForm({ userId, formData, onChange }: AddEducationFormProps) {
  const [form, setForm] = useState<ICreateEducation>(
    formData ?? {
      user_id: userId,
      level: 'OTHER',
      institution: '',
      location: '',
      major: '',
      title: '',
      entry_year: '',
      graduation_year: null,
      gpa: null,
    }
  );

  // Sinkronisasi dari parent (edit / reopen modal)
  useEffect(() => {
    if (formData) setForm(formData);
  }, [formData]);

  // Emit ke parent
  useEffect(() => {
    onChange?.(form);
  }, [form, onChange]);

  const handleChange = <K extends keyof ICreateEducation>(field: K, value: ICreateEducation[K]) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <Card className="p-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Level Pendidikan */}
        <div>
          <label className="mb-1 block text-sm font-medium">Level Pendidikan</label>
          <Select
            value={form.level}
            onValueChange={(val) => handleChange('level', val as LevelEducation)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Pilih Level Pendidikan" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="PRIMARY">Sekolah Dasar</SelectItem>
              <SelectItem value="LOWER_SECONDARY">SMP / Sederajat</SelectItem>
              <SelectItem value="UPPER_SECONDARY">SMA / Sederajat</SelectItem>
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
            type="text"
            uppercase
            value={form.institution}
            onChange={(e) => handleChange('institution', e.target.value)}
            placeholder="Nama sekolah / universitas"
          />
        </div>

        {/* Lokasi */}
        <div className="md:col-span-2">
          <label className="mb-1 block text-sm font-medium">Lokasi</label>
          <Input
            type="text"
            value={form.location ?? ''}
            uppercase
            onChange={(e) => handleChange('location', e.target.value)}
            placeholder="Kota, Provinsi"
          />
        </div>

        {/* Jurusan */}
        <div>
          <label className="mb-1 block text-sm font-medium">Jurusan</label>
          <Input
            type="text"
            value={form.major ?? ''}
            uppercase
            onChange={(e) => handleChange('major', e.target.value)}
          />
        </div>

        {/* Gelar */}
        <div>
          <label className="mb-1 block text-sm font-medium">Gelar (Optional)</label>
          <Input
            type="text"
            value={form.title ?? ''}
            onChange={(e) => handleChange('title', e.target.value)}
            placeholder="Contoh: S.Kom"
          />
        </div>

        {/* Tanggal Masuk */}
        <div>
          <label className="mb-1 block text-sm font-medium">Tanggal Masuk</label>

          <Input
            type="date"
            value={form.entry_year ?? ''}
            max={form.graduation_year ?? undefined} // 🔑 tidak boleh lewat tanggal lulus
            onChange={(e) => {
              const value = e.target.value;

              handleChange('entry_year', value);

              // 🔥 auto-fix: kalau entry > graduation → reset graduation
              if (form.graduation_year && new Date(value) > new Date(form.graduation_year)) {
                handleChange('graduation_year', null);
              }
            }}
          />
        </div>

        {/* Tanggal Lulus */}
        <div>
          <label className="mb-1 block text-sm font-medium">Tanggal Lulus</label>

          <Input
            type="date"
            value={form.graduation_year ?? ''}
            min={form.entry_year ?? undefined} // 🔑 tidak boleh sebelum tanggal masuk
            onChange={(e) => handleChange('graduation_year', e.target.value || null)}
          />
        </div>

        {/* GPA */}
        <div className="md:col-span-2">
          <label className="mb-1 block text-sm font-medium">IPK / GPA (Optional)</label>

          <Input
            placeholder="Contoh: 3.70"
            type="text"
            inputMode="decimal"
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
    </Card>
  );
}
