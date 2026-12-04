'use client';

import React, { useState, useEffect } from 'react';
import { CreateOfficeAddressForm } from '@/types/company';
import { Input } from '@/components/ui/input';
import { getLocal } from '@/utils/clientStorage';

interface AddOfficeAddressFormProps {
  officeId: string;
  formData?: CreateOfficeAddressForm;
  onChange?: (data: CreateOfficeAddressForm) => void;
}

const STORAGE_KEY = 'add_office_address_form';

export default function AddOfficeAddressForm({
  officeId,
  formData,
  onChange,
}: AddOfficeAddressFormProps) {
  const [form, setForm] = useState<CreateOfficeAddressForm>(
    formData || {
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
    }
  );

  // Load data dari localStorage
  useEffect(() => {
    const saved = getLocal(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setForm((prev) => ({ ...prev, ...parsed, office_id: officeId }));
      } catch {
        console.warn('Gagal parse data form dari localStorage');
      }
    }
  }, [officeId]);

  // Simpan ke localStorage dan panggil onChange
  useEffect(() => {
    const { ...dataToSave } = form;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(dataToSave));
    onChange?.(form);
  }, [form, onChange]);

  const handleChange = (field: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {/* Alamat Jalan */}
      <div className="md:col-span-2">
        <label className="mb-1 block text-sm font-medium">Jalan</label>
        <Input
          type="text"
          value={form.street || ''}
          onChange={(e) => handleChange('street', e.target.value)}
          placeholder="Masukkan nama jalan"
        />
      </div>

      {/* RT / RW */}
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
          placeholder="Masukkan provinsi"
        />
      </div>

      {/* Negara */}
      <div>
        <label className="mb-1 block text-sm font-medium">Negara</label>
        <Input
          type="text"
          value={form.country || ''}
          onChange={(e) => handleChange('country', e.target.value)}
          placeholder="Masukkan negara"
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
