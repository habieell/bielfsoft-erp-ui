'use client';

import React, { useState, useEffect } from 'react';
import { IUpdateCategories } from '@/types/assets';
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
import { Switch } from '@/components/ui/switch';

interface EditAssetCategoryFormProps {
  formData?: IUpdateCategories;
  onChange?: (data: IUpdateCategories) => void;
}

export default function EditAssetCategoryForm({ formData, onChange }: EditAssetCategoryFormProps) {
  const [form, setForm] = useState<IUpdateCategories>({
    ...formData,
  });

  /* ===== DATA ===== */
  const { company } = useGetAllCompany();
  const { office } = useGetAllOffice(form.company_id);

  /* ===== SYNC DATA (EDIT MODE) ===== */
  useEffect(() => {
    if (formData) {
      setForm((prev) => ({
        ...prev,
        ...formData,
      }));
    }
  }, [formData]);

  /* ===== EMIT CHANGE ===== */
  useEffect(() => {
    if (!formData?.id) return;
    onChange?.({ ...form, id: formData.id });
  }, [form, onChange, formData?.id]);

  const handleChange = <K extends keyof IUpdateCategories>(
    field: K,
    value: IUpdateCategories[K]
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {/* COMPANY */}
      <div>
        <label className="mb-1 block text-sm font-medium">Company</label>
        <Select
          value={form.company_id}
          onValueChange={(val) => {
            handleChange('company_id', val);
            handleChange('office_id', '');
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
          value={form.office_id}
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

      {/* BRAND */}
      <div>
        <label className="mb-1 block text-sm font-medium">Nama Kategori</label>
        <Input value={form.name} onChange={(e) => handleChange('name', e.target.value)} />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">Description</label>
        <Textarea
          value={form.description ?? ''}
          onChange={(e) => handleChange('description', e.target.value)}
          placeholder="description"
        />
      </div>
      <div className="flex items-center gap-3">
        <Switch checked={form.is_active} onCheckedChange={(v) => handleChange('is_active', v)} />
        <span className="text-sm">Aktif ?</span>
      </div>
    </div>
  );
}
