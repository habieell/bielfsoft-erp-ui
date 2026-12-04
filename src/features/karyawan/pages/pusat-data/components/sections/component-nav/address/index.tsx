'use client';

import React, { useState } from 'react';
import { createAddress, editAddress, useGetOneAddress } from '@/api/employee';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Pencil, Plus, Home } from 'lucide-react';
import ModalForm from '@/components/ui/modal-form';
import { ICreateAddress, IUpdateAddress } from '@/types/employee';
import { useAlert } from '@/components/providers/alert-dialog-global';
import AddAddress from '../../forms/address/AddAddressForm';
import EditAddress from '../../forms/address/EditAddressForm';
import { usePermission } from '@/auth/permission/use-permission';

interface Props {
  userId: string;
}

export default function AddressPanel({ userId }: Props) {
  const alert = useAlert();
  const { address, addressLoading } = useGetOneAddress(userId);

  // State modal
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  // State form
  const [addFormData, setAddFormData] = useState<ICreateAddress | null>(null);
  const [editFormData, setEditFormData] = useState<IUpdateAddress | null>(null);

  const { canCreate, canEdit } = usePermission();

  // 🔹 Handle Add Address
  const handleAddSubmit = async () => {
    if (!addFormData?.address_type) {
      return alert.error('Tipe alamat wajib diisi!');
    }

    alert.confirm('Yakin ingin menambahkan alamat ini?', async () => {
      try {
        const payload: ICreateAddress = { ...addFormData, user_id: userId };
        const res = await createAddress(payload);
        if (!res) throw new Error('Gagal menambahkan alamat');

        alert.success('Alamat berhasil ditambahkan!');
        setAddFormData(null);
        setIsAddModalOpen(false);
      } catch (error: any) {
        alert.error(
          error?.response?.data?.message ||
            error?.message ||
            'Terjadi kesalahan saat menyimpan data.'
        );
      }
    });
  };

  // 🔹 Handle Edit Address
  const handleEditSubmit = async () => {
    if (!editFormData?.address_type) {
      return alert.error('Tipe alamat wajib diisi!');
    }

    alert.confirm('Yakin ingin menyimpan perubahan alamat ini?', async () => {
      try {
        const payload: IUpdateAddress = {
          ...(editFormData.address_type ? { address_type: editFormData.address_type } : {}),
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

        const res = await editAddress(editFormData.id!, payload, userId);
        if (!res) throw new Error('Gagal mengedit alamat');

        alert.success('Alamat berhasil diperbarui!');
        setEditFormData(null);
        setIsEditModalOpen(false);
      } catch (error: any) {
        alert.error(
          error?.response?.data?.message ||
            error?.message ||
            'Terjadi kesalahan saat menyimpan data.'
        );
      }
    });
  };

  if (addressLoading) return <Skeleton className="h-24 w-full" />;

  const isEmpty = !address || Object.keys(address).length === 0;

  return (
    <div className="space-y-4">
      {isEmpty ? (
        <div className="flex flex-col items-center justify-center rounded-md border border-dashed border-gray-300 p-6">
          <Home size={32} className="mb-2 text-gray-500" />
          <p className="text-muted-foreground">Belum ada alamat</p>
          {canCreate('PUSAT_DATA') && (
            <Button
              className="mt-3"
              onClick={() => setIsAddModalOpen(true)}
              variant="outline-general"
            >
              <Plus size={16} className="mr-2" /> Tambah Alamat
            </Button>
          )}
        </div>
      ) : (
        <Card className="relative rounded-md border border-gray-200 p-4 shadow-sm">
          {/* Tombol Edit */}
          {canEdit('PUSAT_DATA') && (
            <Button
              size="small"
              variant="outline"
              className="absolute top-4 right-4"
              onClick={() => {
                if (!address) return;
                setEditFormData({
                  id: address.id,
                  street: address.street ?? undefined,
                  rt: address.rt ?? undefined,
                  rw: address.rw ?? undefined,
                  village: address.village ?? undefined,
                  sub_district: address.sub_district ?? undefined,
                  city: address.city,
                  province: address.province,
                  country: address.country,
                  postal_code: address.postal_code,
                  address_type: address.address_type ?? undefined,
                });
                setIsEditModalOpen(true);
              }}
            >
              <Pencil size={14} />
            </Button>
          )}

          {/* Header */}
          <div className="mb-3 flex items-center gap-2">
            <Home size={24} className="text-gray-500" />
            <span className="text-lg font-semibold">
              Alamat {address?.address_type?.replace('_', ' ') || ''}
            </span>
          </div>

          {/* Detail Alamat */}
          <div className="grid grid-cols-1 gap-1 text-sm text-gray-700">
            <p>{address?.street || '-'}</p>
            <p>
              RT {address?.rt ?? '-'} / RW {address?.rw ?? '-'}
            </p>
            <p>
              {address?.village ?? '-'}, {address?.sub_district ?? '-'}
            </p>
            <p>
              {address?.city ?? '-'}, {address?.province ?? '-'}
            </p>
            <p>
              {address?.country ?? '-'} - {address?.postal_code ?? '-'}
            </p>
          </div>
        </Card>
      )}

      {/* Modal Tambah */}
      <ModalForm
        open={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={handleAddSubmit}
        title="Tambah Alamat"
      >
        <AddAddress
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
        title="Edit Alamat"
      >
        {editFormData && (
          <EditAddress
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
