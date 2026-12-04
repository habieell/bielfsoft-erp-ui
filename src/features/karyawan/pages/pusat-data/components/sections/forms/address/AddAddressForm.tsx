'use client';

import React, { useState, useEffect } from 'react';
import { ICreateAddress } from '@/types/employee';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { getLocal } from '@/utils/clientStorage';

interface AddAddressFormProps {
  userId: string;
  formData?: ICreateAddress;
  onChange?: (data: ICreateAddress) => void;
}

const STORAGE_KEY = 'add_office_address_form';

export default function AddAddressForm({ userId, formData, onChange }: AddAddressFormProps) {
  const [form, setForm] = useState<ICreateAddress>(
    formData || {
      user_id: userId,
      address_type: 'OWN_HOME',
      street: '',
      rt: '',
      rw: '',
      village: '',
      sub_district: '',
      city: '',
      province: '',
      country: '',
      postal_code: '',
    }
  );

  // Load data dari localStorage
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

  // Simpan ke localStorage dan panggil onChange
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(form));
    onChange?.(form);
  }, [form, onChange]);

  const handleChange = (field: keyof ICreateAddress, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {/* Address Type */}
      <div className="md:col-span-2">
        <label className="mb-1 block text-sm font-medium">Tipe Alamat</label>
        <Select
          value={form.address_type}
          onValueChange={(val) => handleChange('address_type', val)}
        >
          <SelectTrigger>
            <SelectValue placeholder="Pilih Tipe Alamat" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="PARENT_HOME">Alamat Orang Tua</SelectItem>
            <SelectItem value="OWN_HOME">Rumah Sendiri</SelectItem>
            <SelectItem value="RENTED">Rumah Sewa</SelectItem>
            <SelectItem value="DORM">Asrama</SelectItem>
            <SelectItem value="OTHER">Lainnya</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Jalan */}
      <div className="md:col-span-2">
        <label className="mb-1 block text-sm font-medium">Jalan</label>
        <Input
          type="text"
          value={form.street || ''}
          onChange={(e) => handleChange('street', e.target.value)}
        />
      </div>

      {/* RT / RW */}
      <div>
        <label className="mb-1 block text-sm font-medium">RT</label>
        <Input
          type="text"
          value={form.rt || ''}
          onChange={(e) => handleChange('rt', e.target.value)}
        />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">RW</label>
        <Input
          type="text"
          value={form.rw || ''}
          onChange={(e) => handleChange('rw', e.target.value)}
        />
      </div>

      {/* Kelurahan / Desa */}
      <div>
        <label className="mb-1 block text-sm font-medium">Kelurahan / Desa</label>
        <Input
          type="text"
          value={form.village || ''}
          onChange={(e) => handleChange('village', e.target.value)}
        />
      </div>

      {/* Kecamatan */}
      <div>
        <label className="mb-1 block text-sm font-medium">Kecamatan</label>
        <Input
          type="text"
          value={form.sub_district || ''}
          onChange={(e) => handleChange('sub_district', e.target.value)}
        />
      </div>

      {/* Kota */}
      <div>
        <label className="mb-1 block text-sm font-medium">Kota / Kabupaten</label>
        <Input
          type="text"
          value={form.city || ''}
          onChange={(e) => handleChange('city', e.target.value)}
        />
      </div>

      {/* Provinsi */}
      <div>
        <label className="mb-1 block text-sm font-medium">Provinsi</label>
        <Input
          type="text"
          value={form.province || ''}
          onChange={(e) => handleChange('province', e.target.value)}
        />
      </div>

      {/* Negara */}
      <div>
        <label className="mb-1 block text-sm font-medium">Negara</label>
        <Input
          type="text"
          value={form.country || ''}
          onChange={(e) => handleChange('country', e.target.value)}
        />
      </div>

      {/* Kode Pos */}
      <div>
        <label className="mb-1 block text-sm font-medium">Kode Pos</label>
        <Input
          type="text"
          value={form.postal_code || ''}
          onChange={(e) => handleChange('postal_code', e.target.value)}
        />
      </div>
    </div>
  );
}
