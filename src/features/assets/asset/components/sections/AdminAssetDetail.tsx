'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card } from '@/components/ui/card';
import { useGetOneAsset, useGetAllAssetFile } from '@/api/assets';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatIDR } from '@/utils/format';
import { Trash2 } from 'lucide-react';
import { formatDateLong } from '@/utils/datetime';
import { createAssignment, returnAssignment, createAssetFile, deleteAssetFile } from '@/api/assets';
import { ICreateAssignment, IReturnAssignment, ICreateAssetFile } from '@/types/assets';
import AddAssignmentForm from '../forms/AddAssignment';
import AddAssetFileForm from '../forms/AddFile';
import ReturnAssignmentForm from '@/features/assets/assignment/components/forms/ReturnAssignment';
import ModalForm from '@/components/ui/modal-form';
import { useAlert } from '@/components/providers/alert-dialog-global';
import { paths } from '@/routes/paths';
import { cdnUrl } from '@/utils/cdn';
import Link from 'next/link';

interface Props {
  detailId: string;
}

export default function AdminAssetDetail({ detailId }: Props) {
  const router = useRouter();
  const alert = useAlert();
  const { assetOne } = useGetOneAsset(detailId);
  const { assetFiles } = useGetAllAssetFile({ asset_id: detailId });
  const [addFormData, setAddFormData] = useState<ICreateAssignment | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const [returnFormData, setReturnFormData] = useState<IReturnAssignment | null>(null);
  const [isReturnModalOpen, setIsReturnModalOpen] = useState(false);

  const [isAddFileModalOpen, setIsAddFileModalOpen] = useState(false);
  const [addFileFormData, setAddFileFormData] = useState<ICreateAssetFile | null>(null);

  if (!assetOne) {
    return <div className="p-4 text-black/50">Aset tidak ditemukan</div>;
  }

  const isAvailable = Boolean(assetOne.available);
  const hasActiveAssignment = assetOne.active_assignments?.length > 0;

  const handleAddSubmit = async () => {
    if (!addFormData?.asset_id) {
      alert.error('Asset wajib diisi!');
      return;
    }

    alert.confirm('Yakin ingin menambahkan assignment ini?', async () => {
      const payload: ICreateAssignment = {
        ...addFormData,
      };
      const res = await createAssignment(payload);
      if (!res) {
        alert.error('Tidak ada response dari server.');
        return;
      }

      if (res.success === false) {
        alert.error(res.message || 'Gagal menambahkan assignment.');
        return;
      }

      alert.success('Assignment berhasil ditambahkan!');
      setAddFormData(null);
      setIsAddModalOpen(false);
      router.push(paths.assets.base);
      localStorage.removeItem('add_assignment_form');
    });
  };

  const handleAddFileSubmit = async () => {
    if (!addFileFormData?.asset_id) {
      alert.error('Asset wajib diisi!');
      return;
    }

    alert.confirm('Yakin ingin menambahkan file ini?', async () => {
      const payload: ICreateAssetFile = {
        ...addFileFormData,
      };

      const res = await createAssetFile(payload);

      if (!res) {
        alert.error('Tidak ada response dari server.');
        return;
      }

      if (res.success === false) {
        alert.error(res.message || 'Gagal menambahkan file.');
        return;
      }

      alert.success('File berhasil ditambahkan!');
      setAddFileFormData(null);
      setIsAddFileModalOpen(false);
      localStorage.removeItem('add_file_form');
    });
  };

  const handleDeleteFile = async (id: string, name: string, asset_id: string) => {
    alert.confirm(`Yakin ingin menghapus "${name}"?`, async () => {
      const res = await deleteAssetFile(id, asset_id);
      if (res.success) {
        alert.success('file aset berhasil dihapus!');
        router.push(paths.assets.base);
      } else {
        alert.error(res.message || 'Terjadi kesalahan saat menghapus.');
      }
    });
  };

  const handleOpenReturn = (assignment: any) => {
    const mapped: IReturnAssignment = {
      id: assignment.id,
      returned_date: '',
      condition_on_return: 'GOOD',
      notes: '',
    };

    setReturnFormData(mapped);
    setIsReturnModalOpen(true);
  };

  const handleReturnSubmit = async () => {
    if (!returnFormData?.id) {
      return alert.error('ID assignment tidak ditemukan');
    }

    if (!returnFormData.returned_date) {
      return alert.error('Tanggal pengembalian wajib diisi');
    }

    alert.confirm('Yakin ingin mengembalikan aset ini?', async () => {
      try {
        const payload = {
          returned_date: returnFormData.returned_date,
          condition_on_return: returnFormData.condition_on_return,
          notes: returnFormData.notes,
        };

        const res = await returnAssignment(returnFormData.id, payload);

        if (!res) throw new Error('Gagal return assignment');

        alert.success('Assignment berhasil dikembalikan!');
        setReturnFormData(null);
        setIsReturnModalOpen(false);
        localStorage.removeItem('return_assignment_form');
        router.push(paths.assets.base);
      } catch (err) {
        alert.error((err as Error).message);
      }
    });
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8 p-6">
      {/* TOP BAR */}
      <div className="flex items-center justify-between">
        <Button onClick={() => router.back()} variant="outline-general">
          ← Kembali
        </Button>
      </div>

      {/* HEADER */}
      <div className="flex items-start justify-between rounded-xl border bg-white p-5 shadow-sm">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">{assetOne.name}</h1>

          <p className="text-muted-foreground text-sm">
            Kode: <span className="font-medium">{assetOne.asset_code}</span>
          </p>
        </div>

        <Badge
          variant={isAvailable ? 'green' : 'red'}
          size="small"
          className="px-3 py-1 text-xs font-medium"
        >
          {isAvailable ? 'TERSEDIA' : 'TERPAKAI'}
        </Badge>
      </div>

      {/* GRID 1 - INFO + ORGANISASI */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="space-y-3 p-5">
          <h3 className="text-muted-foreground border-b pb-2 text-sm font-semibold uppercase">
            Informasi Aset
          </h3>

          <Info label="Merek" value={assetOne.brand} />
          <Info label="Model" value={assetOne.model} />
          <Info label="Kondisi" value={assetOne.condition} />
          <Info label="Mode Tracking" value={assetOne.tracking_mode} />
          <Info label="Supplier" value={assetOne.supplier_name} />
        </Card>

        <Card className="space-y-3 p-5">
          <h3 className="text-muted-foreground border-b pb-2 text-sm font-semibold uppercase">
            Organisasi
          </h3>

          <Info label="Perusahaan" value={assetOne.company?.name} />
          <Info label="Kantor" value={assetOne.office?.name} />
          <Info label="Kategori" value={assetOne.category?.name} />
        </Card>
      </div>

      {/* GRID 2 - STOK / PEMBELIAN / DESKRIPSI */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="space-y-3 p-5">
          <h3 className="text-muted-foreground border-b pb-2 text-sm font-semibold uppercase">
            Stok
          </h3>

          <Info label="Total" value={assetOne.quantity_total} />
          <Info label="Terpakai" value={assetOne.quantity_assigned} />
          <Info label="Tersedia" value={assetOne.quantity_available} />
        </Card>

        <Card className="space-y-3 p-5">
          <h3 className="text-muted-foreground border-b pb-2 text-sm font-semibold uppercase">
            Pembelian
          </h3>

          <Info label="Tanggal Beli" value={formatDateLong(assetOne.purchase_date)} />
          <Info label="Harga" value={formatIDR(assetOne.purchase_price)} />
          <Info label="Garansi" value={formatDateLong(assetOne.warranty_expiry)} />
        </Card>

        <Card className="space-y-3 p-5">
          <h3 className="text-muted-foreground border-b pb-2 text-sm font-semibold uppercase">
            Deskripsi
          </h3>

          <p className="text-muted-foreground text-sm leading-relaxed">
            {assetOne.description || '-'}
          </p>
        </Card>
      </div>

      {/* GRID 3 - FILE + ASSIGNMENT */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* FILE */}
        <Card className="space-y-3 p-5">
          <div className="flex items-center justify-between border-b pb-2">
            <h3 className="text-muted-foreground text-sm font-semibold uppercase">File</h3>

            <Button
              size="small"
              variant="black"
              onClick={() => {
                setAddFileFormData({
                  asset_id: detailId,
                });
                setIsAddFileModalOpen(true);
              }}
            >
              + Tambah File
            </Button>
          </div>

          <div className="space-y-2">
            {assetFiles.length ? (
              assetFiles.map((file: any) => (
                <div
                  key={file.id}
                  className="hover:bg-muted/30 flex items-center justify-between rounded-lg border px-3 py-2 transition"
                >
                  {/* LEFT */}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{file.file_name}</p>
                    <p className="text-muted-foreground text-xs">{file.file_type}</p>
                  </div>

                  {/* RIGHT */}
                  <div className="flex flex-shrink-0 items-center gap-3">
                    <Link
                      href={cdnUrl(file.file_url)}
                      target="_blank"
                      className="text-xs font-medium text-blue-600 hover:underline"
                    >
                      Buka
                    </Link>

                    <Button
                      onClick={() => handleDeleteFile(file.id, file.file_name, detailId)}
                      variant="ghost"
                      className="text-red-500 hover:text-red-600"
                      title="Delete file"
                    >
                      <Trash2 size={16} />
                    </Button>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-muted-foreground text-sm">Belum ada file</p>
            )}
          </div>
        </Card>

        {/* ASSIGNMENT */}
        <Card className="space-y-3 p-5">
          <div className="flex items-center gap-2 border-b pb-2">
            <h3 className="flex-1">Penugasan Aktif</h3>
            {isAvailable && (
              <Button
                size="small"
                variant="black"
                onClick={() => {
                  setAddFormData({
                    asset_id: detailId,
                    assignee_user_id: undefined,
                    assigned_place: undefined,
                  });
                  setIsAddModalOpen(true);
                }}
              >
                + Tambah Penugasan
              </Button>
            )}
            {!isAvailable && hasActiveAssignment && (
              <Button
                size="small"
                variant="black"
                onClick={() => {
                  const active =
                    assetOne.active_assignments.find((a: any) => a.status === 'ACTIVE') ||
                    assetOne.active_assignments[0];

                  handleOpenReturn(active);
                }}
              >
                Return Aset
              </Button>
            )}
          </div>

          <div className="space-y-3">
            {hasActiveAssignment ? (
              assetOne.active_assignments.map((a: any) => (
                <div key={a.id} className="rounded border p-3">
                  <div className="flex justify-between text-sm">
                    <span>{a.assignee_user_id ? 'Karyawan' : 'Lokasi'}</span>
                    <span>
                      {a.assignee_user_id
                        ? `${a.assignee?.first_name ?? ''} ${a.assignee?.last_name ?? ''}`
                        : (a.assigned_place ?? '-')}
                    </span>
                  </div>

                  <div className="flex justify-between text-sm">
                    <span>Status</span>
                    <span>{a.status}</span>
                  </div>

                  <p className="text-xs">Catatan: {a.notes}</p>
                </div>
              ))
            ) : (
              <p className="text-sm">Belum ada penugasan</p>
            )}
          </div>
        </Card>
      </div>

      {/* MODAL */}
      <ModalForm
        open={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={handleAddSubmit}
        title="Tambah Assignment"
      >
        <AddAssignmentForm
          formData={addFormData ?? undefined}
          onChange={(data) => setAddFormData(data as ICreateAssignment)}
        />
      </ModalForm>
      <ModalForm
        open={isReturnModalOpen}
        onClose={() => setIsReturnModalOpen(false)}
        onSubmit={handleReturnSubmit}
        title="Return Assignment"
      >
        {returnFormData && (
          <ReturnAssignmentForm
            formData={returnFormData}
            onChange={(data) => setReturnFormData(data as IReturnAssignment)}
          />
        )}
      </ModalForm>
      <ModalForm
        open={isAddFileModalOpen}
        onClose={() => setIsAddFileModalOpen(false)}
        onSubmit={handleAddFileSubmit}
        title="Tambah Aset File"
      >
        <AddAssetFileForm
          formData={addFileFormData ?? undefined}
          onChange={(data) =>
            setAddFileFormData((prev) =>
              JSON.stringify(prev) !== JSON.stringify(data) ? data : prev
            )
          }
        />
      </ModalForm>
    </div>
  );
}

/* =========================
   INFO COMPONENT
========================= */
function Info({ label, value }: any) {
  return (
    <div className="flex justify-between py-1 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium">{value ?? '-'}</span>
    </div>
  );
}
