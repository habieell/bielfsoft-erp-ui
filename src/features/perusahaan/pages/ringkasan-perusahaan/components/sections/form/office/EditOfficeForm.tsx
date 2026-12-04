'use client';

import React, { useState, useEffect, useCallback } from 'react';
import type { EditOfficeForm as EditOfficeFormType } from '@/types/company';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import { useAllCandidatesHRFinance } from '@/api/company';

interface Props {
  companyId: string;
  formData: EditOfficeFormType;
  onChange?: (data: EditOfficeFormType) => void;
}

export default function EditOfficeForm({ formData, onChange }: Props) {
  const [form, setForm] = useState<EditOfficeFormType>(formData);

  const { hr, finance, loading } = useAllCandidatesHRFinance();

  useEffect(() => {
    setForm(formData);
  }, [formData]);

  const handleChange = useCallback(
    <K extends keyof EditOfficeFormType>(field: K, value: EditOfficeFormType[K]) => {
      const updated = { ...form, [field]: value };
      setForm(updated);
      onChange?.(updated);
    },
    [form, onChange]
  );

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <div>
        <label className="mb-1 block text-sm font-medium">Nama Office</label>
        <Input
          value={form.name}
          onChange={(e) => handleChange('name', e.target.value)}
          placeholder="Masukkan nama office"
        />
      </div>

      {/* Type Office */}
      <div>
        <label className="mb-1 block text-sm font-medium">Type Office</label>
        <Select value={form.office_type} onValueChange={(val) => handleChange('office_type', val)}>
          <SelectTrigger>
            <SelectValue placeholder="Pilih type office" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="head_office">Kantor Pusat</SelectItem>
            <SelectItem value="branch">Kantor Cabang</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Phone */}
      <div>
        <label className="mb-1 block text-sm font-medium">Phone Number</label>
        <Input
          value={form.phone_number || ''}
          onChange={(e) => handleChange('phone_number', e.target.value)}
          placeholder="+62"
        />
      </div>

      {/* Email */}
      <div>
        <label className="mb-1 block text-sm font-medium">Email</label>
        <Input
          type="email"
          value={form.email || ''}
          onChange={(e) => handleChange('email', e.target.value)}
          placeholder="email@example.com"
        />
      </div>

      {/* HR */}
      <div>
        <label className="mb-1 block text-sm font-medium">Penanggung Jawab (HR)</label>
        <Select value={form.hr_id || ''} onValueChange={(val) => handleChange('hr_id', val)}>
          <SelectTrigger>
            <SelectValue placeholder={loading ? 'Loading...' : 'Pilih HR'} />
          </SelectTrigger>
          <SelectContent>
            {hr?.map((u) => (
              <SelectItem value={String(u.id)} key={u.id}>
                {u.first_name} {u.last_name ?? ''}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Finance */}
      <div>
        <label className="mb-1 block text-sm font-medium">Penanggung Jawab (Finance)</label>
        <Select
          value={form.finance_id || ''}
          onValueChange={(val) => handleChange('finance_id', val)}
        >
          <SelectTrigger>
            <SelectValue placeholder={loading ? 'Loading...' : 'Pilih Finance'} />
          </SelectTrigger>
          <SelectContent>
            {finance?.map((u) => (
              <SelectItem value={String(u.id)} key={u.id}>
                {u.first_name} {u.last_name ?? ''}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
