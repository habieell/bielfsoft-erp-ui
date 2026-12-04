'use client';

import React, { useState, useEffect } from 'react';
import { EditPositionForm as EditPositionFormType } from '@/types/company';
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

interface EditPositionFormProps {
  departmentId: string;
  formData?: EditPositionFormType;
  onChange?: (data: EditPositionFormType) => void;
}

export default function EditPositionForm({
  departmentId,
  formData,
  onChange,
}: EditPositionFormProps) {
  const [form, setForm] = useState<EditPositionFormType>({
    name: '',
    description: null,
    department_id: departmentId,
    position_level_id: '',
    ...formData, // Prefill jika ada
  });

  const { positionLevel: levels, positionLevelLoading } = useGetAllPositionLevel();

  // Update state jika formData berubah
  useEffect(() => {
    if (formData) {
      setForm({
        name: formData.name || '',
        description: formData.description || null,
        department_id: departmentId,
        position_level_id: formData.position_level_id || '',
      });
    }
  }, [formData, departmentId]);

  // Trigger onChange, tetap sertakan id
  useEffect(() => {
    if (!formData?.id) return;
    onChange?.({ ...form, id: formData.id });
  }, [form, onChange, formData?.id]);

  const handleChange = (field: keyof typeof form, value: any) => {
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
