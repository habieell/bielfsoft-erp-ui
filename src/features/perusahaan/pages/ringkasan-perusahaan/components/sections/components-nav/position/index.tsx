'use client';

import React, { useState } from 'react';
import { useGetAllPosition, createPosition, editPosition, deletePosition } from '@/api/company';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Pencil, Plus, Eye, Trash2 } from 'lucide-react';
import ModalForm from '@/components/ui/modal-form';
import { CreatePositionForm, EditPositionForm } from '@/types/company';
import { useAlert } from '@/components/providers/alert-dialog-global';
import AddPosition from '../../form/position/AddPositionForm';
import EditPosition from '../../form/position/EditPositionForm';
import { paths } from '@/routes/paths';
import Link from 'next/link';
import { encodeId } from '@/utils/encode';
import { usePermission } from '@/auth/permission/use-permission';

interface Props {
  departmentId: string;
}

export default function PositionPanel({ departmentId }: Props) {
  const alert = useAlert();
  const { canCreate, canEdit, canDelete } = usePermission();
  const { position: positions, positionLoading } = useGetAllPosition(departmentId);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [addFormData, setAddFormData] = useState<CreatePositionForm | null>(null);
  const [editFormData, setEditFormData] = useState<EditPositionForm | null>(null);

  const handleAddSubmit = async () => {
    if (!addFormData?.name || !addFormData?.position_level_id) {
      return alert.error('Nama dan level posisi wajib diisi!');
    }

    alert.confirm('Yakin ingin menambahkan posisi ini?', async () => {
      try {
        const payload: CreatePositionForm = { ...addFormData, department_id: departmentId };
        const res = await createPosition(payload);
        if (!res) throw new Error('Gagal menambahkan posisi');
        alert.success('Posisi berhasil ditambahkan!');
        setAddFormData(null);
        setIsAddModalOpen(false);
      } catch (err) {
        console.error(err);
        alert.error((err as Error).message || 'Terjadi kesalahan. Coba lagi.');
      }
    });
  };

  const handleEditSubmit = async () => {
    alert.confirm('Yakin ingin menyimpan perubahan posisi ini?', async () => {
      try {
        const payload: Partial<EditPositionForm> = {
          ...(editFormData?.name !== undefined ? { name: editFormData.name } : {}),
          ...(editFormData?.description !== undefined
            ? { description: editFormData.description }
            : {}),
          ...(editFormData?.position_level_id !== undefined
            ? { position_level_id: editFormData.position_level_id }
            : {}),
        };

        const res = await editPosition(editFormData!.id!, payload, departmentId);
        if (!res || res.success === false) {
          alert.error(res?.message || 'Gagal mengedit posisi.');
          return;
        }
        alert.success('Posisi berhasil diperbarui!');
        setEditFormData(null);
        setIsEditModalOpen(false);
      } catch (err) {
        console.error(err);
        alert.error((err as Error).message || 'Terjadi kesalahan. Coba lagi.');
      }
    });
  };

  const handleDelete = async (id: string, name: string) => {
    alert.confirm(`Yakin ingin menghapus "${name}"?`, async () => {
      const res = await deletePosition(id);
      if (res.success) {
        alert.success('posisi berhasil dihapus!');
      } else {
        alert.error(res.message || 'Terjadi kesalahan saat menghapus.');
      }
    });
  };

  if (positionLoading) return <Skeleton className="h-24 w-full" />;

  const isEmpty = !positions || positions.length === 0;

  return (
    <div className="relative space-y-4 p-2">
      {/* Tombol Tambah selalu di pojok kanan atas */}
      <div className="mb-2 flex items-center justify-end">
        {canCreate('POSITION') && (
          <Button onClick={() => setIsAddModalOpen(true)} size="small" variant="black">
            <Plus size={14} />
            Tambah Posisi
          </Button>
        )}
      </div>

      {isEmpty ? (
        <div className="flex flex-col items-center justify-center rounded-md border border-dashed border-gray-300 p-6">
          <p className="text-muted-foreground">Belum ada posisi</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {positions.map((pos) => (
            <Card
              key={pos.id}
              className="relative flex flex-col justify-between rounded-md border border-gray-200 p-4 shadow-sm hover:shadow-md"
            >
              {/* Header: Nama dan tombol edit */}
              <div className="mb-3 flex items-start justify-between">
                <div>
                  <p className="text-base font-medium">{pos.name}</p>
                  <p className="text-muted-foreground text-sm">
                    Level: {pos?.position_level.name ?? '-'}
                  </p>
                </div>
                {canEdit('POSITION') && (
                  <Button
                    size="small"
                    variant="ghost"
                    className="h-8 w-8"
                    onClick={() => {
                      if (!pos.id) return alert.error('Posisi ID tidak ditemukan!');
                      setEditFormData({
                        id: pos.id,
                        name: pos.name,
                        description: pos.description ?? null,
                        department_id: departmentId,
                        position_level_id: pos.position_level?.id ?? '',
                      });
                      setIsEditModalOpen(true);
                    }}
                  >
                    <Pencil size={14} />
                  </Button>
                )}
              </div>

              {/* Deskripsi */}
              <p className="text-muted-foreground mb-4 line-clamp-2 text-sm">
                {pos.description ?? '-'}
              </p>

              {/* Tombol lihat jobdesk */}
              <div className="mt-auto flex justify-end gap-2">
                <Button size="small" variant="outline-black" asChild>
                  <Link
                    href={`${paths.perusahaan.position}/${encodeId(pos.id)}`}
                    prefetch={false}
                    className="flex items-center gap-2"
                  >
                    <Eye className="h-4 w-4" />
                    <span>Lihat Jobdesk</span>
                  </Link>
                </Button>
                {canDelete('POSITION') && (
                  <Button
                    size="small"
                    variant="destructive"
                    onClick={() => handleDelete(pos.id, pos.name)}
                  >
                    <Trash2 className="h-4 w-4" />
                    Hapus
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Modal Tambah */}
      <ModalForm
        open={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={handleAddSubmit}
        title="Tambah Posisi"
      >
        <AddPosition
          departmentId={departmentId}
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
        title="Edit Posisi"
      >
        {editFormData && (
          <EditPosition
            departmentId={departmentId}
            formData={editFormData}
            onChange={(data) =>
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
