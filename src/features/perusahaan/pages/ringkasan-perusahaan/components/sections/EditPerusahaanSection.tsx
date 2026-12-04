'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { EditCompanyForm } from '@/types/company';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import Image from 'next/image';

export type CompanyStatus = 'active' | 'inactive' | 'pending';

interface EditPerusahaanSectionProps {
  formData: EditCompanyForm;
  onChange?: (data: EditCompanyForm & { logoFile?: File | null }) => void;
}

export default function EditPerusahaanSection({ formData, onChange }: EditPerusahaanSectionProps) {
  const [form, setForm] = useState<EditCompanyForm & { logoFile?: File | null }>({
    ...formData,
    logoFile: null,
  });

  const [preview, setPreview] = useState<string | null>(formData.logo_url || null);

  //
  // 🔥 USER INPUT HANDLER (AMAN)
  //
  const handleChange = useCallback(
    (field: keyof (EditCompanyForm & { logoFile?: File | null }), value: any) => {
      const updated = { ...form, [field]: value };
      setForm(updated);
      onChange?.(updated); // hanya panggil saat user input
    },
    [form, onChange]
  );

  //
  // 🔥 Sync dari parent → TIDAK panggil onChange lagi
  //
  useEffect(() => {
    setForm((prev) => ({
      ...formData,
      logoFile: prev.logoFile ?? null, // preserve file sedang dipilih
    }));

    setPreview(formData.logo_url || null);
  }, [formData]);

  //
  // 🔥 Preview logo baru
  //
  useEffect(() => {
    if (form.logoFile) {
      const url = URL.createObjectURL(form.logoFile);
      setPreview(url);
      return () => URL.revokeObjectURL(url);
    }
  }, [form.logoFile]);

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
          value={form.description ?? ''}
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
            width={80}
            height={80}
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
          value={form.website_url ?? ''}
          onChange={(e) => handleChange('website_url', e.target.value)}
          placeholder="https://example.com"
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
