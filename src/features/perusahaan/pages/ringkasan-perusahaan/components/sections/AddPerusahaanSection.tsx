'use client';

import React, { useState, useEffect } from 'react';
import { CreateCompanyForm } from '@/types/company';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import Image from 'next/image';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import { getLocal } from '@/utils/clientStorage';

export type CompanyStatus = 'active' | 'inactive' | 'pending';

interface AddPerusahaanSectionProps {
  formData?: CreateCompanyForm;
  onChange?: (data: CreateCompanyForm & { logoFile?: File | null }) => void;
}

const STORAGE_KEY = 'add_company_form';

export default function AddPerusahaanSection({ formData, onChange }: AddPerusahaanSectionProps) {
  const [form, setForm] = useState<CreateCompanyForm & { logoFile?: File | null }>(
    formData || {
      name: '',
      description: null,
      logo_url: '',
      foundation_year: undefined,
      website_url: null,
      industry: '',
      status: 'active',
    }
  );

  const [preview, setPreview] = useState<string | null>(null);

  // 🔹 Saat pertama kali load, ambil data dari localStorage
  useEffect(() => {
    const saved = getLocal(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setForm((prev) => ({ ...prev, ...parsed }));
      } catch {
        console.warn('Gagal parse data form dari localStorage');
      }
    }
  }, []);

  // 🔹 Simpan otomatis ke localStorage setiap form berubah (kecuali logoFile)
  useEffect(() => {
    const { logoFile: _logoFile, ...dataToSave } = form;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(dataToSave));
    onChange?.(form);
  }, [form, onChange]);

  // 🔹 Preview image saat file diupload
  useEffect(() => {
    if (form.logoFile) {
      const objectUrl = URL.createObjectURL(form.logoFile);
      setPreview(objectUrl);

      return () => URL.revokeObjectURL(objectUrl);
    } else {
      setPreview(null);
    }
  }, [form.logoFile]);

  const handleChange = (field: keyof typeof form, value: any) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {/* Nama Perusahaan */}
      <div>
        <label className="mb-1 block text-sm font-medium">Nama Perusahaan</label>
        <Input
          type="text"
          value={form.name}
          onChange={(e) => handleChange('name', e.target.value)}
          placeholder="Masukkan nama perusahaan"
        />
      </div>

      {/* Deskripsi */}
      <div>
        <label className="mb-1 block text-sm font-medium">Deskripsi</label>
        <Textarea
          value={form.description ?? null}
          onChange={(e) => handleChange('description', e.target.value)}
          placeholder="Tuliskan deskripsi singkat..."
          rows={3}
        />
      </div>

      {/* Logo Upload */}
      <div>
        <label className="mb-1 block text-sm font-medium">Logo Perusahaan</label>
        <Input
          type="file"
          accept="image/*"
          onChange={(e) => handleChange('logoFile', e.target.files?.[0] || null)}
        />
        {preview && (
          <Image
            src={preview}
            alt="Preview logo"
            width={128}
            height={128}
            className="mt-2 h-20 w-20 rounded border object-contain"
          />
        )}
      </div>

      {/* Tahun Berdiri */}
      <div>
        <label className="mb-1 block text-sm font-medium">Tahun Berdiri</label>
        <Input
          type="number"
          value={form.foundation_year ?? ''}
          onChange={(e) => handleChange('foundation_year', parseInt(e.target.value) || undefined)}
          placeholder="2020"
        />
      </div>

      {/* Website */}
      <div>
        <label className="mb-1 block text-sm font-medium">Website</label>
        <Input
          type="text"
          value={form.website_url ?? undefined}
          onChange={(e) => handleChange('website_url', e.target.value)}
          placeholder="https://"
        />
      </div>

      {/* Industri */}
      <div>
        <label className="mb-1 block text-sm font-medium">Industri</label>
        <Input
          type="text"
          value={form.industry}
          onChange={(e) => handleChange('industry', e.target.value)}
          placeholder="Teknologi / Manufaktur / Jasa"
        />
      </div>

      {/* Status */}
      <div>
        <label className="mb-1 block text-sm font-medium">Status</label>
        <Select
          value={form.status}
          onValueChange={(val) => handleChange('status', val as CompanyStatus)}
        >
          <SelectTrigger>
            <SelectValue placeholder="Pilih status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="inactive">Inactive</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
