'use client';

import React, { useState, useEffect } from 'react';
import { IUpdateFamily } from '@/types/employee';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';

interface EditFamilyFormProps {
  userId: string;
  formData?: IUpdateFamily;
  onChange?: (data: IUpdateFamily) => void;
}

export default function EditFamilyForm({ userId, formData, onChange }: EditFamilyFormProps) {
  const [form, setForm] = useState<IUpdateFamily>(() => ({
    user_id: userId,
    marital_date: null,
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
    const payload = { ...form };

    if (payload.relation !== 'SPOUSE') {
      delete payload.marital_date;
    }
    onChange?.(payload);
  }, [form, onChange]);

  useEffect(() => {
    if (form.relation && form.relation !== 'SPOUSE' && form.marital_date) {
      setForm((prev) => ({ ...prev, marital_date: null }));
    }
  }, [form.relation, form.marital_date]);

  const handleChange = <K extends keyof IUpdateFamily>(field: K, value: IUpdateFamily[K]) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {/* Hubungan */}
      <div>
        <label className="mb-1 block text-sm font-medium">Hubungan</label>
        <Select
          value={form.relation ?? ''}
          onValueChange={(val) => handleChange('relation', val as IUpdateFamily['relation'])}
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

      {/* Jenis Kelamin (WAJIB) */}
      <div>
        <label className="mb-1 block text-sm font-medium">Jenis Kelamin</label>
        <Select
          value={form.gender ?? ''}
          onValueChange={(val) => handleChange('gender', val as IUpdateFamily['gender'])}
        >
          <SelectTrigger>
            <SelectValue placeholder="Pilih Jenis Kelamin" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="M">Laki-laki</SelectItem>
            <SelectItem value="F">Perempuan</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Nama Lengkap */}
      <div className="md:col-span-2">
        <label className="mb-1 block text-sm font-medium">Nama Lengkap</label>
        <Input
          type="text"
          value={form.name ?? ''}
          uppercase
          onChange={(e) => handleChange('name', e.target.value)}
          placeholder="Masukkan nama lengkap"
        />
      </div>

      {/* Tanggal Lahir */}
      <div>
        <label className="mb-1 block text-sm font-medium">Tanggal Lahir</label>
        <Input
          type="date"
          value={form.birth_date ? form.birth_date.split('T')[0] : ''}
          onChange={(e) => handleChange('birth_date', e.target.value)}
        />
      </div>

      {form.relation === 'SPOUSE' && (
        <div>
          <label className="mb-1 block text-sm font-medium">Tanggal Menikah</label>
          <Input
            type="date"
            value={form.marital_date ? form.marital_date.split('T')[0] : ''}
            onChange={(e) => handleChange('marital_date', e.target.value)}
          />
        </div>
      )}

      {/* Kontak */}
      <div>
        <label className="mb-1 block text-sm font-medium">Kontak</label>
        <Input
          type="tel"
          inputMode="numeric"
          placeholder="Minimal 11 digit"
          value={form.phone ?? ''}
          minLength={11}
          onChange={(e) => {
            const digitsOnly = e.target.value.replace(/\D/g, '');
            handleChange('phone', digitsOnly);
          }}
          error={Boolean(form.phone && form.phone.length < 11)}
        />

        {form.phone && form.phone.length < 11 && (
          <p className="text-danger mt-1 text-xs">Nomor HP minimal 11 digit</p>
        )}
      </div>

      {/* Pendidikan */}
      <div>
        <label className="mb-1 block text-sm font-medium">Pendidikan Terakhir</label>
        <Select
          value={form.last_education_level ?? ''}
          onValueChange={(val) =>
            handleChange('last_education_level', val as IUpdateFamily['last_education_level'])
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
            <SelectItem value="DOCTORATE">Doktor</SelectItem>
            <SelectItem value="OTHER">Lainnya</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">Jurusan Pendidikan Terakhir</label>
        <Input
          type="text"
          value={form.last_education_major ?? ''}
          uppercase
          onChange={(e) => handleChange('last_education_major', e.target.value)}
        />
      </div>

      {/* Pekerjaan */}
      <div>
        <label className="mb-1 block text-sm font-medium">Pekerjaan</label>
        <Input
          type="text"
          value={form.occupation ?? ''}
          uppercase
          onChange={(e) => handleChange('occupation', e.target.value)}
        />
      </div>

      {/* Posisi */}
      <div>
        <label className="mb-1 block text-sm font-medium">Posisi ( optional )</label>
        <Input
          type="text"
          value={form.position ?? ''}
          uppercase
          onChange={(e) => handleChange('position', e.target.value)}
        />
      </div>

      {/* Tanggungan */}
      <div className="flex items-center gap-2 pt-2 md:col-span-2">
        <input
          type="checkbox"
          checked={Boolean(form.is_dependent)}
          onChange={(e) => handleChange('is_dependent', e.target.checked)}
          id="is_dependent"
        />
        <label htmlFor="is_dependent" className="text-sm font-medium">
          Tanggungan
        </label>
      </div>
    </div>
  );
}
