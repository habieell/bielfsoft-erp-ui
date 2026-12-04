'use client';

import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Pencil, RefreshCcw, Calendar } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import {
  useGetCalendarDays,
  updateSingle,
  resetCalendarDates,
  generateCalendarYear,
} from '@/api/calender';
import { CalendarDay, UpdateCalendarForm } from '@/types/calendar';
import UpdateCalendar from '../form/UpdateForm';
import ModalForm from '@/components/ui/modal-form';
import { useAlert } from '@/components/providers/alert-dialog-global';
import { usePermission } from '@/auth/permission/use-permission';

/* ================= CONSTANTS ================= */
const DAYS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];

/* ================= HELPERS ================= */
function buildCalendarGrid(year: number, month: number, days: CalendarDay[]) {
  const start = new Date(year, month - 1, 1);
  const startDay = start.getDay() === 0 ? 6 : start.getDay() - 1;

  const grid: (CalendarDay | null)[] = [];

  for (let i = 0; i < startDay; i++) grid.push(null);
  days.forEach((d) => grid.push(d));
  while (grid.length < 42) grid.push(null);

  return grid;
}

function formatMonthLabel(year: number, month: number) {
  return new Date(year, month - 1, 1).toLocaleDateString('id-ID', {
    month: 'long',
    year: 'numeric',
  });
}

function isToday(date: string) {
  const today = new Date();
  const d = new Date(date);

  return (
    today.getFullYear() === d.getFullYear() &&
    today.getMonth() === d.getMonth() &&
    today.getDate() === d.getDate()
  );
}

/* ================= PAGE ================= */
export default function ScCalendarPage() {
  const today = new Date();
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const alert = useAlert();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth() + 1);
  const { canCreate, canEdit } = usePermission();
  const [mode, setMode] = useState<'single' | 'bulk'>('single');
  const [selectedDates, setSelectedDates] = useState<string[]>([]);
  const canEditCalendar = canEdit('CALENDAR');

  const { days, daysLoading, daysError, refreshDays } = useGetCalendarDays({
    year,
    month,
    page: 1,
    perPage: 31,
  });
  const [editFormData, setEditFormData] = useState<UpdateCalendarForm | null>(null);

  const [originalEditData, setOriginalEditData] = useState<UpdateCalendarForm | null>(null);

  /* ---------------- UTILS ---------------- */
  const getChangedFields = <T extends Record<string, any>>(newData: T, oldData: T): Partial<T> => {
    const changed: Partial<T> = {};
    for (const key in newData) {
      if (newData[key] !== oldData[key]) {
        changed[key] = newData[key];
      }
    }
    return changed;
  };

  const cleanPayload = (obj: Record<string, any>) => {
    return Object.fromEntries(
      Object.entries(obj).filter(([_, v]) => v !== '' && v !== null && v !== undefined)
    );
  };

  //-----------------------HANDLE-------------------------
  const handleBulkReset = async () => {
    if (!selectedDates.length) return;

    alert.confirm(`Reset ${selectedDates.length} tanggal ke default?`, async () => {
      const items = selectedDates.map((date) => ({
        date: toYMD(date),
        is_holiday: false,
        is_national_holiday: false,
        is_joint_leave: false,
        description: '',
        source: 'SYSTEM' as const,
      }));

      const res = await resetCalendarDates({ items });

      if (!res.success) {
        alert.error(res.message);
        return;
      }

      alert.success('Tanggal berhasil di-reset ke default');
      setSelectedDates([]);
      await refreshDays();
    });
  };

  const handleEditSubmit = async () => {
    if (!editFormData?.date || !originalEditData) return;

    alert.confirm('Yakin ingin menyimpan perubahan?', async () => {
      try {
        const changedOnly = getChangedFields(editFormData, originalEditData);

        if (Object.keys(changedOnly).length === 0) {
          alert.info('Tidak ada perubahan');
          return;
        }

        const payload = cleanPayload(changedOnly) as UpdateCalendarForm;

        await updateSingle(toYMD(editFormData.date!), payload);
        await refreshDays();
        alert.success('Component berhasil diperbarui');
        setIsEditModalOpen(false);
        setEditFormData(null);
        setOriginalEditData(null);
      } catch (err: any) {
        alert.error(err?.message || 'Gagal memperbarui component type');
      }
    });
  };

  const handleGenerateYear = async () => {
    alert.confirm(
      `Generate kalender untuk tahun ${year}?\n\nData libur manual akan dipertahankan.`,
      async () => {
        const res = await generateCalendarYear(year);

        if (!res.success) {
          alert.error(res.message);
          return;
        }

        alert.success(`Kalender tahun ${year} berhasil digenerate`);
        await refreshDays();
      }
    );
  };

  const handleDayClick = (day: CalendarDay) => {
    if (mode === 'bulk') {
      setSelectedDates((prev) =>
        prev.includes(day.date) ? prev.filter((d) => d !== day.date) : [...prev, day.date]
      );
      return;
    }

    const payload: UpdateCalendarForm = {
      date: day.date,
      is_holiday: day.is_holiday,
      is_national_holiday: day.is_national_holiday,
      is_joint_leave: day.is_joint_leave,
      description: day.description ?? null,
      source: day.source,
      ref: day.ref ?? '',
    };

    setEditFormData(payload);
    setOriginalEditData(payload);
    setIsEditModalOpen(true);
  };

  const calendarGrid = useMemo(() => buildCalendarGrid(year, month, days), [days, year, month]);

  const holidays = useMemo(
    () => days.filter((d) => d.is_national_holiday || d.is_joint_leave || d.is_holiday),
    [days]
  );

  const handlePrevMonth = () => {
    if (month === 1) {
      setMonth(12);
      setYear((y) => y - 1);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (month === 12) {
      setMonth(1);
      setYear((y) => y + 1);
    } else {
      setMonth((m) => m + 1);
    }
  };
  //=====================HELPER=================================
  const allDatesInMonth = useMemo(() => days.map((d) => d.date), [days]);

  const isAllSelected =
    mode === 'bulk' && selectedDates.length > 0 && selectedDates.length === allDatesInMonth.length;
  //===========================================================================================

  if (daysLoading) {
    return <p className="mt-10 text-center">Loading calendar…</p>;
  }

  if (daysError) {
    return <p className="mt-10 text-center text-red-500">Failed to load calendar</p>;
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      {/* HEADER */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">kalender Perusahaan Demo</h1>
        <div className="flex items-center gap-2">
          <Button size="small" variant="black" onClick={handlePrevMonth}>
            <ChevronLeft size={16} />
          </Button>

          <span className="min-w-[180px] text-center font-medium">
            {formatMonthLabel(year, month)}
          </span>

          <Button size="small" variant="black" onClick={handleNextMonth}>
            <ChevronRight size={16} />
          </Button>
          {canCreate('CALENDAR') && (
            <Button size="small" variant="black" onClick={handleGenerateYear}>
              <Calendar size={16} />
              Generate Calendar {year}
            </Button>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <span className={`text-sm ${mode === 'single' ? 'font-semibold' : 'text-gray-500'}`}>
          Single
        </span>

        <Switch
          checked={mode === 'bulk'}
          onCheckedChange={(checked) => setMode(checked ? 'bulk' : 'single')}
        />

        <span className={`text-sm ${mode === 'bulk' ? 'font-semibold' : 'text-gray-500'}`}>
          Masal
        </span>

        <div
          className={`ml-3 flex items-center gap-2 transition-all duration-200 ease-out ${
            mode === 'bulk'
              ? 'pointer-events-auto translate-y-0 opacity-100'
              : 'pointer-events-none translate-y-1 opacity-0'
          } `}
        >
          <Input
            type="checkbox"
            checked={isAllSelected}
            onChange={() => {
              if (isAllSelected) {
                setSelectedDates([]);
              } else {
                setSelectedDates(allDatesInMonth);
              }
            }}
          />
          <span className="text-sm">Pilih Semua</span>
        </div>

        <div
          className={`flex items-center gap-2 transition-all duration-200 ease-out ${
            mode === 'bulk' && selectedDates.length > 0
              ? 'pointer-events-auto translate-y-0 opacity-100'
              : 'pointer-events-none translate-y-1 opacity-0'
          } `}
        >
          {canEdit('CALENDAR') && (
            <Button
              size="small"
              className="bg-black"
              onClick={() => {
                // open modal bulk edit
              }}
            >
              <Pencil size={16} />
              Edit ({selectedDates.length})
            </Button>
          )}

          <Button size="small" className="bg-danger" onClick={handleBulkReset}>
            <RefreshCcw size={16} />
            Reset
          </Button>
        </div>
      </div>
      {/* CALENDAR */}
      <Card className="p-4">
        <div className="grid grid-cols-7 text-center text-sm font-semibold text-gray-500">
          {DAYS.map((d) => (
            <div key={d} className="py-2">
              {d}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-px bg-gray-200">
          {calendarGrid.map((day, i) => (
            <DayCell
              key={i}
              day={day}
              mode={mode}
              selected={day ? selectedDates.includes(day.date) : false}
              onClick={day && canEditCalendar ? () => handleDayClick(day) : undefined}
            />
          ))}
        </div>
      </Card>

      {/* LEGEND */}
      <div className="flex flex-wrap gap-6 text-sm">
        <Legend color="bg-red-500" label="Libur Nasional" />
        <Legend color="bg-orange-500" label="Cuti Bersama" />
        <Legend color="bg-gray-300" label="Weekend" />
        <Legend color="bg-blue-500" label="Agenda Perusahaan" />
        <Legend color="bg-blue-700" label="Hari Ini" />
      </div>

      {mode === 'bulk' && selectedDates.length > 0 && (
        <Card className="flex items-center justify-between p-3">
          <span className="text-sm">{selectedDates.length} tanggal dipilih</span>

          <div className="flex gap-2">
            <Button size="small">Edit Massal</Button>
            <Button size="small" variant="outline" onClick={() => setSelectedDates([])}>
              Reset Pilihan
            </Button>
          </div>
        </Card>
      )}

      {/* DAFTAR LIBUR */}
      <Card className="p-4">
        <h3 className="mb-2 font-semibold">Daftar Libur & Cuti</h3>

        {holidays.length === 0 ? (
          <p className="text-sm text-gray-500">Tidak ada libur atau cuti pada bulan ini.</p>
        ) : (
          <ul className="space-y-2 text-sm">
            {holidays.map((d) => (
              <li key={d.date} className="flex items-center justify-between rounded border p-2">
                <div>
                  <p className="font-medium">
                    {new Date(d.date).toLocaleDateString('id-ID', {
                      day: 'numeric',
                      month: 'long',
                    })}
                  </p>
                  <p className="text-xs text-gray-600">{d.description || '-'}</p>
                </div>

                {d.is_national_holiday && (
                  <span className="rounded bg-red-500 px-2 py-0.5 text-xs text-white">
                    Libur Nasional
                  </span>
                )}

                {d.is_joint_leave && (
                  <span className="rounded bg-orange-500 px-2 py-0.5 text-xs text-white">
                    Cuti Bersama
                  </span>
                )}
                {d.is_holiday && !d.is_national_holiday && !d.is_joint_leave && (
                  <span className="rounded bg-blue-500 px-2 py-0.5 text-xs text-white">
                    Agenda / Libur Perusahaan
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>
      <ModalForm
        open={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSubmit={handleEditSubmit}
        title="Update Tanggal"
      >
        {editFormData && (
          <UpdateCalendar
            onChange={(data) =>
              setEditFormData((prev) =>
                JSON.stringify(prev) !== JSON.stringify(data) ? data : prev
              )
            }
            formData={editFormData}
          />
        )}
      </ModalForm>
    </div>
  );
}

/* ================= COMPONENTS ================= */
function DayCell({
  day,
  onClick,
  mode,
  selected,
}: {
  day: CalendarDay | null;
  mode: 'single' | 'bulk';
  selected?: boolean;
  onClick?: () => void;
}) {
  if (!day) return <div className="day-cell empty" />;

  let className = 'day-cell';
  let label = '';
  const today = isToday(day.date);

  if (day.is_national_holiday) {
    className += ' holiday-national';
    label = 'Libur Nasional';
  } else if (day.is_joint_leave) {
    className += ' holiday-joint';
    label = 'Cuti Bersama';
  } else if (day.is_holiday) {
    className += ' holiday-company';
    label = 'Agenda';
  } else if (day.is_weekend) {
    className += ' weekend';
    label = 'Weekend';
  }

  if (today) {
    className += ' today';
  }

  if (selected) {
    className += ' selected';
  }

  return (
    <div className={className} onClick={onClick}>
      <div className="day-header">
        <span className="day-number">{day.day}</span>

        <div className="flex items-center gap-1">
          {mode === 'bulk' && <input type="checkbox" checked={selected} readOnly />}

          {today && <span className="today-badge">Hari Ini</span>}
          {day.source === 'COMPANY' && <span className="manual-badge">M</span>}
        </div>
      </div>

      {label && <div className="day-label">{label}</div>}

      {day.description && <div className="day-description">{day.description}</div>}
    </div>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className={`h-3 w-3 rounded ${color}`} />
      <span>{label}</span>
    </div>
  );
}

function toYMD(date: string) {
  return date.slice(0, 10); // ambil YYYY-MM-DD
}
