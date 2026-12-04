'use client';

import React, { useState, useEffect } from 'react';
import type { EditWorkScheduleDay } from '@/types/company';
import { Input } from '@/components/ui/input';

interface Props {
  workScheduleId: string;
  formData?: EditWorkScheduleDay;
  onChange?: (data: EditWorkScheduleDay) => void;
}

export default function EditWorkScheduleDayForm({ workScheduleId, formData, onChange }: Props) {
  const [form, setForm] = useState<EditWorkScheduleDay>({
    weekday: '',
    start_time: '',
    end_time: '',
    max_late_minutes: 0,
    extend_minutes: 0,
    late_deduction_percent: 0,
    absence_deduction_percent: 0,
    early_leave_deduction_percent: 0,
    work_schedules_id: workScheduleId, // langsung assign di awal
    ...formData,
  });

  useEffect(() => {
    if (formData) {
      setForm((prev) => ({
        ...prev,
        ...formData,
        max_late_minutes: Number(formData.max_late_minutes ?? 0),
        extend_minutes: Number(formData.extend_minutes ?? 0),
        late_deduction_percent: Number(formData.late_deduction_percent ?? 0),
        absence_deduction_percent: Number(formData.absence_deduction_percent ?? 0),
        early_leave_deduction_percent: Number(formData.early_leave_deduction_percent ?? 0),
        work_schedules_id: workScheduleId,
      }));
    }
  }, [formData, workScheduleId]);

  useEffect(() => {
    onChange?.(form);
  }, [form, onChange]);

  const handleChange = (field: keyof EditWorkScheduleDay, value: string) => {
    setForm((prev) => ({
      ...prev,
      [field]: [
        'max_late_minutes',
        'extend_minutes',
        'late_deduction_percent',
        'absence_deduction_percent',
        'early_leave_deduction_percent',
      ].includes(field)
        ? Number(value)
        : value,
    }));
  };

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <div>
        <label className="mb-1 block text-sm font-medium">Hari</label>
        <Input
          type="text"
          value={form.weekday}
          onChange={(e) => handleChange('weekday', e.target.value)}
          placeholder="Masukkan nama hari, misal Monday"
          disabled
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">Start Time</label>
        <Input
          type="time"
          value={form.start_time}
          onChange={(e) => handleChange('start_time', e.target.value)}
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">End Time</label>
        <Input
          type="time"
          value={form.end_time}
          onChange={(e) => handleChange('end_time', e.target.value)}
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">Max Late (minutes)</label>
        <Input
          type="number"
          value={form.max_late_minutes}
          onChange={(e) => handleChange('max_late_minutes', e.target.value)}
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">Extend Minutes</label>
        <Input
          type="number"
          value={form.extend_minutes}
          onChange={(e) => handleChange('extend_minutes', e.target.value)}
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">Late Deduction (%)</label>
        <Input
          type="number"
          value={form.late_deduction_percent}
          onChange={(e) => handleChange('late_deduction_percent', e.target.value)}
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">Absence Deduction (%)</label>
        <Input
          type="number"
          value={form.absence_deduction_percent}
          onChange={(e) => handleChange('absence_deduction_percent', e.target.value)}
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium">Early Leave Deduction (%)</label>
        <Input
          type="number"
          value={form.early_leave_deduction_percent}
          onChange={(e) => handleChange('early_leave_deduction_percent', e.target.value)}
        />
      </div>
    </div>
  );
}
