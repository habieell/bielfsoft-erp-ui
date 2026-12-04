'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { ICreateAssignment } from '@/types/assets';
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
import { getLocal } from '@/utils/clientStorage';
import { useGetAllAsset } from '@/api/assets';
import { useGetAllUsersMin } from '@/api/employee';
import { IUser } from '@/types/employee';
import { IAsset } from '@/types/assets';

interface AddAssignmentFormProps {
  formData?: Partial<ICreateAssignment>;
  onChange?: (data: Partial<ICreateAssignment>) => void;
  mode?: 'USER' | 'PLACE';
}

const STORAGE_KEY = 'add_assignment_form';

export default function AddAssignmentForm({
  formData,
  onChange,
  mode: modeProp,
}: AddAssignmentFormProps) {
  const [form, setForm] = useState<Partial<ICreateAssignment>>(formData ?? {});
  const [mode, setMode] = useState<'USER' | 'PLACE'>(modeProp ?? 'USER');

  const { assets } = useGetAllAsset();
  const availableAssets = useMemo(() => {
    return assets?.filter((asset) => asset.available) ?? [];
  }, [assets]);

  const { user } = useGetAllUsersMin();

  /* ========================= INIT MODE ========================= */
  useEffect(() => {
    if (modeProp) {
      setMode(modeProp);
    } else {
      if (formData?.assigned_place) setMode('PLACE');
      else setMode('USER');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ========================= LOAD DRAFT ========================= */
  useEffect(() => {
    const saved = getLocal(STORAGE_KEY);

    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setForm((prev) => ({ ...prev, ...parsed }));
      } catch {
        console.warn('Gagal parse localStorage form');
      }
    }
  }, []);

  /* ========================= SAVE DRAFT ========================= */
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(form));
    onChange?.(form);
  }, [form, onChange]);

  /* ========================= CHANGE HANDLER ========================= */
  const handleChange = <K extends keyof ICreateAssignment>(
    field: K,
    value: ICreateAssignment[K] | undefined
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  /* ========================= MODE SWITCH ========================= */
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
      {/* SWITCH */}
      {!modeProp && (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => handleModeChange('USER')}
            className={`rounded px-3 py-1 text-sm ${
              mode === 'USER' ? 'bg-black text-white' : 'border'
            }`}
          >
            User
          </button>

          <button
            type="button"
            onClick={() => handleModeChange('PLACE')}
            className={`rounded px-3 py-1 text-sm ${
              mode === 'PLACE' ? 'bg-black text-white' : 'border'
            }`}
          >
            Lokasi
          </button>
        </div>
      )}

      {/* ASSET */}
      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium">Asset</label>
        <ComboboxField<IAsset>
          value={form.asset_id ?? ''}
          items={availableAssets}
          getValue={(item) => item.id}
          getLabel={(item) => `${item.name} (${item.asset_code})`}
          placeholder="Pilih asset"
          onChange={(val) => handleChange('asset_id', val)}
        />
      </div>

      {/* USER */}
      {mode === 'USER' && (
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium">Pemegang Aset</label>
          <ComboboxField<IUser>
            value={form.assignee_user_id ?? ''}
            items={user ?? []}
            getValue={(item) => item.id}
            getLabel={(item) => `${item.first_name} ${item.last_name} - ${item.company.name}`}
            placeholder="Pilih karyawan"
            onChange={(val) => handleChange('assignee_user_id', val)}
          />
        </div>
      )}

      {/* PLACE */}
      {mode === 'PLACE' && (
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium">Lokasi Penggunaan</label>
          <Input
            value={form.assigned_place ?? ''}
            onChange={(e) => handleChange('assigned_place', e.target.value)}
            placeholder="Contoh: Ruang Meeting"
          />
        </div>
      )}

      {/* DATE */}
      <div className="flex flex-col gap-4 md:flex-row">
        <div className="flex w-full flex-col gap-1">
          <label className="text-sm font-medium">Tanggal Assign</label>
          <Input
            type="date"
            value={form.assigned_date ?? ''}
            onChange={(e) => handleChange('assigned_date', e.target.value)}
          />
        </div>

        <div className="flex w-full flex-col gap-1">
          <label className="text-sm font-medium">Tanggal Kembali</label>
          <Input
            type="date"
            value={form.expected_return_date ?? ''}
            onChange={(e) => handleChange('expected_return_date', e.target.value)}
          />
        </div>
      </div>

      {/* QTY + CONDITION */}
      <div className="flex flex-col gap-4 md:flex-row">
        <div className="flex w-full flex-col gap-1">
          <label className="text-sm font-medium">Jumlah</label>
          <Input
            type="number"
            value={form.quantity ?? 0}
            onChange={(e) => handleChange('quantity', Number(e.target.value))}
          />
        </div>

        <div className="flex w-full flex-col gap-1">
          <label className="text-sm font-medium">Kondisi Saat Assign</label>
          <Select
            value={form.condition_on_assign}
            onValueChange={(val) => handleChange('condition_on_assign', val as any)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Pilih kondisi" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="GOOD">Baik</SelectItem>
              <SelectItem value="MINOR_DAMAGE">Kerusakan Ringan</SelectItem>
              <SelectItem value="DAMAGED">Rusak</SelectItem>
              <SelectItem value="UNDER_REPAIR">Perbaikan</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* NOTES */}
      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium">Catatan</label>
        <Textarea
          value={form.notes ?? ''}
          onChange={(e) => handleChange('notes', e.target.value)}
          placeholder="Tambahkan catatan..."
        />
      </div>
    </div>
  );
}
