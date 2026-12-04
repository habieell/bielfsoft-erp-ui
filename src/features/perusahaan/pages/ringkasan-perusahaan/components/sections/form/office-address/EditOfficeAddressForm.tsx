'use client';

import React, { useState, useEffect } from 'react';
import type { EditOfficeAddressForm as EditOfficeAddressFormType } from '@/types/company';
import { Input } from '@/components/ui/input';

interface Props {
  officeId: string;
  formData?: EditOfficeAddressFormType;
  onChange?: (data: EditOfficeAddressFormType) => void;
}

export default function EditOfficeAddressForm({ officeId, formData, onChange }: Props) {
  const [form, setForm] = useState<EditOfficeAddressFormType>({
    street: '',
    rt: '',
    rw: '',
    village: '',
    sub_district: '',
    city: '',
    province: '',
    country: '',
    postal_code: '',
    office_id: officeId,
    ...formData,
  });

  // Update form jika ada perubahan dari props (formData / officeId)
  useEffect(() => {
    if (formData) {
      setForm((prev) => ({ ...prev, ...formData, office_id: officeId }));
    }
  }, [formData, officeId]);

  // Panggil onChange setiap kali form berubah
  useEffect(() => {
    onChange?.(form);
  }, [form, onChange]);

  const handleChange = (field: keyof EditOfficeAddressFormType, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {/* Jalan */}
      <div className="md:col-span-2">
        <label className="mb-1 block text-sm font-medium">Jalan</label>
        <Input
          type="text"
          value={form.street || ''}
          onChange={(e) => handleChange('street', e.target.value)}
          placeholder="Masukkan nama jalan"
        />
      </div>

      {/* RT & RW */}
      <div>
        <label className="mb-1 block text-sm font-medium">RT</label>
        <Input
          type="text"
          value={form.rt || ''}
          onChange={(e) => handleChange('rt', e.target.value)}
          placeholder="RT"
        />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">RW</label>
        <Input
          type="text"
          value={form.rw || ''}
          onChange={(e) => handleChange('rw', e.target.value)}
          placeholder="RW"
        />
      </div>

      {/* Kelurahan / Desa */}
      <div>
        <label className="mb-1 block text-sm font-medium">Kelurahan / Desa</label>
        <Input
          type="text"
          value={form.village || ''}
          onChange={(e) => handleChange('village', e.target.value)}
          placeholder="Masukkan nama kelurahan / desa"
        />
      </div>

      {/* Kecamatan */}
      <div>
        <label className="mb-1 block text-sm font-medium">Kecamatan</label>
        <Input
          type="text"
          value={form.sub_district || ''}
          onChange={(e) => handleChange('sub_district', e.target.value)}
          placeholder="Masukkan nama kecamatan"
        />
      </div>

      {/* Kota */}
      <div>
        <label className="mb-1 block text-sm font-medium">Kota / Kabupaten</label>
        <Input
          type="text"
          value={form.city || ''}
          onChange={(e) => handleChange('city', e.target.value)}
          placeholder="Masukkan nama kota / kabupaten"
        />
      </div>

      {/* Provinsi */}
      <div>
        <label className="mb-1 block text-sm font-medium">Provinsi</label>
        <Input
          type="text"
          value={form.province || ''}
          onChange={(e) => handleChange('province', e.target.value)}
          placeholder="Masukkan nama provinsi"
        />
      </div>

      {/* Negara */}
      <div>
        <label className="mb-1 block text-sm font-medium">Negara</label>
        <Input
          type="text"
          value={form.country || ''}
          onChange={(e) => handleChange('country', e.target.value)}
          placeholder="Masukkan nama negara"
        />
      </div>

      {/* Kode Pos */}
      <div>
        <label className="mb-1 block text-sm font-medium">Kode Pos</label>
        <Input
          type="text"
          value={form.postal_code || ''}
          onChange={(e) => handleChange('postal_code', e.target.value)}
          placeholder="Masukkan kode pos"
        />
      </div>
    </div>
  );
}
