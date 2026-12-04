'use client';

import React, { useState, useEffect } from 'react';
import { ICreateStatus, TaxStatus } from '@/types/employee';
import { Card } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface AddStatusFormProps {
  userId: string;
  formData?: ICreateStatus;
  onChange?: (data: ICreateStatus) => void;
}

export default function AddStatusForm({ userId, formData, onChange }: AddStatusFormProps) {
  const [form, setForm] = useState<ICreateStatus>(
    formData || {
      user_id: userId,
      marital_status: 'SINGLE',
      tax_status: undefined,
    }
  );

  // Sinkronisasi formData dari parent
  useEffect(() => {
    if (formData) setForm(formData);
  }, [formData]);

  // Emit perubahan ke parent
  useEffect(() => {
    onChange?.(form);
  }, [form, onChange]);

  const handleChange = <K extends keyof ICreateStatus>(field: K, value: ICreateStatus[K]) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <Card className="p-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Hubungan / Status */}
        <div>
          <label className="mb-1 block text-sm font-medium">Status</label>
          <Select
            value={form.marital_status}
            onValueChange={(val) =>
              handleChange('marital_status', val as ICreateStatus['marital_status'])
            }
          >
            <SelectTrigger>
              <SelectValue placeholder="Pilih Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="SINGLE">Belum Menikah</SelectItem>
              <SelectItem value="MARRIED">Menikah</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">Status Pajak</label>
          <Select
            value={form.tax_status ?? undefined}
            onValueChange={(val) => handleChange('tax_status', val as TaxStatus)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Pilih Status Pajak" />
            </SelectTrigger>
            <SelectContent>
              {/* Tidak Kawin */}
              <SelectItem value="TK/0">TK/0 – Tidak Kawin, 0 Tanggungan</SelectItem>
              <SelectItem value="TK/1">TK/1 – Tidak Kawin, 1 Tanggungan</SelectItem>
              <SelectItem value="TK/2">TK/2 – Tidak Kawin, 2 Tanggungan</SelectItem>
              <SelectItem value="TK/3">TK/3 – Tidak Kawin, 3 Tanggungan</SelectItem>

              {/* Kawin */}
              <SelectItem value="K/0">K/0 – Kawin, 0 Tanggungan</SelectItem>
              <SelectItem value="K/1">K/1 – Kawin, 1 Tanggungan</SelectItem>
              <SelectItem value="K/2">K/2 – Kawin, 2 Tanggungan</SelectItem>
              <SelectItem value="K/3">K/3 – Kawin, 3 Tanggungan</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </Card>
  );
}
