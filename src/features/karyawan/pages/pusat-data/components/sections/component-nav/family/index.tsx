'use client';

import React, { useState } from 'react';
import { useGetAllFamily, createFamily, editFamily, deleteFamily } from '@/api/employee';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAlert } from '@/components/providers/alert-dialog-global';
import { Pencil, Trash, UserPlus } from 'lucide-react';
import ModalForm from '@/components/ui/modal-form';
import { ICreateFamily, IUpdateFamily } from '@/types/employee';
import AddFamilyForm from '../../forms/family/AddFamilyForm';
import EditFamilyForm from '../../forms/family/EditFamilyForm';
import { usePermission } from '@/auth/permission/use-permission';

interface Props {
  userId: string;
}

export default function FamilyPanel({ userId }: Props) {
  const alert = useAlert();
  const { family, familyLoading } = useGetAllFamily(userId);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const [addFormData, setAddFormData] = useState<ICreateFamily | null>(null);
  const [editFormData, setEditFormData] = useState<IUpdateFamily | null>(null);

  const [initialEditData, setInitialEditData] = useState<IUpdateFamily | null>(null);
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

  // ---------- HANDLE ADD ----------
  const handleAddSubmit = async () => {
    if (!addFormData?.relation || !addFormData.name) {
      return alert.error('Hubungan keluarga dan nama wajib diisi!');
    }

    alert.confirm('Yakin ingin menambahkan anggota keluarga ini?', async () => {
      try {
        const payload: ICreateFamily = {
          ...addFormData,
          user_id: userId,
        };
        const res = await createFamily(payload);
        if (!res) throw new Error('Gagal menambahkan anggota keluarga');

        alert.success('Anggota keluarga berhasil ditambahkan!');
        setAddFormData(null);
        setIsAddModalOpen(false);
      } catch (err) {
        console.error(err);
        alert.error((err as Error).message || 'Terjadi kesalahan. Coba lagi.');
      }
    });
  };

  // ---------- HANDLE EDIT ----------
  const handleEditSubmit = async () => {
    if (!editFormData || !initialEditData) return;

    alert.confirm('Yakin ingin menyimpan perubahan anggota keluarga ini?', async () => {
      try {
        const changedOnly = getChangedFields(editFormData, initialEditData);

        const payload: IUpdateFamily = {
          ...(changedOnly.gender !== undefined && {
            gender: changedOnly.gender,
          }),
          ...(changedOnly.relation && { relation: changedOnly.relation }),
          ...(changedOnly.name && { name: changedOnly.name }),
          ...(changedOnly.marital_date && { marital_date: changedOnly.marital_date }),
          ...(changedOnly.birth_date !== undefined && {
            birth_date: changedOnly.birth_date,
          }),
          ...(changedOnly.phone !== undefined && { phone: changedOnly.phone }),
          ...(changedOnly.last_education_level && {
            last_education_level: changedOnly.last_education_level,
          }),
          ...(changedOnly.last_education_major && {
            last_education_major: changedOnly.last_education_major,
          }),
          ...(changedOnly.occupation && { occupation: changedOnly.occupation }),
          ...(changedOnly.position !== undefined && {
            position: changedOnly.position,
          }),
          ...(changedOnly.is_dependent !== undefined && {
            is_dependent: changedOnly.is_dependent,
          }),
        };

        if (Object.keys(payload).length === 1 && payload.gender === null) {
          alert.info('Tidak ada perubahan data.');
          return;
        }

        const res = await editFamily(editFormData.id!, payload, userId);
        if (!res) throw new Error('Gagal mengedit anggota keluarga');

        alert.success('Anggota keluarga berhasil diperbarui!');
        setEditFormData(null);
        setInitialEditData(null);
        setIsEditModalOpen(false);
      } catch (err) {
        alert.error((err as Error).message || 'Terjadi kesalahan. Coba lagi.');
      }
    });
  };

  // ---------- HANDLE DELETE ----------
  const handleDelete = async (id: string, name: string) => {
    alert.confirm(`Yakin ingin menghapus "${name}"?`, async () => {
      const res = await deleteFamily(id);
      if (res.success) {
        alert.success('Anggota keluarga berhasil dihapus!');
      } else {
        alert.error(res.message || 'Terjadi kesalahan saat menghapus.');
      }
    });
  };

  if (familyLoading) return <Skeleton className="h-24 w-full" />;

  return (
    <div className="m-4 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Keluarga</h2>
        {canCreate('PUSAT_DATA') && (
          <Button onClick={() => setIsAddModalOpen(true)}>
            <UserPlus size={14} />
            Keluarga
          </Button>
        )}
      </div>

      {!family || family.length === 0 ? (
        <p className="text-muted-foreground text-sm">Belum ada data keluarga.</p>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {family.map((f) => (
            <Card key={f.id} className="flex h-full flex-col gap-4 p-4">
              {/* INFO */}
              <div className="space-y-3">
                {/* Header */}
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold">{f.name || '-'}</h3>

                  <span className="rounded-md bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700">
                    {f.relation || '-'}
                  </span>

                  {f.is_dependent && (
                    <span className="rounded-md bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">
                      Tanggungan
                    </span>
                  )}
                </div>

                {/* Detail */}
                <div className="text-muted-foreground grid grid-cols-1 gap-x-6 gap-y-2 text-sm md:grid-cols-2">
                  <div>
                    <span className="block text-xs text-gray-500">Tanggal Lahir</span>
                    <span>
                      {f.birth_date ? new Date(f.birth_date).toLocaleDateString('id-ID') : '-'}
                    </span>
                  </div>

                  {f.relation === 'SPOUSE' && (
                    <div>
                      <span className="block text-xs text-gray-500">Tanggal Menikah</span>
                      <span>
                        {f.marital_date
                          ? new Date(f.marital_date).toLocaleDateString('id-ID')
                          : '-'}
                      </span>
                    </div>
                  )}

                  <div>
                    <span className="block text-xs text-gray-500">Jenis Kelamin</span>
                    <span>
                      {f.gender === 'M' ? 'Laki-laki' : f.gender === 'F' ? 'Perempuan' : '-'}
                    </span>
                  </div>

                  <div>
                    <span className="block text-xs text-gray-500">Kontak</span>
                    <span>{f.phone || '-'}</span>
                  </div>

                  <div>
                    <span className="block text-xs text-gray-500">Pendidikan Terakhir</span>
                    <span>{f.last_education_level || '-'}</span>
                  </div>

                  <div>
                    <span className="block text-xs text-gray-500">Jurusan Pendidikan</span>
                    <span>{f.last_education_major || '-'}</span>
                  </div>

                  <div>
                    <span className="block text-xs text-gray-500">Pekerjaan</span>
                    <span>{f.occupation || '-'}</span>
                  </div>

                  <div>
                    <span className="block text-xs text-gray-500">Posisi</span>
                    <span>{f.position || '-'}</span>
                  </div>
                </div>
              </div>

              {/* ACTION — selalu di bawah */}
              <div className="mt-auto flex justify-end gap-2 pt-2">
                {canEdit('PUSAT_DATA') && (
                  <Button
                    className="bg-black"
                    size="small"
                    onClick={() => {
                      const data: IUpdateFamily = {
                        id: f.id,
                        relation: f.relation,
                        name: f.name,
                        birth_date: f.birth_date,
                        gender: f.gender,
                        phone: f.phone,
                        last_education_level: f.last_education_level,
                        last_education_major: f.last_education_major,
                        occupation: f.occupation,
                        position: f.position,
                        is_dependent: f.is_dependent,
                      };

                      setEditFormData(data);
                      setInitialEditData(data);
                      setIsEditModalOpen(true);
                    }}
                  >
                    <Pencil size={14} />
                  </Button>
                )}
                {canDelete('PUSAT_DATA') && (
                  <Button
                    size="small"
                    className="bg-danger"
                    onClick={() => handleDelete(f.id, f.name)}
                  >
                    <Trash size={14} />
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
        title="Tambah Anggota Keluarga"
      >
        <AddFamilyForm
          onChange={(data) =>
            setAddFormData((prev) => (JSON.stringify(prev) !== JSON.stringify(data) ? data : prev))
          }
          userId={userId}
          formData={addFormData || undefined}
        />
      </ModalForm>

      {/* Modal Edit */}
      <ModalForm
        open={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSubmit={handleEditSubmit}
        title="Edit Anggota Keluarga"
      >
        {editFormData && (
          <EditFamilyForm
            userId={userId}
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
