'use client';

import React, { useState, useEffect } from 'react';
import { IUpdateAnnualLeaveBalance } from '@/types/attendance';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

interface EditAnnualLeaveFormProps {
  formData?: IUpdateAnnualLeaveBalance;
  onChange?: (data: IUpdateAnnualLeaveBalance) => void;
}

export default function EditAnnualLeaveForm({ formData, onChange }: EditAnnualLeaveFormProps) {
  const [form, setForm] = useState<IUpdateAnnualLeaveBalance>({
    ...formData,
  });

  useEffect(() => {
    if (formData) {
      setForm((prev) => ({
        ...prev,
        ...formData,
      }));
    }
  }, [formData]);

  useEffect(() => {
    if (!formData?.id) return;
    onChange?.({ ...form, id: formData.id });
  }, [form, onChange, formData?.id]);

  const handleChange = (field: keyof typeof form, value: any) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {/* KARYAWAN */}
      <div>
        <label className="mb-1 block text-sm font-medium">Karyawan</label>

        <Input
          type="text"
          className="text-black"
          value={`${form.first_name ?? ''} ${form.last_name ?? ''}`}
          readOnly
          disabled
        />

        <p className="mt-1 text-xs text-gray-500">* Data karyawan tidak dapat diubah</p>
      </div>

      {/* JATAH CUTI */}
      <div>
        <label className="mb-1 block text-sm font-medium">Jatah Cuti (hari)</label>
        <Input
          type="number"
          min={0}
          value={form.quota_days ?? ''}
          onChange={(e) =>
            handleChange('quota_days', e.target.value ? Number(e.target.value) : undefined)
          }
          placeholder="Contoh: 12"
        />
        <p className="mt-1 text-xs text-gray-500">
          * Remaining cuti akan dihitung otomatis oleh sistem
        </p>
      </div>

      {/* SISA CUTI */}
      <div>
        <label className="mb-1 block text-sm font-medium">Sisa cuti (hari)</label>
        <Input
          type="number"
          min={0}
          value={form.remaining_days ?? ''}
          onChange={(e) =>
            handleChange('remaining_days', e.target.value ? Number(e.target.value) : undefined)
          }
        />
        <p className="mt-1 text-xs text-gray-500">
          * Remaining cuti akan dihitung otomatis oleh sistem
        </p>
      </div>

      {/* VALID FROM */}
      <div>
        <label className="mb-1 block text-sm font-medium">Berlaku Dari</label>
        <Input
          type="date"
          value={form.valid_from ? form.valid_from.split('T')[0] : ''}
          onChange={(e) => handleChange('valid_from', e.target.value)}
        />
      </div>

      {/* VALID UNTIL */}
      <div>
        <label className="mb-1 block text-sm font-medium">Berlaku Sampai</label>
        <Input
          type="date"
          value={form.valid_until ? form.valid_until.split('T')[0] : ''}
          onChange={(e) => handleChange('valid_until', e.target.value)}
        />
      </div>

      {/* NOTE — FULL WIDTH */}
      <div className="md:col-span-2">
        <label className="mb-1 block text-sm font-medium">Catatan (opsional)</label>
        <Textarea
          rows={3}
          value={form.note || ''}
          onChange={(e) => handleChange('note', e.target.value)}
          placeholder="Contoh: Penyesuaian kebijakan cuti"
        />
      </div>
    </div>
  );
}
