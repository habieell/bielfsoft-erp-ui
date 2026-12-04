'use client';

import React, { useState, useEffect } from 'react';
import { ICreateVehicle } from '@/types/assets';
import { Input } from '@/components/ui/input';
import { useGetAllCompany, useGetAllOffice } from '@/api/company';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import { getLocal } from '@/utils/clientStorage';

interface AddVehicleFormProps {
  formData?: Partial<ICreateVehicle>;
  onChange?: (data: Partial<ICreateVehicle>) => void;
}

const STORAGE_KEY = 'add_vehicle_form';

export default function AddVehicleForm({ formData, onChange }: AddVehicleFormProps) {
  const [form, setForm] = useState<Partial<ICreateVehicle>>(formData ?? {});

  /* ===== DATA ===== */
  const { company } = useGetAllCompany();
  const { office } = useGetAllOffice(form.company_id);

  /* ===== LOAD DRAFT ===== */
  useEffect(() => {
    const saved = getLocal(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as Partial<ICreateVehicle>;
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

  const handleChange = <K extends keyof ICreateVehicle>(
    field: K,
    value: ICreateVehicle[K] | undefined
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

      {/* BRAND */}
      <div>
        <label className="mb-1 block text-sm font-medium">Brand</label>
        <Input
          value={form.brand ?? ''}
          onChange={(e) => handleChange('brand', e.target.value)}
          placeholder="Contoh: Toyota"
        />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">Jenis Kendaraan</label>
        <Select value={form.kind} onValueChange={(val) => handleChange('kind', val)}>
          <SelectTrigger>
            <SelectValue placeholder="Pilih Jenis Kendaraan" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="CAR">Mobil</SelectItem>
            <SelectItem value="MOTORCYCLE">Motor</SelectItem>
            <SelectItem value="TRUCK">Truck</SelectItem>
            <SelectItem value="BUS">Bis</SelectItem>
            <SelectItem value="OTHER">Lainnya</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* MODEL */}
      <div>
        <label className="mb-1 block text-sm font-medium">Model</label>
        <Input
          value={form.model ?? ''}
          onChange={(e) => handleChange('model', e.target.value)}
          placeholder="Contoh: Avanza"
        />
      </div>

      {/* PLATE NUMBER */}
      <div>
        <label className="mb-1 block text-sm font-medium">Plat Nomor</label>
        <Input
          value={form.plate_number ?? ''}
          onChange={(e) => handleChange('plate_number', e.target.value)}
          placeholder="B 1234 ABC"
        />
      </div>

      {/* YEAR */}
      <div>
        <label className="mb-1 block text-sm font-medium">Tahun Produksi</label>
        <Input
          type="number"
          value={form.manufacture_year ?? ''}
          onChange={(e) =>
            handleChange('manufacture_year', e.target.value ? Number(e.target.value) : undefined)
          }
        />
      </div>

      {/* COLOR — full width */}
      <div>
        <label className="mb-1 block text-sm font-medium">Warna</label>
        <Input
          value={form.color ?? ''}
          onChange={(e) => handleChange('color', e.target.value)}
          placeholder="Hitam"
        />
      </div>
    </div>
  );
}
