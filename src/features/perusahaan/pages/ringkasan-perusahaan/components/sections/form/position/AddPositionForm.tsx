'use client';

import React, { useState, useEffect } from 'react';
import { CreatePositionForm } from '@/types/company';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import { useGetAllPositionLevel } from '@/api/company';
import { Textarea } from '@/components/ui/textarea';
import { getLocal } from '@/utils/clientStorage';

interface AddPositionFormProps {
  departmentId: string;
  formData?: CreatePositionForm;
  onChange?: (data: CreatePositionForm) => void;
}

const STORAGE_KEY = 'add_position_form';

export default function AddPositionForm({
  departmentId,
  formData,
  onChange,
}: AddPositionFormProps) {
  const [form, setForm] = useState<CreatePositionForm>(
    formData || {
      name: '',
      description: null,
      department_id: departmentId,
      position_level_id: '',
    }
  );

  const { positionLevel: levels, positionLevelLoading } = useGetAllPositionLevel();

  // Load data dari localStorage
  useEffect(() => {
    const saved = getLocal(STORAGE_KEY);
    if (saved) {
      try {
        const parsed: Partial<CreatePositionForm> = JSON.parse(saved);
        setForm((prev) => ({ ...prev, ...parsed, department_id: departmentId }));
      } catch {
        console.warn('Gagal parse data form dari localStorage');
      }
    }
  }, [departmentId]);

  // Simpan ke localStorage & trigger onChange
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(form));
    onChange?.(form);
  }, [form, onChange]);

  const handleChange = <K extends keyof CreatePositionForm>(
    field: K,
    value: CreatePositionForm[K]
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-1">
      {/* Nama Position */}
      <div>
        <label className="mb-1 block text-sm font-medium">Nama Position</label>
        <Input
          type="text"
          value={form.name}
          uppercase
          onChange={(e) => handleChange('name', e.target.value)}
          placeholder="nama position"
        />
      </div>

      {/* Description */}
      <div>
        <label className="mb-1 block text-sm font-medium">Deskripsi Posisi</label>
        <Textarea
          value={form.description || ''}
          onChange={(e) => handleChange('description', e.target.value || null)}
          placeholder="Masukkan deskripsi (opsional)"
          rows={3}
        />
      </div>

      {/* Position Level */}
      <div>
        <label className="mb-1 block text-sm font-medium">Posisi Level</label>
        <Select
          value={form.position_level_id || ''}
          onValueChange={(val) => handleChange('position_level_id', val)}
        >
          <SelectTrigger>
            <SelectValue
              placeholder={positionLevelLoading ? 'Loading...' : 'Pilih level position'}
            />
          </SelectTrigger>
          <SelectContent>
            {levels?.map((level) => (
              <SelectItem key={level.id} value={level.id}>
                {level.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
