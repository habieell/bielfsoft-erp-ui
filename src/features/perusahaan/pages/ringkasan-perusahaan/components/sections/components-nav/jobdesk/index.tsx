'use client';

import React, { useState } from 'react';
import { useGetAllJobdesk, createJobdesk, editJobdesk, deleteJobdesk } from '@/api/company';
import { IJobdesk, CreateJobdeskForm, EditJobdesk } from '@/types/company';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import ModalForm from '@/components/ui/modal-form';
import AddJobdeskForm from '../../form/jobdesk/AddJobdeskForm';
import EditJobdeskForm from '../../form/jobdesk/EditJobdeskFrom';
import { useAlert } from '@/components/providers/alert-dialog-global';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import { usePermission } from '@/auth/permission/use-permission';

interface Props {
  positionId: string;
}

export default function JobdeskPanel({ positionId }: Props) {
  const alert = useAlert();
  const { canCreate, canEdit, canDelete } = usePermission();
  // Modal states
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  // Form states
  const [addFormData, setAddFormData] = useState<CreateJobdeskForm | null>(null);
  const [editFormData, setEditFormData] = useState<EditJobdesk | null>(null);

  // Fetch data jobdesk
  const { jobdesk, jobdeskLoading, jobdeskError } = useGetAllJobdesk(positionId) as {
    jobdesk: IJobdesk[] | null;
    jobdeskLoading: boolean;
    jobdeskError: boolean;
  };

  // Tambah Jobdesk
  const handleAddSubmit = async () => {
    if (!addFormData?.task) return alert.error('Task wajib diisi!');

    alert.confirm('Yakin ingin menambahkan jobdesk ini?', async () => {
      try {
        const payload: CreateJobdeskForm = { ...addFormData, position_id: positionId };
        const res = await createJobdesk(payload);

        if (!res || res.success === false)
          throw new Error(res?.message || 'Gagal menambahkan jobdesk.');

        alert.success('Jobdesk berhasil ditambahkan!');
        setAddFormData(null);
        setIsAddModalOpen(false);
      } catch (err) {
        console.error(err);
        alert.error((err as Error).message || 'Terjadi kesalahan. Coba lagi.');
      }
    });
  };

  // Edit Jobdesk
  const handleEditSubmit = async () => {
    if (!editFormData?.task) return alert.error('Data jobdesk tidak lengkap!');

    alert.confirm('Yakin ingin menyimpan perubahan jobdesk ini?', async () => {
      try {
        const payload: Partial<EditJobdesk> = { task: editFormData.task };
        const res = await editJobdesk(editFormData.id!, payload, positionId);

        if (!res || res.success === false)
          throw new Error(res?.message || 'Gagal mengedit jobdesk.');

        alert.success('Jobdesk berhasil diperbarui!');
        setEditFormData(null);
        setIsEditModalOpen(false);
      } catch (err) {
        console.error(err);
        alert.error((err as Error).message || 'Terjadi kesalahan. Coba lagi.');
      }
    });
  };

  // Delete Jobdesk
  const handleDelete = async (id: string, name: string) => {
    alert.confirm(`Yakin ingin menghapus "${name}"?`, async () => {
      const res = await deleteJobdesk(id);
      if (res.success) {
        alert.success('posisi berhasil dihapus!');
      } else {
        alert.error(res.message || 'Terjadi kesalahan saat menghapus.');
      }
    });
  };

  // State Loading
  if (jobdeskLoading) {
    return (
      <div className="space-y-2">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    );
  }

  // State Error
  if (jobdeskError) {
    return <p className="text-sm text-red-500">Gagal memuat data jobdesk.</p>;
  }

  const isEmpty = !jobdesk || jobdesk.length === 0;

  return (
    <div className="relative space-y-4 p-2">
      {/* Tombol Tambah */}
      <div className="mb-2 flex items-center justify-end">
        {canCreate('JOBDESK') && (
          <Button onClick={() => setIsAddModalOpen(true)} size="small" variant="black">
            <Plus size={14} className="mr-1" />
            Tambah Jobdesk
          </Button>
        )}
      </div>

      {/* Table Jobdesk */}
      <div className="overflow-hidden rounded-md border border-gray-200">
        <Table>
          <TableHeader>
            <TableRow className="bg-gray-100">
              <TableHead className="w-[60px] text-center">No</TableHead>
              <TableHead>Deskripsi Tugas</TableHead>
              <TableHead className="w-[80px] text-center">Aksi</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {isEmpty ? (
              <TableRow>
                <TableCell colSpan={3} className="py-4 text-center text-gray-500">
                  Belum ada jobdesk.
                </TableCell>
              </TableRow>
            ) : (
              jobdesk.map((jd, i) => (
                <TableRow key={jd.id}>
                  <TableCell className="text-center">{i + 1}</TableCell>
                  <TableCell>{jd.task}</TableCell>
                  <TableCell className="text-center">
                    {canEdit('JOBDESK') && (
                      <Button
                        size="small"
                        variant="ghost"
                        className="h-8 w-8"
                        onClick={() => {
                          setEditFormData({
                            id: jd.id,
                            task: jd.task,
                            position_id: positionId,
                          });
                          setIsEditModalOpen(true);
                        }}
                      >
                        <Pencil size={14} />
                      </Button>
                    )}
                    {canDelete('POSITION') && (
                      <Button
                        size="small"
                        variant="ghost"
                        onClick={() => handleDelete(jd.id, jd.task)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Modal Tambah */}
      <ModalForm
        open={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={handleAddSubmit}
        title="Tambah Jobdesk"
      >
        <AddJobdeskForm
          positionId={positionId}
          formData={addFormData ?? undefined}
          onChange={(data) =>
            setAddFormData((prev) => (JSON.stringify(prev) !== JSON.stringify(data) ? data : prev))
          }
        />
      </ModalForm>

      {/* Modal Edit */}
      <ModalForm
        open={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSubmit={handleEditSubmit}
        title="Edit Jobdesk"
      >
        {editFormData && (
          <EditJobdeskForm
            positionId={positionId}
            formData={editFormData}
            onChange={(data: EditJobdesk) =>
              setEditFormData((prev) =>
                JSON.stringify(prev) !== JSON.stringify(data) ? data : prev
              )
            }
          />
        )}
      </ModalForm>
    </div>
  );
}
