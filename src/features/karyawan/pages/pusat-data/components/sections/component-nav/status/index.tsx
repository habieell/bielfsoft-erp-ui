'use client';

import React, { useState } from 'react';
import { useGetOneStatus, createStatus, editStatus, deleteStatus } from '@/api/employee';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAlert } from '@/components/providers/alert-dialog-global';
import { Pencil, Trash, Plus, Notebook } from 'lucide-react';
import ModalForm from '@/components/ui/modal-form';
import { ICreateStatus, IUpdateStatus } from '@/types/employee';
import AddStatusForm from '../../forms/status/AddStatusForm';
import EditStatusForm from '../../forms/status/EditStatusForm';
import { usePermission } from '@/auth/permission/use-permission';

interface Props {
  userId: string;
}

export default function StatusPanel({ userId }: Props) {
  const alert = useAlert();
  const { status, statusLoading } = useGetOneStatus(userId);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const [addFormData, setAddFormData] = useState<ICreateStatus | null>(null);
  const [editFormData, setEditFormData] = useState<IUpdateStatus | null>(null);

  const [initialEditData, setInitialEditData] = useState<IUpdateStatus | null>(null);

  const { canCreate, canEdit, canDelete } = usePermission();

  const getChangedFields = <T extends Record<string, any>>(next: T, prev: T) => {
    const changed: Partial<T> = {};
    for (const key in next) {
      if (next[key] !== prev[key]) {
        changed[key] = next[key];
      }
    }
    return changed;
  };

  const handleAddSubmit = async () => {
    if (!addFormData?.marital_status) {
      return alert.error('Status perkawinan ');
    }

    alert.confirm('Yakin ingin menambahkan status ini?', async () => {
      try {
        const payload: ICreateStatus = {
          ...addFormData,
          user_id: userId,
        };

        const res = await createStatus(payload);
        if (!res) throw new Error('Gagal menambahkan status');

        alert.success('Status berhasil ditambahkan!');
        setAddFormData(null);
        setIsAddModalOpen(false);
      } catch (err) {
        console.error(err);
        alert.error((err as Error).message || 'Terjadi kesalahan. Coba lagi.');
      }
    });
  };

  const handleEditSubmit = async () => {
    if (!editFormData || !initialEditData) return;

    alert.confirm('Yakin ingin menyimpan perubahan status pernikahan ini?', async () => {
      try {
        const changedOnly = getChangedFields(editFormData, initialEditData);

        const payload: IUpdateStatus = {
          ...(changedOnly.marital_status !== undefined && {
            marital_status: changedOnly.marital_status,
          }),
          ...(changedOnly.tax_status && {
            tax_status: changedOnly.tax_status,
          }),
        };

        if (Object.keys(payload).length === 0) {
          alert.info('Tidak ada perubahan data status.');
          return;
        }

        const res = await editStatus(editFormData.id!, payload, userId);
        if (!res) throw new Error('Gagal memperbarui status pernikahan');

        alert.success('Status pernikahan berhasil diperbarui!');
        setEditFormData(null);
        setInitialEditData(null);
        setIsEditModalOpen(false);
      } catch (err) {
        alert.error((err as Error).message || 'Terjadi kesalahan. Coba lagi.');
      }
    });
  };

  const handleDelete = async (id: string) => {
    alert.confirm('Yakin ingin menghapus status ini?', async () => {
      const res = await deleteStatus(id);
      if (res.success) {
        alert.success('Status berhasil dihapus!');
      } else {
        alert.error(res.message || 'Terjadi kesalahan saat menghapus.');
      }
    });
  };

  const TAX_STATUS_LABEL: Record<string, string> = {
    'TK/0': 'Tidak Kawin, 0 Tanggungan',
    'TK/1': 'Tidak Kawin, 1 Tanggungan',
    'TK/2': 'Tidak Kawin, 2 Tanggungan',
    'TK/3': 'Tidak Kawin, 3 Tanggungan',
    'K/0': 'Kawin, 0 Tanggungan',
    'K/1': 'Kawin, 1 Tanggungan',
    'K/2': 'Kawin, 2 Tanggungan',
    'K/3': 'Kawin, 3 Tanggungan',
  };

  if (statusLoading) return <Skeleton className="h-24 w-full" />;
  const isEmpty = !status || Object.keys(status).length === 0;
  return (
    <div className="space-y-4">
      {isEmpty ? (
        <div className="flex flex-col items-center justify-center rounded-md border border-dashed border-gray-300 p-6">
          <Notebook size={32} className="mb-2 text-gray-600" />
          <p className="text-muted-foreground">Belum ada Status Pernikahan</p>
          {canCreate('PUSAT_DATA') && (
            <Button className="mt-3" onClick={() => setIsAddModalOpen(true)} variant="outline">
              <Plus size={16} className="mr-2" /> Tambah Status
            </Button>
          )}
        </div>
      ) : (
        <Card className="rounded-md border border-gray-200 p-4 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            {/* Kiri: Title */}
            <div className="flex items-center gap-2">
              <Notebook size={24} className="text-gray-600" />
              <span className="text-lg font-semibold">
                Status Pernikahan : {status.marital_status.replace('_', ' ')}
              </span>
            </div>

            {/* Kanan: Actions */}
            <div className="flex items-center gap-2">
              {canEdit('PUSAT_DATA') && (
                <Button
                  size="small"
                  className="bg-black"
                  onClick={() => {
                    const initial: IUpdateStatus = {
                      id: status.id,
                      marital_status: status.marital_status,
                      tax_status: status.tax_status,
                    };

                    setInitialEditData(initial);
                    setEditFormData(initial);
                    setIsEditModalOpen(true);
                  }}
                >
                  <Pencil size={14} />
                </Button>
              )}
              {canDelete('PUSAT_DATA') && (
                <Button size="small" variant="destructive" onClick={() => handleDelete(status.id)}>
                  <Trash size={14} />
                </Button>
              )}
            </div>
          </div>

          {/* Detail Pajak */}
          <div className="grid grid-cols-1 gap-1 text-sm text-gray-700">
            {status.tax_status && (
              <p className="text-muted-foreground text-sm">
                Pajak: {status.tax_status} – {TAX_STATUS_LABEL[status.tax_status]}
              </p>
            )}
          </div>
        </Card>
      )}

      {/* Modal Tambah */}
      <ModalForm
        open={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={handleAddSubmit}
        title="Tambah Status"
      >
        <AddStatusForm
          userId={userId}
          onChange={(data) => setAddFormData(data)}
          formData={addFormData || undefined}
        />
      </ModalForm>

      <ModalForm
        open={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSubmit={handleEditSubmit}
        title="Edit Status"
      >
        {editFormData && (
          <EditStatusForm
            onChange={(data) =>
              setEditFormData((prev) =>
                JSON.stringify(prev) !== JSON.stringify(data) ? data : prev
              )
            }
            formData={editFormData}
            userId={userId}
          />
        )}
      </ModalForm>
    </div>
  );
}
