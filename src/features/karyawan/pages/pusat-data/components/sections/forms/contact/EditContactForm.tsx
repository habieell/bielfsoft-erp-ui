'use client';

import React, { useState, useEffect } from 'react';
import { IUpdateContact } from '@/types/employee';
import { Input } from '@/components/ui/input';

interface EditContactFormProps {
  userId: string;
  formData?: IUpdateContact;
  onChange?: (data: IUpdateContact) => void;
}

export default function EditContactForm({ userId, formData, onChange }: EditContactFormProps) {
  const [form, setForm] = useState<IUpdateContact>({
    primary_mail: '',
    secondary_mail: '',
    primary_phone: '',
    secondary_phone: '',
    home_phone: '',
    emergency_contact_1: '',
    emergency_contact_2: '',
    emergency_contact_3: '',
    ...formData,
  });

  useEffect(() => {
    if (formData) {
      setForm((prev) => ({ ...prev, ...formData, office_id: userId }));
    }
  }, [formData, userId]);

  // Panggil onChange setiap kali form berubah
  useEffect(() => {
    onChange?.(form);
  }, [form, onChange]);

  const handleChange = (field: keyof IUpdateContact, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {/* Email Utama */}
      <div className="md:col-span-2">
        <label className="mb-1 block text-sm font-medium">Email Utama</label>
        <Input
          type="email"
          value={form.primary_mail ?? ''}
          onChange={(e) => handleChange('primary_mail', e.target.value)}
          placeholder="Masukkan email utama"
        />
      </div>

      {/* Email Sekunder */}
      <div className="md:col-span-2">
        <label className="mb-1 block text-sm font-medium">Email Sekunder</label>
        <Input
          type="email"
          value={form.secondary_mail ?? ''}
          onChange={(e) => handleChange('secondary_mail', e.target.value)}
          placeholder="Masukkan email sekunder"
        />
      </div>

      {/* Telepon Utama */}
      <div>
        <label className="mb-1 block text-sm font-medium">No. Telepon Utama</label>
        <Input
          type="text"
          value={form.primary_phone ?? ''}
          onChange={(e) => handleChange('primary_phone', e.target.value)}
          placeholder="Masukkan nomor telepon utama"
        />
      </div>

      {/* Telepon Sekunder */}
      <div>
        <label className="mb-1 block text-sm font-medium">No. Telepon Sekunder</label>
        <Input
          type="text"
          value={form.secondary_phone ?? ''}
          onChange={(e) => handleChange('secondary_phone', e.target.value)}
          placeholder="Masukkan nomor telepon sekunder"
        />
      </div>

      {/* Telepon Rumah */}
      <div className="md:col-span-2">
        <label className="mb-1 block text-sm font-medium">Telepon Rumah</label>
        <Input
          type="text"
          value={form.home_phone ?? ''}
          onChange={(e) => handleChange('home_phone', e.target.value)}
          placeholder="Masukkan nomor telepon rumah"
        />
      </div>

      {/* Kontak Darurat */}
      <div>
        <label className="mb-1 block text-sm font-medium">Kontak Darurat 1</label>
        <Input
          type="text"
          value={form.emergency_contact_1 ?? ''}
          onChange={(e) => handleChange('emergency_contact_1', e.target.value)}
          placeholder="Masukkan kontak darurat 1"
        />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Kontak Darurat 2</label>
        <Input
          type="text"
          value={form.emergency_contact_2 ?? ''}
          onChange={(e) => handleChange('emergency_contact_2', e.target.value)}
          placeholder="Masukkan kontak darurat 2"
        />
      </div>
      <div className="md:col-span-2">
        <label className="mb-1 block text-sm font-medium">Kontak Darurat 3</label>
        <Input
          type="text"
          value={form.emergency_contact_3 ?? ''}
          onChange={(e) => handleChange('emergency_contact_3', e.target.value)}
          placeholder="Masukkan kontak darurat 3"
        />
      </div>
    </div>
  );
}
