'use client';

import React, { useEffect, useState } from 'react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { IContractComponentTypeForm } from '@/types/contract';
import { formatIDR, parseIDR } from '@/utils/format';

interface EditContractComponentTypeFormProps {
  formData?: IContractComponentTypeForm;
  onChange?: (data: IContractComponentTypeForm) => void;
}

export default function EditContractComponentTypeForm({
  formData,
  onChange,
}: EditContractComponentTypeFormProps) {
  const [form, setForm] = useState<IContractComponentTypeForm>({
    ...formData,
  });

  /* ===== SYNC DATA (EDIT MODE) ===== */
  useEffect(() => {
    if (formData) {
      setForm(formData);
    }
  }, [formData]);

  /* ===== EMIT CHANGE ===== */
  useEffect(() => {
    if (!formData?.id) return;
    onChange?.({ ...form, id: formData.id });
  }, [form, onChange, formData?.id]);

  const update = <K extends keyof IContractComponentTypeForm>(
    key: K,
    value: IContractComponentTypeForm[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <div className="space-y-6">
      {/* BASIC INFO */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-1">
          <Label>Kode Komponen</Label>
          <Input
            value={form.code ?? ''}
            onChange={(e) => update('code', e.target.value)}
            placeholder="BASIC_SALARY"
          />
        </div>

        <div className="space-y-1">
          <Label>Nama Komponen</Label>
          <Input
            value={form.name ?? ''}
            onChange={(e) => update('name', e.target.value)}
            placeholder="Gaji Pokok"
          />
        </div>

        <div className="space-y-1">
          <Label>Kode Grup</Label>
          <Input
            value={form.group_code ?? ''}
            onChange={(e) => update('group_code', e.target.value)}
            placeholder="SALARY"
          />
        </div>

        <div className="space-y-1">
          <Label>Grup Tampilan</Label>
          <Input
            value={form.display_group ?? ''}
            onChange={(e) => update('display_group', e.target.value)}
            placeholder="Pendapatan"
          />
        </div>
      </div>

      {/* CALCULATION */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="space-y-1">
          <Label>Dasar Perhitungan</Label>
          <Select value={form.calc_basis} onValueChange={(v) => update('calc_basis', v)}>
            <SelectTrigger>
              <SelectValue placeholder="Pilih dasar perhitungan" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="MONTHLY">Bulanan</SelectItem>
              <SelectItem value="DAILY">Harian</SelectItem>
              <SelectItem value="ONCE">Sekali</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1">
          <Label>Nilai Default</Label>
          <Input
            inputMode="numeric"
            value={formatIDR(form.default_amount ?? 0)}
            onChange={(e) => update('default_amount', parseIDR(e.target.value))}
          />
        </div>

        <div className="space-y-1">
          <Label>Urutan Tampilan</Label>
          <Input
            type="number"
            value={form.display_order ?? 1}
            onChange={(e) => update('display_order', Number(e.target.value))}
          />
        </div>
      </div>

      {/* PAYROLL BEHAVIOR */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="flex items-center justify-between rounded-lg border p-3">
          <div>
            <p className="text-sm font-medium">Addition</p>
            <p className="text-xs text-black/50">Menambah nilai gaji</p>
          </div>
          <Switch checked={!!form.is_addition} onCheckedChange={(v) => update('is_addition', v)} />
        </div>

        <div className="flex items-center justify-between rounded-lg border p-3">
          <div>
            <p className="text-sm font-medium">Taxable</p>
            <p className="text-xs text-black/50">Dikenakan pajak</p>
          </div>
          <Switch checked={!!form.taxable} onCheckedChange={(v) => update('taxable', v)} />
        </div>

        <div className="flex items-center justify-between rounded-lg border p-3">
          <div>
            <p className="text-sm font-medium">Aktif</p>
            <p className="text-xs text-black/50">Digunakan dalam payroll</p>
          </div>
          <Switch checked={!!form.is_active} onCheckedChange={(v) => update('is_active', v)} />
        </div>
      </div>

      {/* NOTE */}
      <div className="space-y-1">
        <Label>Catatan</Label>
        <Textarea
          value={form.note ?? ''}
          onChange={(e) => update('note', e.target.value)}
          placeholder="Catatan tambahan (opsional)"
        />
      </div>
    </div>
  );
}
