'use client';

import React, { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import { getLocal } from '@/utils/clientStorage';
import { IReturnAssignment } from '@/types/assets';

interface ReturnAssignmentFormProps {
  formData?: Partial<IReturnAssignment>;
  onChange?: (data: Partial<IReturnAssignment>) => void;
}

const STORAGE_KEY = 'return_assignment_form';

export default function ReturnAssignmentForm({ formData, onChange }: ReturnAssignmentFormProps) {
  const [form, setForm] = useState<Partial<IReturnAssignment>>(formData ?? {});

  /* ===== LOAD DRAFT ===== */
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

  /* ===== SYNC DARI PARENT (EDIT CASE) */
  useEffect(() => {
    if (formData) {
      setForm(formData);
    }
  }, [formData]);

  /* ===== SAVE DRAFT ===== */
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(form));
    onChange?.(form);
  }, [form, onChange]);

  const handleChange = <K extends keyof IReturnAssignment>(
    field: K,
    value: IReturnAssignment[K] | undefined
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <div className="flex flex-col gap-4">
      {/* ===== RETURN DATE ===== */}
      <div>
        <label className="mb-1 block text-sm font-medium">Tanggal Pengembalian</label>
        <Input
          type="date"
          value={form.returned_date ?? ''}
          onChange={(e) => handleChange('returned_date', e.target.value)}
        />
      </div>

      {/* ===== CONDITION ON RETURN ===== */}
      <div>
        <label className="mb-1 block text-sm font-medium">Kondisi Saat Dikembalikan</label>
        <Select
          value={form.condition_on_return}
          onValueChange={(val) => handleChange('condition_on_return', val as any)}
        >
          <SelectTrigger>
            <SelectValue placeholder="Pilih kondisi" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="GOOD">Baik</SelectItem>
            <SelectItem value="MINOR_DAMAGE">Kerusakan Ringan</SelectItem>
            <SelectItem value="DAMAGED">Rusak</SelectItem>
            <SelectItem value="UNDER_REPAIR">Dalam Perbaikan</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* ===== NOTES ===== */}
      <div>
        <label className="mb-1 block text-sm font-medium">Catatan</label>
        <Textarea
          value={form.notes ?? ''}
          onChange={(e) => handleChange('notes', e.target.value)}
          placeholder="Contoh: Sudah dikembalikan dalam kondisi baik"
        />
      </div>
    </div>
  );
}
