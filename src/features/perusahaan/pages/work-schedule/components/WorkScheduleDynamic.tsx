'use client';

import React, { useState } from 'react';
import {
  useGetAllWorkScheduleDay,
  useGetOneWorkSchedule,
  createWorkScheduleDay,
  editWorkScheduleDay,
  deleteWorkScheduleDay,
} from '@/api/company';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Pencil, Plus, Clock, Trash } from 'lucide-react';
import ModalForm from '@/components/ui/modal-form';
import { useAlert } from '@/components/providers/alert-dialog-global';
import AddWorkScheduleDayForm from './sections/form/work-schedule-day/AddScheduleDay';
import EditWorkScheduleDayForm from './sections/form/work-schedule-day/EditScheduleDay';
import { CreateWorkScheduleDay, EditWorkScheduleDay } from '@/types/company';
import { useRouter } from 'next/navigation';
import { formatToTimeString } from '@/hooks/useFormatTime';

interface Props {
  workScheduleId: string;
}

export default function JamKerjaDetailPanel({ workScheduleId }: Props) {
  const alert = useAlert();
  const router = useRouter();

  const { workScheduleDay, workScheduleDayLoading } = useGetAllWorkScheduleDay(workScheduleId);
  const { workSchedule, workScheduleLoading } = useGetOneWorkSchedule(workScheduleId);

  // State modal
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  // Form state
  const [addFormData, setAddFormData] = useState<CreateWorkScheduleDay | null>(null);
  const [editFormData, setEditFormData] = useState<EditWorkScheduleDay | null>(null);

  if (workScheduleDayLoading || workScheduleLoading) return <Skeleton className="h-24 w-full" />;

  const isEmpty = !workScheduleDay || workScheduleDay.length === 0;

  // 🔹 Tambah jam kerja
  const handleAddSubmit = async () => {
    if (!addFormData?.weekday || !addFormData?.start_time || !addFormData?.end_time) {
      return alert.error('Pastikan semua data jam kerja sudah diisi!');
    }

    alert.confirm('Yakin ingin menambahkan jadwal kerja ini?', async () => {
      const payload: CreateWorkScheduleDay = { ...addFormData };
      const res = await createWorkScheduleDay(payload);

      if (res.success) {
        alert.success('Jam kerja berhasil ditambahkan!');
        setAddFormData(null);
        setIsAddModalOpen(false);
      } else {
        // tampilkan pesan error di modal/alert tanpa crash
        alert.error(res.message || 'Terjadi kesalahan saat menambahkan jam kerja.');
      }
    });
  };

  // 🔹 Edit jadwal kerja
  const handleEditSubmit = async () => {
    if (!editFormData?.id) return alert.error('Data tidak valid!');

    alert.confirm('Yakin ingin menyimpan perubahan jadwal kerja?', async () => {
      try {
        const payload: EditWorkScheduleDay = {
          ...(editFormData.start_time
            ? { start_time: formatToTimeString(editFormData.start_time) }
            : {}),
          ...(editFormData.end_time ? { end_time: formatToTimeString(editFormData.end_time) } : {}),
          ...(editFormData.max_late_minutes !== undefined
            ? { max_late_minutes: editFormData.max_late_minutes }
            : {}),
          ...(editFormData.extend_minutes !== undefined
            ? { extend_minutes: editFormData.extend_minutes }
            : {}),
          ...(editFormData.late_deduction_percent !== undefined
            ? { late_deduction_percent: editFormData.late_deduction_percent }
            : {}),
          ...(editFormData.absence_deduction_percent !== undefined
            ? { absence_deduction_percent: editFormData.absence_deduction_percent }
            : {}),
          ...(editFormData.early_leave_deduction_percent !== undefined
            ? { early_leave_deduction_percent: editFormData.early_leave_deduction_percent }
            : {}),
        };

        const res = await editWorkScheduleDay(editFormData.id!, payload, workScheduleId);
        if (!res) throw new Error('Gagal memperbarui jam kerja');

        alert.success('Jadwal kerja berhasil diperbarui!');
        setEditFormData(null);
        setIsEditModalOpen(false);
      } catch (err) {
        console.error(err);
        alert.error((err as Error).message || 'Terjadi kesalahan.');
      }
    });
  };

  //handle delete
  const handleDelete = async (id: string) => {
    alert.confirm('Yakin ingin menghapus jam kerja ini?', async () => {
      const res = await deleteWorkScheduleDay(id, workScheduleId);
      if (res.success) {
        alert.success('Jam kerja berhasil dihapus!');
      } else {
        alert.error(res.message || 'Terjadi kesalahan saat menghapus.');
      }
    });
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="mb-4 flex items-center justify-between">
        {workSchedule && (
          <h2 className="text-lg font-semibold text-gray-900">Jadwal: {workSchedule.name}</h2>
        )}
        <div className="flex gap-2">
          <Button variant="outline-general" onClick={() => router.back()}>
            ← Kembali
          </Button>
          {!isEmpty && (
            <Button onClick={() => setIsAddModalOpen(true)} variant="black">
              <Plus size={16} className="mr-2" /> Tambah
            </Button>
          )}
        </div>
      </div>

      {/* Content */}
      {isEmpty ? (
        <div className="flex flex-col items-center justify-center rounded-md border border-dashed border-gray-300 p-6">
          <Clock size={32} className="mb-2 text-gray-400" />
          <p className="text-muted-foreground">Belum ada jam kerja</p>
          <Button className="mt-3" onClick={() => setIsAddModalOpen(true)} variant="black">
            <Plus size={16} className="mr-2" /> Tambah Jam
          </Button>
        </div>
      ) : (
        workScheduleDay.map((day) => (
          <Card key={day.id} className="relative rounded-md border border-gray-200 p-4 shadow-sm">
            {/* Tombol Edit */}
            <div className="absolute top-4 right-4 flex gap-2">
              <Button
                size="small"
                variant="ghost"
                onClick={() => {
                  setEditFormData({
                    ...day,
                    max_late_minutes: Number(day.max_late_minutes),
                    extend_minutes: Number(day.extend_minutes),
                    late_deduction_percent: Number(day.late_deduction_percent),
                    absence_deduction_percent: Number(day.absence_deduction_percent),
                    early_leave_deduction_percent: Number(day.early_leave_deduction_percent),
                  });
                  setIsEditModalOpen(true);
                }}
              >
                <Pencil size={14} />
              </Button>
              <Button size="small" variant="ghost" onClick={() => handleDelete(day.id)}>
                <Trash size={14} />
              </Button>
            </div>

            {/* Detail jadwal kerja */}
            <div className="flex items-start gap-3">
              <Clock size={24} className="mt-1 text-gray-500" />
              <div className="space-y-1">
                <p className="font-medium">
                  {day.weekday}: {formatToTimeString(day.start_time)} -{' '}
                  {formatToTimeString(day.end_time)}
                </p>
                <p className="text-muted-foreground text-sm">
                  Max Late: {day.max_late_minutes} menit
                </p>
                <p className="text-muted-foreground text-sm">Extend: {day.extend_minutes} menit</p>
                <p className="text-muted-foreground text-sm">
                  Deduksi Telat: {day.late_deduction_percent}% | Absen:{' '}
                  {day.absence_deduction_percent}% | Pulang Cepat:{' '}
                  {day.early_leave_deduction_percent}%
                </p>
              </div>
            </div>
          </Card>
        ))
      )}

      {/* Modal Tambah */}
      <ModalForm
        open={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={handleAddSubmit}
        title="Tambah Jam Kerja"
      >
        <AddWorkScheduleDayForm
          workScheduleId={workScheduleId}
          onChange={(data) =>
            setAddFormData((prev) => (JSON.stringify(prev) !== JSON.stringify(data) ? data : prev))
          }
          formData={addFormData || undefined}
        />
      </ModalForm>

      {/* Modal Edit */}
      <ModalForm
        open={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSubmit={handleEditSubmit}
        title="Edit Jadwal Kerja"
      >
        {editFormData && (
          <EditWorkScheduleDayForm
            workScheduleId={workScheduleId}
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
