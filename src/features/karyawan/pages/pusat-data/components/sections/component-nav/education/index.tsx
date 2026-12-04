'use client';

import React, { useState } from 'react';
import {
  useGetAllEducation,
  createEducation,
  editEducation,
  deleteEducation,
} from '@/api/employee';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAlert } from '@/components/providers/alert-dialog-global';
import { Pencil, Trash } from 'lucide-react';
import ModalForm from '@/components/ui/modal-form';
import { ICreateEducation, IUpdateEducation, levelLabel } from '@/types/employee';
import AddEducationForm from '../../forms/education/AddEducationForm';
import EditEducationForm from '../../forms/education/EditEducationForm';
import { usePermission } from '@/auth/permission/use-permission';

interface Props {
  userId: string;
}

export default function EducationPanel({ userId }: Props) {
  const alert = useAlert();
  const { education, educationLoading } = useGetAllEducation(userId);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const [addFormData, setAddFormData] = useState<ICreateEducation | null>(null);
  const [editFormData, setEditFormData] = useState<IUpdateEducation | null>(null);
  const [initialEditData, setInitialEditData] = useState<IUpdateEducation | null>(null);

  const { canCreate, canEdit, canDelete } = usePermission();

  const getChangedFields = <T extends Record<string, any>>(next: T, prev: T): Partial<T> => {
    const changed: Partial<T> = {};
    for (const key in next) {
      if (next[key] !== prev[key]) {
        changed[key] = next[key];
      }
    }
    return changed;
  };

  // ---------- ADD ----------
  const handleAddSubmit = async () => {
    if (!addFormData?.level || !addFormData?.institution || !addFormData?.major) {
      return alert.error('Level, institusi, dan jurusan wajib diisi!');
    }

    alert.confirm('Yakin ingin menambahkan pendidikan ini?', async () => {
      try {
        const payload: ICreateEducation = {
          ...addFormData,
          user_id: userId,
        };

        const res = await createEducation(payload);
        if (!res) throw new Error('Gagal menambahkan pendidikan');

        alert.success('Pendidikan berhasil ditambahkan!');
        setAddFormData(null);
        setIsAddModalOpen(false);
      } catch (err) {
        alert.error((err as Error).message || 'Terjadi kesalahan.');
      }
    });
  };

  // ---------- EDIT ----------
  const handleEditSubmit = async () => {
    if (!editFormData || !initialEditData) return;

    alert.confirm('Yakin ingin menyimpan perubahan pendidikan ini?', async () => {
      try {
        const changedOnly = getChangedFields(editFormData, initialEditData);

        if (Object.keys(changedOnly).length === 0) {
          alert.info('Tidak ada perubahan data.');
          return;
        }

        const payload: Partial<IUpdateEducation> = {
          ...(changedOnly.level !== undefined && { level: changedOnly.level }),
          ...(changedOnly.institution && { institution: changedOnly.institution }),
          ...(changedOnly.location !== undefined && {
            location: changedOnly.location,
          }),
          ...(changedOnly.major !== undefined && { major: changedOnly.major }),
          ...(changedOnly.title !== undefined && { title: changedOnly.title }),
          ...(changedOnly.entry_year && {
            entry_year: changedOnly.entry_year,
          }),
          ...(changedOnly.graduation_year !== undefined && {
            graduation_year: changedOnly.graduation_year,
          }),
          ...(changedOnly.gpa !== undefined && { gpa: changedOnly.gpa }),
        };

        const res = await editEducation(editFormData.id!, payload, userId);
        if (!res) throw new Error('Gagal mengedit pendidikan');

        alert.success('Pendidikan berhasil diperbarui!');
        setEditFormData(null);
        setInitialEditData(null);
        setIsEditModalOpen(false);
      } catch (err) {
        alert.error((err as Error).message || 'Terjadi kesalahan.');
      }
    });
  };
  // ---------- DELETE ----------
  const handleDelete = async (id: string, institution: string) => {
    alert.confirm(`Yakin ingin menghapus pendidikan "${institution}"?`, async () => {
      const res = await deleteEducation(id);
      if (res?.success) alert.success('Pendidikan berhasil dihapus!');
      else alert.error(res?.message || 'Gagal menghapus pendidikan');
    });
  };

  if (educationLoading) return <Skeleton className="h-24 w-full" />;

  return (
    <div className="m-4 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Riwayat Pendidikan</h2>
        {canCreate('PUSAT_DATA') && (
          <Button onClick={() => setIsAddModalOpen(true)}>+ Tambah Pendidikan</Button>
        )}
      </div>

      {!education?.length ? (
        <p className="text-muted-foreground text-sm">Belum ada riwayat pendidikan.</p>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {education.map((edu) => (
            <Card key={edu.id} className="flex h-full flex-col gap-4 p-4">
              {/* INFO */}
              <div className="space-y-2">
                {/* Institution */}
                <h3 className="text-sm font-semibold">{edu.institution || '-'}</h3>

                {/* Level · Major · Title */}
                <p className="text-muted-foreground text-sm">
                  {levelLabel[edu.level] ?? edu.level}
                  {edu.major && ` · ${edu.major}`}
                  {edu.title && ` (${edu.title})`}
                </p>

                {/* Location */}
                {edu.location && <p className="text-xs text-gray-700">{edu.location}</p>}

                {/* Year + GPA */}
                <p className="text-xs text-gray-700">
                  {formatTanggal(edu.entry_year)} – {formatTanggal(edu.graduation_year)}
                  {edu.gpa && ` · IPK ${edu.gpa}`}
                </p>
              </div>

              {/* ACTION */}
              <div className="mt-auto flex justify-end gap-2 pt-2">
                {canEdit('PUSAT_DATA') && (
                  <Button
                    size="small"
                    className="bg-black"
                    onClick={() => {
                      const data: IUpdateEducation = {
                        id: edu.id,
                        level: edu.level,
                        institution: edu.institution,
                        location: edu.location,
                        major: edu.major,
                        title: edu.title,
                        entry_year: edu.entry_year,
                        graduation_year: edu.graduation_year,
                        gpa: edu.gpa,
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
                    onClick={() => handleDelete(edu.id, edu.institution)}
                  >
                    <Trash size={14} />
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* ADD */}
      <ModalForm
        open={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={handleAddSubmit}
        title="Tambah Pendidikan"
      >
        <AddEducationForm
          onChange={(data) =>
            setAddFormData((prev) => (JSON.stringify(prev) !== JSON.stringify(data) ? data : prev))
          }
          userId={userId}
          formData={addFormData || undefined}
        />
      </ModalForm>

      {/* EDIT */}
      <ModalForm
        open={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSubmit={handleEditSubmit}
        title="Edit Pendidikan"
      >
        {editFormData && (
          <EditEducationForm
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

function formatTanggal(date?: string | null) {
  if (!date) return '-';
  return new Date(date).toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}
