'use client';

import React, { useState } from 'react';
import {
  createDepartment,
  useGetAllDepartments,
  editDepartment,
  deleteDepartment,
} from '@/api/company';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAlert } from '@/components/providers/alert-dialog-global';
import { Pencil, Trash, Eye, User, User2, User2Icon } from 'lucide-react';
import ModalForm from '@/components/ui/modal-form';
import { encodeId } from '@/utils/encode';
import Link from 'next/link';
import { paths } from '@/routes/paths';
import { CreateDepartmentForm, EditDepartmentForm } from '@/types/company';
import AddDepartmentForm from '../../form/department/AddDepartmentForm';
import EditDepartment from '../../form/department/EditDepartementForm';
import { usePermission } from '@/auth/permission/use-permission';

interface Props {
  officeId: string;
}

export default function DepartmentPanel({ officeId }: Props) {
  const { departments, departmentLoading, totalDepartment } = useGetAllDepartments(officeId);
  const alert = useAlert();
  const { canCreate, canDelete, canEdit } = usePermission();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const [addFormData, setAddFormData] = useState<CreateDepartmentForm | null>(null);
  const [editFormData, setEditFormData] = useState<EditDepartmentForm | null>(null);

  const [initialData, setInitialData] = useState<EditDepartmentForm | null>(null);

  const getChangedFields = <T extends Record<string, any>>(newData: T, oldData: T) => {
    const changed: Partial<T> = {};
    for (const key in newData) {
      if (newData[key] !== oldData[key]) {
        changed[key] = newData[key];
      }
    }
    return changed;
  };

  const cleanPayload = (obj: Record<string, any>) =>
    Object.fromEntries(Object.entries(obj).filter(([_, v]) => v !== '' && v !== undefined));

  const handleAddSubmit = async () => {
    if (!addFormData?.name) {
      return alert.error('Nama department wajib diisi!');
    }

    alert.confirm('Yakin ingin menambahkan Department ini?', async () => {
      try {
        const payload: CreateDepartmentForm = {
          name: addFormData.name,
          office_id: officeId,
          supervisor_id: addFormData.supervisor_id,
          manager_id: addFormData.manager_id,
          director_id: addFormData.director_id,
        };
        const res = await createDepartment(payload);
        if (!res) throw new Error('Gagal menambahkan department');

        alert.success('Department berhasil ditambahkan!');
        setAddFormData(null);
        setIsAddModalOpen(false);
      } catch (err) {
        console.error(err);
        alert.error((err as Error).message || 'Terjadi kesalahan. Coba lagi.');
      }
    });
  };

  const handleEditSubmit = async () => {
    if (!editFormData?.name) {
      return alert.error('Nama department wajib diisi!');
    }

    if (!initialData) {
      return alert.error('Data awal tidak tersedia.');
    }

    alert.confirm('Yakin ingin menyimpan perubahan department ini?', async () => {
      try {
        const changedOnly = getChangedFields(editFormData, initialData);

        const payload: Partial<EditDepartmentForm> = cleanPayload({
          name: changedOnly.name,
          supervisor_id: changedOnly.supervisor_id,
          manager_id: changedOnly.manager_id,
          director_id: changedOnly.director_id,
        });

        if (Object.keys(payload).length === 0) {
          alert.info('Tidak ada perubahan data.');
          return;
        }

        const res = await editDepartment(editFormData.id!, payload, officeId);
        if (!res) throw new Error('Gagal mengedit department');

        alert.success('Department berhasil diperbarui!');
        setEditFormData(null);
        setInitialData(null);
        setIsEditModalOpen(false);
      } catch (err) {
        alert.error((err as Error).message || 'Terjadi kesalahan. Coba lagi.');
      }
    });
  };

  // ---------- HANDLE DELETE ----------
  const handleDelete = async (id: string, name: string) => {
    alert.confirm(`Yakin ingin menghapus "${name}"?`, async () => {
      const res = await deleteDepartment(id);
      if (res.success) {
        alert.success('Departemen berhasil dihapus!');
      } else {
        alert.error(res.message || 'Terjadi kesalahan saat menghapus.');
      }
    });
  };

  if (departmentLoading) {
    return <Skeleton className="h-24 w-full" />;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Departments</h2>
        <h3>Total Department : {totalDepartment}</h3>
        {canCreate('DEPARTMENT') && (
          <Button onClick={() => setIsAddModalOpen(true)} variant="black">
            + Tambah Department
          </Button>
        )}
      </div>

      {departments.length === 0 ? (
        <p className="text-muted-foreground text-sm">Belum ada department di office ini.</p>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {departments.map((dep) => (
            <Card key={dep.id} className="flex items-center justify-between p-4">
              <div className="space-y-1">
                <h3 className="font-medium">Nama Departemen : {dep.name}</h3>
                <div className="flex flex-col gap-1">
                  <p className="text-muted-foreground flex items-center gap-1 text-sm">
                    <User className="h-4 w-4" />
                    Direktur : {''}
                    {dep.director
                      ? `${dep.director.first_name ?? ''} ${dep.director.last_name ?? ''}`.trim()
                      : 'belum ada direktur'}
                  </p>

                  <p className="text-muted-foreground flex items-center gap-1 text-sm">
                    <User2 className="h-4 w-4" />
                    Manager : {''}
                    {dep.manager
                      ? `${dep.manager.first_name ?? ''} ${dep.manager.last_name ?? ''}`.trim()
                      : 'belum ada manager'}
                  </p>

                  <p className="text-muted-foreground flex items-center gap-1 text-sm">
                    <User2Icon className="h-4 w-4" />
                    Supervisor : {''}
                    {dep.supervisor
                      ? `${dep.supervisor.first_name ?? ''} ${dep.supervisor.last_name ?? ''}`.trim()
                      : 'belum ada supervisor'}
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <Link href={`${paths.perusahaan.department}/${encodeId(dep.id)}`} prefetch={false}>
                  <Button variant="outline-black" size="small">
                    <Eye size={14} />
                  </Button>
                </Link>
                {canEdit('DEPARTMENT') && (
                  <Button
                    className="bg-warning"
                    size="small"
                    onClick={() => {
                      const data = {
                        id: dep.id,
                        name: dep.name,
                        supervisor_id: dep.supervisor?.id,
                        manager_id: dep.manager?.id,
                        director_id: dep.director?.id,
                      };

                      setEditFormData(data);
                      setInitialData(data);
                      setIsEditModalOpen(true);
                    }}
                  >
                    <Pencil size={14} />
                  </Button>
                )}
                {canDelete('DEPARTMENT') && (
                  <Button
                    size="small"
                    variant="destructive"
                    onClick={() => handleDelete(dep.id!, dep.name!)}
                  >
                    <Trash size={14} />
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
        title="Tambah Department"
      >
        <AddDepartmentForm
          onChange={(data) =>
            setAddFormData((prev) => (JSON.stringify(prev) !== JSON.stringify(data) ? data : prev))
          }
          officeId={officeId}
          formData={addFormData || undefined}
        />
      </ModalForm>

      {/* Modal Edit */}
      <ModalForm
        open={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSubmit={handleEditSubmit}
        title="Edit Department"
      >
        {editFormData && (
          <EditDepartment
            key={editFormData.id}
            onChange={(data) =>
              setEditFormData((prev) =>
                JSON.stringify(prev) !== JSON.stringify(data) ? data : prev
              )
            }
            formData={editFormData}
            officeId={officeId}
          />
        )}
      </ModalForm>
    </div>
  );
}
