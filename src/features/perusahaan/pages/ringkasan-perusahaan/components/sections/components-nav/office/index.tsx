'use client';

import React, { useState, useCallback } from 'react';
import { useGetAllOffice, createOffice, editOffice, deleteOffice } from '@/api/company';
import { IOffice, CreateOfficeForm, EditOfficeForm } from '@/types/company';
import { paths } from '@/routes/paths';
import { encodeId } from '@/utils/encode';
import { Skeleton } from '@/components/ui/skeleton';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { MapPin, Phone, Mail, User, Trash, Pencil, Eye, Plus } from 'lucide-react';
import ModalForm from '@/components/ui/modal-form';
import AddOfficeForm from '../../form/office/AddOfficeForm';
import EditOfficeFormComponent from '../../form/office/EditOfficeForm';
import { useAlert } from '@/components/providers/alert-dialog-global';
import Link from 'next/link';
import { useAuthContext } from '@/auth/hooks';
import { usePermission } from '@/auth/permission/use-permission';

interface Props {
  companyId: string;
}

export default function OfficePanel({ companyId }: Props) {
  const alert = useAlert();
  const { user } = useAuthContext();
  const { canEdit, canDelete, canCreate } = usePermission();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const [addFormData, setAddFormData] = useState<CreateOfficeForm | null>(null);
  const [editFormData, setEditFormData] = useState<EditOfficeForm | null>(null);

  const { office, totalOffice, officeLoading, officeError } = useGetAllOffice(
    companyId,
    user?.id,
    user?.role
  ) as {
    office: IOffice[];
    totalOffice: number;
    officeLoading: boolean;
    officeError: boolean;
  };

  // ADD OFFICE
  const handleAddSubmit = async () => {
    if (!addFormData?.name || !addFormData.office_type)
      return alert.error('Nama dan tipe office wajib diisi!');

    alert.confirm('Yakin ingin menambahkan office ini?', async () => {
      try {
        const payload = { ...addFormData, company_id: companyId };
        const res = await createOffice(payload);

        if (!res) throw new Error('Gagal menambahkan office');

        alert.success('Office berhasil ditambahkan!');
        setAddFormData(null);
        setIsAddModalOpen(false);
      } catch (err) {
        alert.error((err as Error).message);
      }
    });
  };

  // EDIT OFFICE
  const handleEditSubmit = async () => {
    if (!editFormData?.name || !editFormData.office_type)
      return alert.error('Data office belum lengkap!');

    alert.confirm('Simpan perubahan office?', async () => {
      try {
        const payload: Partial<EditOfficeForm> = {
          ...(editFormData.name && { name: editFormData.name }),
          ...(editFormData.office_type && { office_type: editFormData.office_type }),
          ...(editFormData.phone_number && { phone_number: editFormData.phone_number }),
          ...(editFormData.email && { email: editFormData.email }),
          ...(editFormData.hr_id && { hr_id: editFormData.hr_id }),
          ...(editFormData.finance_id && { finance_id: editFormData.finance_id }),
        };

        const res = await editOffice(editFormData.id!, payload, companyId);
        if (!res) throw new Error('Gagal update office');

        alert.success('Office berhasil diperbarui!');
        setIsEditModalOpen(false);
      } catch (err) {
        alert.error((err as Error).message);
      }
    });
  };

  // DELETE OFFICE
  const handleDelete = async (id: string, name: string) => {
    alert.confirm(`Hapus office "${name}"?`, async () => {
      const res = await deleteOffice(id);
      if (!res.success) return alert.error(res.message);
      alert.success('Office berhasil dihapus!');
    });
  };

  const handleEditFormChange = useCallback((updated: EditOfficeForm) => {
    setEditFormData(updated);
  }, []);

  if (officeLoading) return <Skeleton className="h-96 w-full" />;
  if (officeError) return <p className="text-red-500">Gagal memuat data office.</p>;

  return (
    <div className="mx-4 space-y-4">
      {/* Header */}
      <div className="relative mt-4 flex items-center">
        <h3 className="absolute left-1/2 -translate-x-1/2 text-lg font-semibold">Daftar Office</h3>
        {canCreate('OFFICE') && (
          <Button className="ml-auto" onClick={() => setIsAddModalOpen(true)} variant="black">
            <Plus size={14} />
            Tambah Office
          </Button>
        )}
      </div>

      {/* List Office */}
      <div className="mt-4">
        {officeLoading ? (
          <p className="text-muted-foreground text-sm">Memuat data office...</p>
        ) : officeError ? (
          <p className="text-sm text-red-500">Gagal memuat data office.</p>
        ) : totalOffice === 0 ? (
          <p className="text-muted-foreground text-sm">
            Belum ada office terdaftar untuk perusahaan ini.
          </p>
        ) : office.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            Anda bukan PIC (HR/Finance) dari kantor manapun.
          </p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {office.map((o) => (
              <Card key={o.id} className="p-4 shadow-md transition hover:shadow-lg">
                <div className="space-y-2">
                  <h4 className="text-base font-medium">{o.name}</h4>
                  <p className="text-muted-foreground text-xs capitalize">{o.office_type}</p>

                  <div className="text-muted-foreground space-y-1 text-xs">
                    <div className="flex items-center gap-2">
                      <Phone className="h-3.5 w-3.5" />
                      <span>{o.phone_number || '-'}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Mail className="h-3.5 w-3.5" />
                      <span>{o.email || '-'}</span>
                    </div>

                    <div className="flex items-start gap-2">
                      <MapPin className="h-3.5 w-3.5" />
                      <span>{o.address ? o.address.city : 'Alamat belum diisi'}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <User className="h-3.5 w-3.5" />
                      <span>
                        {o.hr
                          ? `${o.hr.first_name} ${o.hr.last_name ?? ''}`.trim()
                          : 'Belum Ada HR'}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <User className="h-3.5 w-3.5" />
                      <span>
                        {o.finance
                          ? `${o.finance.first_name} ${o.finance.last_name ?? ''}`.trim()
                          : 'Belum Ada Finance'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex gap-2">
                  <Button size="small" variant="outline-success" asChild>
                    <Link href={`${paths.perusahaan.office}/${encodeId(o.id)}`}>
                      <Eye size={14} />
                      Detail
                    </Link>
                  </Button>
                  {canEdit('OFFICE') && (
                    <Button
                      size="small"
                      className="bg-warning"
                      onClick={() => {
                        setEditFormData({
                          id: o.id,
                          name: o.name,
                          office_type: o.office_type,
                          phone_number: o.phone_number ?? '',
                          email: o.email ?? '',
                          hr_id: o.hr?.id ? String(o.hr.id) : '',
                          finance_id: o.finance?.id ? String(o.finance.id) : '',
                          company_id: companyId,
                        });
                        setIsEditModalOpen(true);
                      }}
                    >
                      <Pencil size={14} />
                      Edit
                    </Button>
                  )}
                  {canDelete('OFFICE') && (
                    <Button
                      size="small"
                      variant="destructive"
                      onClick={() => handleDelete(o.id, o.name)}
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
      </div>

      {/* ADD MODAL */}
      <ModalForm
        open={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={handleAddSubmit}
        title="Tambah Office"
      >
        <AddOfficeForm
          onChange={setAddFormData}
          companyId={companyId}
          formData={addFormData || undefined}
        />
      </ModalForm>

      {/* EDIT MODAL */}
      <ModalForm
        open={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSubmit={handleEditSubmit}
        title="Edit Office"
      >
        {editFormData && (
          <EditOfficeFormComponent
            companyId={companyId}
            formData={editFormData}
            onChange={handleEditFormChange}
          />
        )}
      </ModalForm>
    </div>
  );
}
