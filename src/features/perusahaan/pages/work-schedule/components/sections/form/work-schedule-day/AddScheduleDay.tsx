'use client';

import React, { useState, useEffect } from 'react';
import { CreateWorkScheduleDay } from '@/types/company';
import { Input } from '@/components/ui/input';
import { getLocal } from '@/utils/clientStorage';

interface AddScheduleWorkDayProps {
  workScheduleId: string;
  formData?: CreateWorkScheduleDay;
  onChange?: (data: CreateWorkScheduleDay) => void;
}

const STORAGE_KEY = 'add_schedule_work_day_form';

export default function AddScheduleWorkDayForm({
  workScheduleId,
  formData,
  onChange,
}: AddScheduleWorkDayProps) {
  const [form, setForm] = useState<CreateWorkScheduleDay>(
    formData || {
      weekday: '',
      start_time: '',
      end_time: '',
      max_late_minutes: 0,
      extend_minutes: 0,
      late_deduction_percent: 0,
      absence_deduction_percent: 0,
      early_leave_deduction_percent: 0,
      work_schedules_id: workScheduleId,
    }
  );

  // Load dari localStorage
  useEffect(() => {
    const saved = getLocal(STORAGE_KEY);
    if (saved) {
      try {
        const parsed: Partial<CreateWorkScheduleDay> = JSON.parse(saved);
        setForm((prev) => ({
          ...prev,
          ...parsed,
          max_late_minutes: Number(parsed.max_late_minutes ?? 0),
          extend_minutes: Number(parsed.extend_minutes ?? 0),
          late_deduction_percent: Number(parsed.late_deduction_percent ?? 0),
          absence_deduction_percent: Number(parsed.absence_deduction_percent ?? 0),
          early_leave_deduction_percent: Number(parsed.early_leave_deduction_percent ?? 0),
          work_schedules_id: workScheduleId,
        }));
      } catch {
        console.warn('Gagal parse data form dari localStorage');
      }
    }
  }, [workScheduleId]);

  // Simpan ke localStorage & trigger onChange
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(form));
    onChange?.(form);
  }, [form, onChange]);

  const handleChange = (field: keyof CreateWorkScheduleDay, value: string) => {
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
        <select
          value={form.weekday}
          onChange={(e) => handleChange('weekday', e.target.value)}
          className="w-full rounded-md border p-2"
        >
          <option value="">Pilih Hari</option>
          <option value="MON">Monday</option>
          <option value="TUE">Tuesday</option>
          <option value="WED">Wednesday</option>
          <option value="THU">Thursday</option>
          <option value="FRI">Friday</option>
          <option value="SAT">Saturday</option>
          <option value="SUN">Sunday</option>
        </select>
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
