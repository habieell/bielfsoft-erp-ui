'use client';

import React, { useState, useEffect } from 'react';
import { CreateOfficeForm } from '@/types/company';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import { useAllCandidatesHRFinance } from '@/api/company';
import { getLocal } from '@/utils/clientStorage';

interface AddOfficeFormProps {
  companyId: string;
  formData?: CreateOfficeForm;
  onChange?: (data: CreateOfficeForm) => void;
}

const STORAGE_KEY = 'add_office_form';

export default function AddOfficeForm({ companyId, formData, onChange }: AddOfficeFormProps) {
  const [form, setForm] = useState<CreateOfficeForm>(
    formData || {
      name: '',
      office_type: '',
      phone_number: '',
      email: '',
      hr_id: null,
      finance_id: null,
      company_id: companyId,
    }
  );

  // === Ambil user kandidat (belum tercantol) ===
  const { hr, finance, loading, error } = useAllCandidatesHRFinance();

  // === Load data dari localStorage ===
  useEffect(() => {
    const saved = getLocal(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setForm((prev) => ({ ...prev, ...parsed, company_id: companyId }));
      } catch {
        console.warn('Gagal parse data form dari localStorage');
      }
    }
  }, [companyId]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(form));
    onChange?.(form);
  }, [form, onChange]);

  const handleChange = (field: keyof typeof form, value: any) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {/* Nama Office */}
      <div>
        <label className="mb-1 block text-sm font-medium">Nama Office</label>
        <Input
          type="text"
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

      {/* Phone Number */}
      <div>
        <label className="mb-1 block text-sm font-medium">Phone Number</label>
        <Input
          type="text"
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
          placeholder="example@email.com"
        />
      </div>

      {/* Penanggung Jawab (HR) */}
      <div>
        <label className="mb-1 block text-sm font-medium">Penanggung Jawab (HR)</label>

        <Select value={form.hr_id || ''} onValueChange={(val) => handleChange('hr_id', val)}>
          <SelectTrigger>
            <SelectValue
              placeholder={
                loading ? 'Memuat user...' : error ? 'Gagal memuat user' : 'Pilih User HR'
              }
            />
          </SelectTrigger>

          <SelectContent>
            {loading && <div className="px-3 py-2 text-sm text-gray-500">Memuat user...</div>}

            {error && <div className="px-3 py-2 text-sm text-red-500">Gagal memuat data.</div>}

            {!loading && hr.length === 0 && (
              <div className="px-3 py-2 text-sm text-gray-500">Tidak ada user HR.</div>
            )}

            {hr.map((user) => (
              <SelectItem key={user.id} value={String(user.id)}>
                {user.first_name} {user.last_name} ({user.auth.role})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Penanggung Jawab (Finance) */}
      <div>
        <label className="mb-1 block text-sm font-medium">Penanggung Jawab (Finance)</label>

        <Select
          value={form.finance_id || ''}
          onValueChange={(val) => handleChange('finance_id', val)} // FIX BUG
        >
          <SelectTrigger>
            <SelectValue
              placeholder={
                loading ? 'Memuat user...' : error ? 'Gagal memuat user' : 'Pilih User Finance'
              }
            />
          </SelectTrigger>

          <SelectContent>
            {loading && <div className="px-3 py-2 text-sm text-gray-500">Memuat user...</div>}

            {error && <div className="px-3 py-2 text-sm text-red-500">Gagal memuat data.</div>}

            {!loading && finance.length === 0 && (
              <div className="px-3 py-2 text-sm text-gray-500">Tidak ada user Finance.</div>
            )}

            {finance.map((user) => (
              <SelectItem key={user.id} value={String(user.id)}>
                {user.first_name} {user.last_name} ({user.auth.role})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
