'use client';

import React, { useState, useEffect } from 'react';
import { IUpdateAssignment } from '@/types/assets';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import { ComboboxField } from '@/components/ui/comobox-field';
import { useGetAllAsset } from '@/api/assets';
import { useGetAllUsersMin } from '@/api/employee';
import { IUser } from '@/types/employee';
import { IAsset } from '@/types/assets';

interface EditAssignmentFormProps {
  formData: Partial<IUpdateAssignment>;
  onChange?: (data: Partial<IUpdateAssignment>) => void;
}

export default function EditAssignmentForm({ formData, onChange }: EditAssignmentFormProps) {
  const [form, setForm] = useState<Partial<IUpdateAssignment>>(formData);

  const { assets } = useGetAllAsset();
  const { user } = useGetAllUsersMin();

  const [mode, setMode] = useState<'USER' | 'PLACE'>('USER');

  useEffect(() => {
    setForm(formData);

    // auto detect mode dari data lama
    if (formData.assigned_place) setMode('PLACE');
    else setMode('USER');
  }, [formData]);

  useEffect(() => {
    onChange?.(form);
  }, [form, onChange]);

  const handleChange = <K extends keyof IUpdateAssignment>(
    field: K,
    value: IUpdateAssignment[K] | undefined
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleModeChange = (val: 'USER' | 'PLACE') => {
    setMode(val);

    setForm((prev) => ({
      ...prev,
      assignee_user_id: val === 'USER' ? prev.assignee_user_id : undefined,
      assigned_place: val === 'PLACE' ? prev.assigned_place : undefined,
    }));
  };

  return (
    <div className="flex flex-col gap-4">
      {/* ===== MODE SWITCH ===== */}
      <div className="flex gap-4">
        <button
          type="button"
          onClick={() => handleModeChange('USER')}
          className={`rounded px-3 py-1 ${mode === 'USER' ? 'bg-black text-white' : 'border'}`}
        >
          Pemegang Aset (User)
        </button>

        <button
          type="button"
          onClick={() => handleModeChange('PLACE')}
          className={`rounded px-3 py-1 ${mode === 'PLACE' ? 'bg-black text-white' : 'border'}`}
        >
          Lokasi
        </button>
      </div>

      {/* ===== ASSET ===== */}
      <div>
        <label className="mb-1 block text-sm font-medium">Asset</label>
        <ComboboxField<IAsset>
          value={form.asset_id ?? ''}
          items={assets ?? []}
          getValue={(item) => item.id}
          getLabel={(item) => `${item.name} (${item.asset_code})`}
          placeholder="Pilih asset"
          onChange={(val) => handleChange('asset_id', val)}
        />
      </div>

      {/* ===== USER ===== */}
      {mode === 'USER' && (
        <div>
          <label className="mb-1 block text-sm font-medium">Pemegang Aset</label>
          <ComboboxField<IUser>
            value={form.assignee_user_id ?? ''}
            items={user ?? []}
            getValue={(item) => item.id}
            getLabel={(item) => `${item.first_name} ${item.last_name}`}
            placeholder="Pilih karyawan"
            onChange={(val) => handleChange('assignee_user_id', val)}
          />
        </div>
      )}

      {/* ===== PLACE ===== */}
      {mode === 'PLACE' && (
        <div>
          <label className="mb-1 block text-sm font-medium">Lokasi Penggunaan</label>
          <Input
            value={form.assigned_place ?? ''}
            onChange={(e) => handleChange('assigned_place', e.target.value)}
            placeholder="Contoh: Ruang Meeting Lantai 2"
          />
        </div>
      )}

      {/* ===== DATE ===== */}
      <div className="flex flex-col gap-4 md:flex-row">
        <div className="flex-1">
          <label className="mb-1 block text-sm font-medium">Tanggal Penyerahan</label>
          <Input
            type="date"
            value={form.assigned_date ?? ''}
            onChange={(e) => handleChange('assigned_date', e.target.value)}
          />
        </div>

        <div className="flex-1">
          <label className="mb-1 block text-sm font-medium">Tanggal Kembali</label>
          <Input
            type="date"
            value={form.expected_return_date ?? ''}
            onChange={(e) => handleChange('expected_return_date', e.target.value)}
          />
        </div>
      </div>

      {/* ===== QTY ===== */}
      <div className="flex flex-col gap-4 md:flex-row">
        <div className="flex-1">
          <label className="mb-1 block text-sm font-medium">Quantity</label>
          <Input
            type="number"
            value={form.quantity ?? 1}
            onChange={(e) => handleChange('quantity', Number(e.target.value))}
          />
        </div>

        <div className="flex-1">
          <label className="mb-1 block text-sm font-medium">Kondisi Saat Diberikan</label>
          <Select
            value={form.condition_on_assign}
            onValueChange={(val) => handleChange('condition_on_assign', val as any)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Pilih kondisi" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="GOOD">Baik</SelectItem>
              <SelectItem value="MINOR_DAMAGE">Ringan</SelectItem>
              <SelectItem value="DAMAGED">Rusak</SelectItem>
              <SelectItem value="UNDER_REPAIR">Perbaikan</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* ===== NOTES ===== */}
      <div>
        <label className="mb-1 block text-sm font-medium">Notes</label>
        <Textarea
          value={form.notes ?? ''}
          onChange={(e) => handleChange('notes', e.target.value)}
        />
      </div>
    </div>
  );
}
