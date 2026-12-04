'use client';

import React, { useState } from 'react';
import { useGetOneOfficeAddress, createOfficeAddress, editOfficeAddress } from '@/api/company';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Pencil, Plus, Home } from 'lucide-react';
import ModalForm from '@/components/ui/modal-form';
import { CreateOfficeAddressForm, EditOfficeAddressForm } from '@/types/company';
import { useAlert } from '@/components/providers/alert-dialog-global';
import AddOfficeAddress from '../../form/office-address/AddOfficeAddressForm';
import EditOfficeAddress from '../../form/office-address/EditOfficeAddressForm';
import { usePermission } from '@/auth/permission/use-permission';

interface Props {
  officeId: string;
}

export default function OfficeAddressPanel({ officeId }: Props) {
  const alert = useAlert();
  const { canCreate, canEdit } = usePermission();
  const { officeAddress, officeAddressLoading } = useGetOneOfficeAddress(officeId);

  // State modal
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  // State form
  const [addFormData, setAddFormData] = useState<CreateOfficeAddressForm | null>(null);
  const [editFormData, setEditFormData] = useState<EditOfficeAddressForm | null>(null);

  // 🔹 Handle Add Office Address
  const handleAddSubmit = async () => {
    if (!addFormData?.city || !addFormData.province) {
      return alert.error('Kota dan Provinsi wajib diisi!');
    }

    alert.confirm('Yakin ingin menambahkan Alamat ini?', async () => {
      try {
        const payload: CreateOfficeAddressForm = { ...addFormData, office_id: officeId };
        const res = await createOfficeAddress(payload);
        if (!res) throw new Error('Gagal menambahkan alamat');

        alert.success('Alamat berhasil ditambahkan!');
        setAddFormData(null);
        setIsAddModalOpen(false);
      } catch (err) {
        console.error(err);
        alert.error((err as Error).message || 'Terjadi kesalahan. Coba lagi.');
      }
    });
  };

  // 🔹 Handle Edit Office Address
  const handleEditSubmit = async () => {
    if (!editFormData?.street || !editFormData.city || !editFormData.province) {
      return alert.error('Data alamat belum lengkap!');
    }

    alert.confirm('Yakin ingin menyimpan perubahan alamat office ini?', async () => {
      try {
        const payload: EditOfficeAddressForm = {
          ...(editFormData.street ? { street: editFormData.street } : {}),
          ...(editFormData.rt ? { rt: editFormData.rt } : {}),
          ...(editFormData.rw ? { rw: editFormData.rw } : {}),
          ...(editFormData.village ? { village: editFormData.village } : {}),
          ...(editFormData.sub_district ? { sub_district: editFormData.sub_district } : {}),
          ...(editFormData.city ? { city: editFormData.city } : {}),
          ...(editFormData.province ? { province: editFormData.province } : {}),
          ...(editFormData.country ? { country: editFormData.country } : {}),
          ...(editFormData.postal_code ? { postal_code: editFormData.postal_code } : {}),
        };

        const res = await editOfficeAddress(editFormData.id!, payload, officeId);
        if (!res) throw new Error('Gagal mengedit alamat office');

        alert.success('Alamat office berhasil diperbarui!');
        setEditFormData(null);
        setIsEditModalOpen(false);
      } catch (err) {
        console.error(err);
        alert.error((err as Error).message || 'Terjadi kesalahan. Coba lagi.');
      }
    });
  };

  if (officeAddressLoading) return <Skeleton className="h-24 w-full" />;

  const isEmpty = !officeAddress || Object.keys(officeAddress).length === 0;

  return (
    <div className="space-y-4">
      {isEmpty ? (
        <div className="flex flex-col items-center justify-center rounded-md border border-dashed border-gray-300 p-6">
          <Home size={32} className="mb-2 text-gray-400" />
          <p className="text-muted-foreground">Belum ada alamat kantor</p>
          {canCreate('OFFICE') && (
            <Button className="mt-3" onClick={() => setIsAddModalOpen(true)} variant="outline">
              <Plus size={16} className="mr-2" /> Tambah Alamat
            </Button>
          )}
        </div>
      ) : (
        <Card className="relative rounded-md border border-gray-200 p-4 shadow-sm">
          {/* Tombol Edit */}
          {canEdit('OFFICE') && (
            <Button
              size="small"
              variant="outline-black"
              className="absolute top-4 right-4"
              onClick={() => {
                setEditFormData({
                  id: officeAddress.id,
                  street: officeAddress.street ?? undefined,
                  rt: officeAddress.rt ?? undefined,
                  rw: officeAddress.rw ?? undefined,
                  village: officeAddress.village ?? undefined,
                  sub_district: officeAddress.sub_district ?? undefined,
                  city: officeAddress.city,
                  province: officeAddress.province,
                  country: officeAddress.country,
                  postal_code: officeAddress.postal_code,
                });
                setIsEditModalOpen(true);
              }}
            >
              <Pencil size={14} />
            </Button>
          )}
          <div className="flex items-start gap-3">
            <Home size={24} className="mt-1 text-gray-500" />
            <div className="space-y-1">
              <p className="font-medium">{officeAddress.street ?? '-'}</p>
              <p className="text-muted-foreground text-sm">
                RT {officeAddress.rt ?? '-'} / RW {officeAddress.rw ?? '-'}
              </p>
              <p className="text-muted-foreground text-sm">
                {officeAddress.village ?? '-'}, {officeAddress.sub_district ?? '-'}
              </p>
              <p className="text-muted-foreground text-sm">
                {officeAddress.city ?? '-'}, {officeAddress.province ?? '-'}
              </p>
              <p className="text-muted-foreground text-sm">
                {officeAddress.country ?? '-'} - {officeAddress.postal_code ?? '-'}
              </p>
            </div>
          </div>
        </Card>
      )}

      {/* Modal Tambah */}
      <ModalForm
        open={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={handleAddSubmit}
        title="Tambah Office Address"
      >
        <AddOfficeAddress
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
        title="Edit Office Address"
      >
        {editFormData && (
          <EditOfficeAddress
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
