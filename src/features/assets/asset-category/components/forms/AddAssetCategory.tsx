'use client';

import React, { useState, useEffect } from 'react';
import { ICreateCategories } from '@/types/assets';
import { Input } from '@/components/ui/input';
import { useGetAllCompany, useGetAllOffice } from '@/api/company';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { getLocal } from '@/utils/clientStorage';

interface AddAssetCategoryFormProps {
  formData?: Partial<ICreateCategories>;
  onChange?: (data: Partial<ICreateCategories>) => void;
}

const STORAGE_KEY = 'add_asset_category_form';

export default function AddAssetCategoryForm({ formData, onChange }: AddAssetCategoryFormProps) {
  const [form, setForm] = useState<Partial<ICreateCategories>>(formData ?? {});

  /* ===== DATA ===== */
  const { company } = useGetAllCompany();
  const { office } = useGetAllOffice(form.company_id);

  /* ===== LOAD DRAFT ===== */
  useEffect(() => {
    const saved = getLocal(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as Partial<ICreateCategories>;
        setForm((prev) => ({ ...prev, ...parsed }));
      } catch {
        console.warn('Gagal parse data form dari localStorage');
      }
    }
  }, []);

  /* ===== SAVE DRAFT ===== */
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(form));
    onChange?.(form);
  }, [form, onChange]);

  const handleChange = <K extends keyof ICreateCategories>(
    field: K,
    value: ICreateCategories[K] | undefined
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {/* COMPANY */}
      <div>
        <label className="mb-1 block text-sm font-medium">Company</label>
        <Select
          value={form.company_id ?? ''}
          onValueChange={(val) => {
            handleChange('company_id', val);
            handleChange('office_id', undefined);
          }}
        >
          <SelectTrigger>
            <SelectValue placeholder="Pilih Company" />
          </SelectTrigger>
          <SelectContent>
            {company?.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* OFFICE */}
      <div>
        <label className="mb-1 block text-sm font-medium">Office</label>
        <Select
          value={form.office_id ?? ''}
          disabled={!form.company_id}
          onValueChange={(val) => handleChange('office_id', val)}
        >
          <SelectTrigger>
            <SelectValue placeholder="Pilih Office" />
          </SelectTrigger>
          <SelectContent>
            {office?.map((o) => (
              <SelectItem key={o.id} value={o.id}>
                {o.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* NAME */}
      <div className="md:col-span-2">
        <label className="mb-1 block text-sm font-medium">Nama kategori</label>
        <Input
          value={form.name ?? ''}
          onChange={(e) => handleChange('name', e.target.value)}
          placeholder="name category..."
        />
      </div>

      {/* DESCRIPTION (FIXED) */}
      <div className="md:col-span-2">
        <label className="mb-1 block text-sm font-medium">Description</label>
        <Textarea
          value={form.description ?? ''}
          onChange={(e) => handleChange('description', e.target.value)}
          placeholder="description"
          className="min-h-[120px]"
        />
      </div>
    </div>
  );
}
