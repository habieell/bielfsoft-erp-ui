'use client';

import React, { useState, useEffect } from 'react';
import { ICreateFamily } from '@/types/employee';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface AddFamilyFormProps {
  userId: string;
  formData?: ICreateFamily;
  onChange?: (data: ICreateFamily) => void;
}

export default function AddFamilyForm({ userId, formData, onChange }: AddFamilyFormProps) {
  const [form, setForm] = useState<ICreateFamily>(
    formData || {
      user_id: userId,
      relation: 'OTHER',
      name: '',
      marital_date: null,
      birth_date: '',
      gender: 'M',
      phone: null,
      last_education_level: 'PRIMARY',
      last_education_major: 'SD',
      occupation: '',
      is_dependent: false,
    }
  );

  useEffect(() => {
    if (formData) setForm(formData);
  }, [formData]);

  useEffect(() => {
    const payload = { ...form };

    if (payload.relation !== 'SPOUSE') {
      delete payload.marital_date;
    }

    onChange?.(payload);
  }, [form, onChange]);

  useEffect(() => {
    if (form.relation !== 'SPOUSE' && form.marital_date !== null) {
      setForm((prev) => ({ ...prev, marital_date: null }));
    }
  }, [form.relation, form.marital_date]);

  const handleChange = <K extends keyof ICreateFamily>(field: K, value: ICreateFamily[K]) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <Card className="p-4">
      <div className="grid grid-cols-1 gap-x-6 gap-y-4 md:grid-cols-2">
        {/* ================= Identity ================= */}
        <div>
          <label className="mb-1 block text-sm font-medium">Hubungan</label>
          <Select
            value={form.relation}
            onValueChange={(val) => handleChange('relation', val as ICreateFamily['relation'])}
          >
            <SelectTrigger>
              <SelectValue placeholder="Pilih Hubungan" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="SPOUSE">Pasangan</SelectItem>
              <SelectItem value="CHILD">Anak</SelectItem>
              <SelectItem value="PARENT">Orang Tua</SelectItem>
              <SelectItem value="SIBLING">Saudara</SelectItem>
              <SelectItem value="OTHER">Lainnya</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">Jenis Kelamin</label>
          <Select
            value={form.gender}
            onValueChange={(val) => handleChange('gender', val as ICreateFamily['gender'])}
          >
            <SelectTrigger>
              <SelectValue placeholder="Jenis Kelamin" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="M">Laki - Laki</SelectItem>
              <SelectItem value="F">Perempuan</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="md:col-span-2">
          <label className="mb-1 block text-sm font-medium">Nama Keluarga</label>
          <Input
            type="text"
            value={form.name}
            uppercase
            onChange={(e) => handleChange('name', e.target.value)}
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">Tanggal Lahir</label>
          <Input
            type="date"
            value={form.birth_date ?? ''}
            onChange={(e) => handleChange('birth_date', e.target.value)}
          />
        </div>
        {form.relation === 'SPOUSE' && (
          <div>
            <label className="mb-1 block text-sm font-medium">Tanggal Menikah</label>
            <Input
              type="date"
              value={form.marital_date ?? ''}
              onChange={(e) => handleChange('marital_date', e.target.value)}
            />
          </div>
        )}

        <div>
          <label className="mb-1 block text-sm font-medium">Kontak</label>

          <Input
            type="tel"
            inputMode="numeric"
            placeholder="Minimal 11 digit"
            value={form.phone ?? ''}
            minLength={11}
            onChange={(e) => {
              // hanya angka
              const digitsOnly = e.target.value.replace(/\D/g, '');
              handleChange('phone', digitsOnly);
            }}
            error={Boolean(form.phone && form.phone.length < 11)}
          />

          {form.phone && form.phone.length < 11 && (
            <p className="text-danger mt-1 text-xs">Nomor HP minimal 11 digit</p>
          )}
        </div>

        {/* ================= Education ================= */}
        <div>
          <label className="mb-1 block text-sm font-medium">Pendidikan Terakhir</label>
          <Select
            value={form.last_education_level}
            onValueChange={(val) =>
              handleChange('last_education_level', val as ICreateFamily['last_education_level'])
            }
          >
            <SelectTrigger>
              <SelectValue placeholder="Pendidikan Terakhir" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="PRIMARY">Sekolah Dasar</SelectItem>
              <SelectItem value="LOWER_SECONDARY">SMP / Sederajat</SelectItem>
              <SelectItem value="UPPER_SECONDARY">SMA / Sederajat</SelectItem>
              <SelectItem value="VOCATIONAL">Kejuruan</SelectItem>
              <SelectItem value="DIPLOMA">Diploma</SelectItem>
              <SelectItem value="BACHELOR">Sarjana</SelectItem>
              <SelectItem value="MASTER">Magister</SelectItem>
              <SelectItem value="DOCTORATE">Doctor</SelectItem>
              <SelectItem value="OTHER">Lainnya</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">
            Jurusan Pendidikan Terakhir (Optional)
          </label>
          <Input
            type="text"
            value={form.last_education_major ?? ''}
            uppercase
            onChange={(e) => handleChange('last_education_major', e.target.value)}
          />
        </div>

        {/* ================= Work ================= */}
        <div>
          <label className="mb-1 block text-sm font-medium">Pekerjaan (Optional)</label>
          <Input
            type="text"
            value={form.occupation ?? ''}
            uppercase
            onChange={(e) => handleChange('occupation', e.target.value)}
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">Posisi (Optional)</label>
          <Input
            type="text"
            value={form.position ?? ''}
            uppercase
            onChange={(e) => handleChange('position', e.target.value)}
          />
        </div>

        {/* ================= Dependent ================= */}
        <div className="flex items-center gap-2 pt-2 md:col-span-2">
          <input
            type="checkbox"
            checked={form.is_dependent}
            onChange={(e) => handleChange('is_dependent', e.target.checked)}
            id="is_dependent"
          />
          <label htmlFor="is_dependent" className="text-sm font-medium">
            Tanggungan
          </label>
        </div>
      </div>
    </Card>
  );
}
