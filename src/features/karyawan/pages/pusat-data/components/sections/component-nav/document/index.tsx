'use client';

import React, { useState } from 'react';
import { useGetAllDocument, createDocument, editDocument, deleteDocument } from '@/api/employee';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAlert } from '@/components/providers/alert-dialog-global';
import { Pencil, Trash } from 'lucide-react';
import ModalForm from '@/components/ui/modal-form';
import { ICreateDocument, IUpdateDocument } from '@/types/employee';
import AddDocumentForm from '../../forms/document/AddDocumentForm';
import EditDocumentForm from '../../forms/document/EditDocumentForm';
import { usePermission } from '@/auth/permission/use-permission';

interface Props {
  userId: string;
}
type AddDocumentPayload = ICreateDocument & {
  file?: File | null;
};

type EditDocumentPayload = IUpdateDocument & {
  file?: File | null;
};

export default function DocumentPanel({ userId }: Props) {
  const alert = useAlert();
  const { document, documentLoading } = useGetAllDocument(userId);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const [addFormData, setAddFormData] = useState<AddDocumentPayload | null>(null);
  const [editFormData, setEditFormData] = useState<EditDocumentPayload | null>(null);

  const { canCreate, canEdit, canDelete } = usePermission();

  // ---------- HANDLE ADD ----------
  const handleAddSubmit = async () => {
    if (!addFormData?.document_type || !addFormData.document_number) {
      return alert.error('Tipe dokumen & nomor dokumen wajib diisi!');
    }

    alert.confirm('Yakin ingin menambahkan dokumen ini?', async () => {
      try {
        const payload = {
          ...addFormData,
          user_id: userId,
        };

        const res = await createDocument(payload);
        if (!res) throw new Error('Gagal menambahkan dokumen');

        alert.success('Dokumen berhasil ditambahkan!');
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
    if (!editFormData?.document_number) {
      return alert.error('Nomor dokumen wajib diisi!');
    }

    alert.confirm('Yakin ingin menyimpan perubahan dokumen ini?', async () => {
      try {
        const payload: EditDocumentPayload = {
          ...(editFormData.document_type && {
            document_type: editFormData.document_type,
          }),
          ...(editFormData.document_number && {
            document_number: editFormData.document_number,
          }),
          ...(editFormData.file && {
            file: editFormData.file,
          }),
        };

        const res = await editDocument(editFormData.id!, payload, userId);
        if (!res) throw new Error('Gagal mengedit dokumen');

        alert.success('Dokumen berhasil diperbarui!');
        setEditFormData(null);
        setIsEditModalOpen(false);
      } catch (err) {
        console.error(err);
        alert.error((err as Error).message || 'Terjadi kesalahan. Coba lagi.');
      }
    });
  };

  // ---------- HANDLE DELETE ----------
  const handleDelete = async (id: string, documentType: string) => {
    alert.confirm(`Yakin ingin menghapus dokumen "${documentType}"?`, async () => {
      const res = await deleteDocument(id);
      if (res.success) {
        alert.success('Dokumen berhasil dihapus!');
      } else {
        alert.error(res.message || 'Terjadi kesalahan saat menghapus.');
      }
    });
  };

  if (documentLoading) return <Skeleton className="h-24 w-full" />;

  return (
    <div className="m-4 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Dokumen</h2>
        {canCreate('PUSAT_DATA') && (
          <Button onClick={() => setIsAddModalOpen(true)}>+ Tambah Dokumen</Button>
        )}
      </div>

      {!document || document.length === 0 ? (
        <p className="text-muted-foreground text-sm">Belum ada data dokumen.</p>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {document.map((doc) => (
            <Card key={doc.id} className="flex items-center justify-between p-4">
              <div className="space-y-1">
                <h3 className="font-medium">{doc.document_type}</h3>
                <p className="text-muted-foreground text-sm">Nomor: {doc.document_number}</p>
                {doc.file_url && (
                  <a
                    href={doc.file_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-blue-600 underline"
                  >
                    Lihat File
                  </a>
                )}
              </div>

              <div className="flex gap-2">
                {canEdit('PUSAT_DATA') && (
                  <Button
                    variant="outline"
                    size="small"
                    onClick={() => {
                      setEditFormData({
                        id: doc.id,
                        document_type: doc.document_type,
                        document_number: doc.document_number,
                        file_url: doc.file_url,
                      });
                      setIsEditModalOpen(true);
                    }}
                  >
                    <Pencil size={14} />
                  </Button>
                )}
                {canDelete('PUSAT_DATA') && (
                  <Button
                    size="small"
                    variant="outline"
                    onClick={() => handleDelete(doc.id, doc.document_type)}
                  >
                    <Trash size={14} /> Hapus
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
        title="Tambah Dokumen"
      >
        <AddDocumentForm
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
        title="Edit Dokumen"
      >
        {editFormData && (
          <EditDocumentForm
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
