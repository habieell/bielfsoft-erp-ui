'use client';

import React, { useState, useEffect } from 'react';
import { ICreateContact } from '@/types/employee';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';

interface AddContactFormProps {
  userId: string;
  formData?: ICreateContact;
  onChange?: (data: ICreateContact) => void;
}

export default function AddContactForm({ userId, formData, onChange }: AddContactFormProps) {
  const [form, setForm] = useState<ICreateContact>(
    formData || {
      user_id: userId,
      primary_mail: '',
      secondary_mail: null,
      primary_phone: null,
      secondary_phone: null,
      home_phone: null,
      emergency_contact_1: null,
      emergency_contact_2: null,
      emergency_contact_3: null,
    }
  );

  useEffect(() => {
    if (formData) setForm(formData);
  }, [formData]);

  // Panggil onChange setiap kali form berubah
  useEffect(() => {
    onChange?.(form);
  }, [form, onChange]);

  const handleChange = (field: keyof ICreateContact, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <Card className="p-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Email Utama */}
        <div className="md:col-span-2">
          <label className="mb-1 block text-sm font-medium">Email Utama</label>
          <Input
            type="email"
            value={form.primary_mail}
            onChange={(e) => handleChange('primary_mail', e.target.value)}
          />
        </div>

        {/* Email Sekunder */}
        <div className="md:col-span-2">
          <label className="mb-1 block text-sm font-medium">Email Sekunder</label>
          <Input
            type="email"
            value={form.secondary_mail ?? ''}
            onChange={(e) => handleChange('secondary_mail', e.target.value)}
          />
        </div>

        {/* No. Telepon Utama */}
        <div>
          <label className="mb-1 block text-sm font-medium">No. Telepon Utama</label>
          <Input
            type="text"
            value={form.primary_phone ?? ''}
            onChange={(e) => handleChange('primary_phone', e.target.value)}
          />
        </div>

        {/* No. Telepon Sekunder */}
        <div>
          <label className="mb-1 block text-sm font-medium">No. Telepon Sekunder</label>
          <Input
            type="text"
            value={form.secondary_phone ?? ''}
            onChange={(e) => handleChange('secondary_phone', e.target.value)}
          />
        </div>

        {/* Telepon Rumah */}
        <div>
          <label className="mb-1 block text-sm font-medium">Telepon Rumah</label>
          <Input
            type="text"
            value={form.home_phone ?? ''}
            onChange={(e) => handleChange('home_phone', e.target.value)}
          />
        </div>

        {/* Kontak Darurat 1 */}
        <div>
          <label className="mb-1 block text-sm font-medium">Kontak Darurat 1</label>
          <Input
            type="text"
            value={form.emergency_contact_1 ?? ''}
            onChange={(e) => handleChange('emergency_contact_1', e.target.value)}
          />
        </div>

        {/* Kontak Darurat 2 */}
        <div>
          <label className="mb-1 block text-sm font-medium">Kontak Darurat 2</label>
          <Input
            type="text"
            value={form.emergency_contact_2 ?? ''}
            onChange={(e) => handleChange('emergency_contact_2', e.target.value)}
          />
        </div>

        {/* Kontak Darurat 3 */}
        <div>
          <label className="mb-1 block text-sm font-medium">Kontak Darurat 3</label>
          <Input
            type="text"
            value={form.emergency_contact_3 ?? ''}
            onChange={(e) => handleChange('emergency_contact_3', e.target.value)}
          />
        </div>
      </div>
    </Card>
  );
}
