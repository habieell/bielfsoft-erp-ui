'use client';

import React, { useState } from 'react';
import { useGetOneContact, createContact, editContact } from '@/api/employee';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Pencil, Plus, User } from 'lucide-react';
import ModalForm from '@/components/ui/modal-form';
import { ICreateContact, IUpdateContact } from '@/types/employee';
import { useAlert } from '@/components/providers/alert-dialog-global';
import AddContact from '../../forms/contact/AddContactForm';
import EditContact from '../../forms/contact/EditContactForm';
import { usePermission } from '@/auth/permission/use-permission';

interface Props {
  userId: string;
}

export default function ContactPanel({ userId }: Props) {
  const alert = useAlert();
  const { contact, contactLoading } = useGetOneContact(userId);

  // State modal
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  // State form
  const [addFormData, setAddFormData] = useState<ICreateContact | null>(null);
  const [editFormData, setEditFormData] = useState<IUpdateContact | null>(null);

  const { canCreate, canEdit } = usePermission();

  // 🔹 Handle Add Contact
  const handleAddSubmit = async () => {
    if (!addFormData?.primary_mail) {
      return alert.error('Email utama wajib diisi!');
    }

    alert.confirm('Yakin ingin menambahkan kontak ini?', async () => {
      try {
        const payload: ICreateContact = { ...addFormData, user_id: userId };
        const res = await createContact(payload);
        if (!res) throw new Error('Gagal menambahkan kontak');

        alert.success('Kontak berhasil ditambahkan!');
        setAddFormData(null);
        setIsAddModalOpen(false);
      } catch (err) {
        console.error(err);
        alert.error((err as Error).message || 'Terjadi kesalahan. Coba lagi.');
      }
    });
  };

  // 🔹 Handle Edit Contact
  const handleEditSubmit = async () => {
    if (!editFormData?.primary_mail) {
      return alert.error('Email utama wajib diisi!');
    }

    alert.confirm('Yakin ingin menyimpan perubahan kontak ini?', async () => {
      try {
        const payload: IUpdateContact = {
          ...(editFormData.primary_mail ? { primary_mail: editFormData.primary_mail } : {}),
          ...(editFormData.secondary_mail ? { secondary_mail: editFormData.secondary_mail } : {}),
          ...(editFormData.primary_phone ? { primary_phone: editFormData.primary_phone } : {}),
          ...(editFormData.secondary_phone
            ? { secondary_phone: editFormData.secondary_phone }
            : {}),
          ...(editFormData.home_phone ? { home_phone: editFormData.home_phone } : {}),
          ...(editFormData.emergency_contact_1
            ? { emergency_contact_1: editFormData.emergency_contact_1 }
            : {}),
          ...(editFormData.emergency_contact_2
            ? { emergency_contact_2: editFormData.emergency_contact_2 }
            : {}),
          ...(editFormData.emergency_contact_3
            ? { emergency_contact_3: editFormData.emergency_contact_3 }
            : {}),
        };

        const res = await editContact(editFormData.id!, payload, userId);
        if (!res) throw new Error('Gagal mengedit kontak');

        alert.success('Kontak berhasil diperbarui!');
        setEditFormData(null);
        setIsEditModalOpen(false);
      } catch (err) {
        console.error(err);
        alert.error((err as Error).message || 'Terjadi kesalahan. Coba lagi.');
      }
    });
  };

  if (contactLoading) return <Skeleton className="h-24 w-full" />;

  const isEmpty = !contact || Object.keys(contact).length === 0;

  return (
    <div className="space-y-4">
      {isEmpty ? (
        <div className="flex flex-col items-center justify-center rounded-md border border-dashed border-gray-300 p-6">
          <User size={32} className="mb-2 text-gray-500" />
          <p className="text-muted-foreground">Belum ada kontak</p>
          {canCreate('PUSAT_DATA') && (
            <Button
              className="mt-3"
              onClick={() => setIsAddModalOpen(true)}
              variant="outline-general"
            >
              <Plus size={16} className="mr-2" /> Tambah Kontak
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
                setEditFormData({
                  id: contact.id,
                  primary_mail: contact.primary_mail,
                  secondary_mail: contact.secondary_mail ?? undefined,
                  primary_phone: contact.primary_phone ?? undefined,
                  secondary_phone: contact.secondary_phone ?? undefined,
                  home_phone: contact.home_phone ?? undefined,
                  emergency_contact_1: contact.emergency_contact_1 ?? undefined,
                  emergency_contact_2: contact.emergency_contact_2 ?? undefined,
                  emergency_contact_3: contact.emergency_contact_3 ?? undefined,
                });
                setIsEditModalOpen(true);
              }}
            >
              <Pencil size={14} />
            </Button>
          )}
          {/* Header */}
          <div className="mb-3 flex items-center gap-2">
            <User size={24} className="text-gray-500" />
            <span className="text-lg font-semibold">Kontak</span>
          </div>

          {/* Kontak Lengkap */}
          <div className="grid grid-cols-1 gap-3 text-sm text-gray-700 md:grid-cols-2">
            <div>
              <span className="font-medium">Email Utama:</span> {contact.primary_mail || '-'}
            </div>
            <div>
              <span className="font-medium">Email Sekunder:</span> {contact.secondary_mail || '-'}
            </div>
            <div>
              <span className="font-medium">No. Telepon Utama:</span> {contact.primary_phone || '-'}
            </div>
            <div>
              <span className="font-medium">No. Telepon Sekunder:</span>{' '}
              {contact.secondary_phone || '-'}
            </div>
            <div>
              <span className="font-medium">Telepon Rumah:</span> {contact.home_phone || '-'}
            </div>
            <div>
              <span className="font-medium">Kontak Darurat 1:</span>{' '}
              {contact.emergency_contact_1 || '-'}
            </div>
            <div>
              <span className="font-medium">Kontak Darurat 2:</span>{' '}
              {contact.emergency_contact_2 || '-'}
            </div>
            <div>
              <span className="font-medium">Kontak Darurat 3:</span>{' '}
              {contact.emergency_contact_3 || '-'}
            </div>
          </div>
        </Card>
      )}

      {/* Modal Tambah */}
      <ModalForm
        open={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={handleAddSubmit}
        title="Tambah Kontak"
      >
        <AddContact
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
        title="Edit Kontak"
      >
        {editFormData && (
          <EditContact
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
