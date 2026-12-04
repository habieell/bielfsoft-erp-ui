'use client';

import React, { useEffect, useState } from 'react';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import { Clock, Banknote, CreditCard } from 'lucide-react';
import { UpdateContractInfo, BANK_LIST } from '@/types/contract';
import { useGetAllWorkScheduleNonParam } from '@/api/company';

interface Props {
  formData?: UpdateContractInfo;
  onChange?: (data: UpdateContractInfo) => void;
}

export default function EditContractInfoForm({ formData, onChange }: Props) {
  const { workSchedule, workScheduleLoading } = useGetAllWorkScheduleNonParam();

  const [form, setForm] = useState<UpdateContractInfo>({
    ...formData,
  });

  /* ================= SYNC DARI PROPS ================= */
  useEffect(() => {
    if (formData) {
      setForm((prev) => ({ ...prev, ...formData }));
    }
  }, [formData]);

  useEffect(() => {
    if (formData) {
      setForm((prev) => ({
        ...prev,
        ...formData,
        work_schedules_id: formData.work_schedules_id ?? formData.work_schedule?.id ?? '',
      }));
    }
  }, [formData]);

  /* ================= EMIT KE PARENT ================= */
  useEffect(() => {
    onChange?.(form);
  }, [form, onChange]);

  /* ================= HANDLE CHANGE ================= */
  const handleChange = <K extends keyof UpdateContractInfo>(
    field: K,
    value: UpdateContractInfo[K]
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const toDateInputValue = (value?: Date | string) => {
    if (!value) return '';

    if (value instanceof Date) {
      return value.toISOString().slice(0, 10);
    }

    // kalau sudah string (YYYY-MM-DD)
    if (typeof value === 'string') {
      return value.slice(0, 10);
    }

    return '';
  };

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {/* ATTENDANCE MODE */}
      <div>
        <label className="mb-1 flex items-center gap-2 text-sm font-medium">
          <Clock size={16} /> Attendance Mode
        </label>
        <Select
          value={form.attendance_mode ?? ''}
          onValueChange={(val) => handleChange('attendance_mode', val as any)}
        >
          <SelectTrigger>
            <SelectValue placeholder="Pilih Mode Kehadiran" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="FLEXIBLE">Flexible</SelectItem>
            <SelectItem value="SCHEDULED">Scheduled</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* WORK SCHEDULE */}
      <div>
        <label className="mb-1 flex items-center gap-2 text-sm font-medium">
          <Clock size={16} /> Jam Kerja
        </label>
        <Select
          key={workScheduleLoading ? 'loading' : 'loaded'}
          value={form.work_schedules_id ?? ''}
          onValueChange={(val) => handleChange('work_schedules_id', val)}
          disabled={workScheduleLoading}
        >
          <SelectTrigger>
            <SelectValue placeholder={workScheduleLoading ? 'Loading...' : 'Pilih Jam Kerja'} />
          </SelectTrigger>

          <SelectContent>
            {workSchedule?.map((w: any) => (
              <SelectItem key={w.id} value={String(w.id)}>
                {w.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* START DATE */}
      <div>
        <label className="mb-1 block text-sm font-medium">Mulai</label>
        <Input
          type="date"
          value={toDateInputValue(form.start_date ?? undefined)}
          onChange={(e) => handleChange('start_date', e.target.value)}
        />
      </div>

      {/* END DATE */}
      <div>
        <label className="mb-1 block text-sm font-medium">Selesai</label>
        <Input
          type="date"
          value={toDateInputValue(form.end_date ?? undefined)}
          onChange={(e) => handleChange('end_date', e.target.value)}
        />
      </div>
      {/* BANK NAME */}
      <div>
        <label className="mb-1 flex items-center gap-2 text-sm font-medium">
          <Banknote size={16} /> Bank Name
        </label>
        <Select
          value={form.bank_name ?? ''}
          onValueChange={(val) => handleChange('bank_name', val)}
        >
          <SelectTrigger>
            <SelectValue placeholder="Pilih Bank" />
          </SelectTrigger>
          <SelectContent>
            {BANK_LIST.map((b) => (
              <SelectItem key={b.code} value={b.code}>
                {b.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* BANK ACCOUNT */}
      <div>
        <label className="mb-1 flex items-center gap-2 text-sm font-medium">
          <CreditCard size={16} /> Bank Account No
        </label>
        <Input
          type="text"
          value={form.bank_account_no ?? ''}
          onChange={(e) => handleChange('bank_account_no', e.target.value)}
        />
      </div>

      {/* ANNUAL LEAVE */}
      <div className="flex items-center gap-3">
        <Switch
          checked={!!form.has_annual_leave}
          onCheckedChange={(v) => handleChange('has_annual_leave', v)}
        />
        <span className="text-sm">Cuti Tahunan</span>
      </div>
    </div>
  );
}
