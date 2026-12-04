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
import { useGetAllUsersMin } from '@/api/employee';
import { IUser } from '@/types/employee';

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
  const { user } = useGetAllUsersMin();

  /* =========================
     MODE DERIVED (NO useEffect)
  ========================= */
  const derivedMode: 'USER' | 'PLACE' = useMemo(() => {
    if (modeProp) return modeProp;
    if (formData?.assigned_place) return 'PLACE';
    return 'USER';
  }, [modeProp, formData?.assigned_place]);

  const [mode, setMode] = useState<'USER' | 'PLACE'>(derivedMode);

  /* ========================= SYNC MODE WHEN PROP CHANGES ========================= */
  useEffect(() => {
    setMode(derivedMode);
  }, [derivedMode]);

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

  /* ========================= SAVE + ONCHANGE ========================= */
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(form));
    onChange?.(form);
  }, [form, onChange]);

  const handleChange = <K extends keyof ICreateAssignment>(
    field: K,
    value: ICreateAssignment[K] | undefined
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
      {/* MODE SWITCH */}
      {!modeProp && (
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium">Tipe Penugasan</label>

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
        </div>
      )}

      {/* USER */}
      {mode === 'USER' && (
        <div>
          <label className="mb-1 block text-sm font-medium">Pemegang Aset (Karyawan)</label>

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
        <div>
          <label className="mb-1 block text-sm font-medium">Lokasi Penggunaan Aset</label>

          <Input
            value={form.assigned_place ?? ''}
            onChange={(e) => handleChange('assigned_place', e.target.value)}
            placeholder="Contoh: Ruang Meeting / Gudang A"
          />
        </div>
      )}

      {/* DATE */}
      <div className="flex flex-col gap-2">
        <label className="text-sm font-medium">Tanggal Penugasan & Pengembalian</label>

        <div className="flex flex-col gap-4 md:flex-row">
          <Input
            type="date"
            value={form.assigned_date ?? ''}
            onChange={(e) => handleChange('assigned_date', e.target.value)}
          />
          <Input
            type="date"
            value={form.expected_return_date ?? ''}
            onChange={(e) => handleChange('expected_return_date', e.target.value)}
          />
        </div>
      </div>

      {/* QTY */}
      <div className="flex flex-col gap-2">
        <label className="text-sm font-medium">Jumlah Aset</label>

        <Input
          type="number"
          value={form.quantity ?? 0}
          onChange={(e) => handleChange('quantity', Number(e.target.value))}
        />
      </div>

      {/* CONDITION */}
      <div className="flex flex-col gap-2">
        <label className="text-sm font-medium">Kondisi Saat Penugasan</label>

        <Select
          value={form.condition_on_assign}
          onValueChange={(val) => handleChange('condition_on_assign', val as any)}
        >
          <SelectTrigger>
            <SelectValue placeholder="Pilih kondisi aset" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="GOOD">Baik</SelectItem>
            <SelectItem value="MINOR_DAMAGE">Ringan</SelectItem>
            <SelectItem value="DAMAGED">Rusak</SelectItem>
            <SelectItem value="UNDER_REPAIR">Perbaikan</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* NOTES */}
      <div className="flex flex-col gap-2">
        <label className="text-sm font-medium">Catatan Tambahan</label>

        <Textarea
          value={form.notes ?? ''}
          onChange={(e) => handleChange('notes', e.target.value)}
          placeholder="Tambahkan catatan jika diperlukan..."
        />
      </div>
    </div>
  );
}
