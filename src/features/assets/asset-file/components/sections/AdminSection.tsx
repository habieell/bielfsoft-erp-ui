'use client';

import React, { useState, useMemo } from 'react';
import { DataTable } from '@/components/custom/table/data-table';
import { Button } from '@/components/ui/button';
import { ColumnDef } from '@tanstack/react-table';
import { Search, Edit, SlidersHorizontal, Trash2, Plus } from 'lucide-react';
import ModalForm from '@/components/ui/modal-form';
import AddAssetFileForm from '../forms/AddAssetFile';
import EditAssetFileForm from '../forms/EditAssetFile';
import { useAlert } from '@/components/providers/alert-dialog-global';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { usePermission } from '@/auth/permission/use-permission';
import { Badge } from '@/components/ui/badge';
import { cdnUrl } from '@/utils/cdn';

import { useGetAllAssetFile, createAssetFile, editAssetFile, deleteAssetFile } from '@/api/assets';
import { IAssetFile, ICreateAssetFile, IUpdateAssetFile } from '@/types/assets';

export default function AdminSection() {
  const alert = useAlert();
  /* ===== STATE ===== */
  const [search, setSearch] = useState('');
  const [fileTypeFilter, setFileTypeFilter] = useState<string | null>(null);
  const { canCreate, canEdit, canDelete } = usePermission();
  const { assetFiles } = useGetAllAssetFile();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const [addFormData, setAddFormData] = useState<ICreateAssetFile | null>(null);
  const [editFormData, setEditFormData] = useState<IUpdateAssetFile | null>(null);

  const [initialData, setInitialData] = useState<IUpdateAssetFile | null>(null);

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
    Object.fromEntries(
      Object.entries(obj).filter(([_, v]) => v !== '' && v !== null && v !== undefined)
    );

  /* ===== OPTIONS ===== */
  const fileTypeOptions = useMemo(() => {
    const map = new Map<string, { id: string; name: string }>();
    assetFiles.forEach((v) => {
      if (v.file_type) map.set(v.file_type, { id: v.file_type, name: v.file_type });
    });
    return Array.from(map.values());
  }, [assetFiles]);

  /* ===== FILTERED DATA ===== */
  const tableData = useMemo(() => {
    let data = assetFiles;

    if (fileTypeFilter) {
      data = data.filter((v) => v.file_type === fileTypeFilter);
    }
    const q = search.trim().toLowerCase();
    if (q) {
      data = data.filter((v) => {
        const name = v.asset.name?.toLowerCase() ?? '';
        const code = v.asset.asset_code?.toLowerCase() ?? '';

        return name.includes(q) || code.includes(q);
      });
    }

    return data;
  }, [assetFiles, fileTypeFilter, search]);

  /* ===== COLUMNS ===== */
  const columns: ColumnDef<IAssetFile>[] = [
    {
      accessorKey: 'code',
      header: 'Kode',
      cell: ({ row }) => (
        <div className="text-center font-medium">{row.original.asset.asset_code}</div>
      ),
    },
    {
      accessorKey: 'name',
      header: 'Name',
      cell: ({ row }) => <div className="font-medium text-black">{row.original.asset.name}</div>,
    },
    {
      accessorKey: 'description',
      header: 'Description',
      cell: ({ row }) => {
        const desc = row.original.description;
        return (
          <div className="line-clamp-2 max-w-62.5 text-sm text-black" title={desc}>
            {desc}
          </div>
        );
      },
    },
    {
      accessorKey: 'file_type',
      header: 'Jenis File',
      cell: ({ row }) => {
        const type = row.original.file_type;

        if (!type) {
          return <span className="text-black/40">-</span>;
        }

        const map: Record<string, { label: string; variant: any }> = {
          INVOICE: { label: 'INVOICE', variant: 'blue' },
          WARRANTY: { label: 'WARRANTY', variant: 'green' },
          HANDOVER_FORM: { label: 'HANDOVER', variant: 'purple' },
          PHOTO: { label: 'PHOTO', variant: 'yellow' },
          OTHER: { label: 'OTHER', variant: 'gray' },
        };

        const config = map[type] || {
          label: type,
          variant: 'gray',
        };

        return (
          <Badge variant={config.variant} size="small">
            {config.label}
          </Badge>
        );
      },
    },
    {
      accessorKey: 'file_name',
      header: 'File',
      cell: ({ row }) => {
        const fileName = row.original.file_name;
        const fileUrl = cdnUrl(row.original.file_url);

        if (!fileUrl) {
          return <span className="text-sm text-gray-400">-</span>;
        }

        return (
          <a
            href={fileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary font-medium hover:underline"
          >
            {fileName || 'Lihat File'}
          </a>
        );
      },
    },
    {
      id: 'action',
      header: 'Aksi',
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          {canEdit('ASSET_CATEGORIES') && (
            <Button size="small" variant="warning" onClick={() => handleOpenEdit(row.original)}>
              <Edit className="h-4 w-4" />
            </Button>
          )}
          {canDelete('ASSET_CATEGORIES') && (
            <Button
              size="small"
              variant="destructive"
              onClick={() => handleDelete(row.original.id, `${row.original.file_name}`)}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      ),
    },
  ];

  //HANDLE
  const handleAddSubmit = async () => {
    if (!addFormData?.asset_id) {
      alert.error('Asset wajib diisi!');
      return;
    }

    alert.confirm('Yakin ingin menambahkan file ini?', async () => {
      const payload: ICreateAssetFile = {
        ...addFormData,
      };

      const res = await createAssetFile(payload);

      if (!res) {
        alert.error('Tidak ada response dari server.');
        return;
      }

      if (res.success === false) {
        alert.error(res.message || 'Gagal menambahkan aset file.');
        return;
      }

      alert.success('File aset berhasil ditambahkan!');
      setAddFormData(null);
      setIsAddModalOpen(false);
      localStorage.removeItem('add_vehicle_form');
    });
  };

  const handleEditSubmit = async () => {
    if (!editFormData?.asset_id) {
      return alert.error('Asset wajib diisi!');
    }

    if (!initialData) {
      return alert.error('Data awal tidak tersedia.');
    }

    alert.confirm('Yakin ingin menyimpan perubahan Kategori ini?', async () => {
      try {
        const changedOnly = getChangedFields(editFormData, initialData);

        const payload: Partial<IUpdateAssetFile> = cleanPayload(changedOnly);

        if (Object.keys(payload).length === 0) {
          alert.info('Tidak ada perubahan data.');
          return;
        }

        const res = await editAssetFile(editFormData.id!, payload);
        if (!res) throw new Error('Gagal mengedit File Aset');

        alert.success('File Aset berhasil diperbarui!');
        setEditFormData(null);
        setInitialData(null);
        setIsEditModalOpen(false);
      } catch (err) {
        alert.error((err as Error).message || 'Terjadi kesalahan. Coba lagi.');
      }
    });
  };

  const handleOpenEdit = (item: IAssetFile) => {
    const mapped: IUpdateAssetFile = {
      id: item.id,
      asset_id: item.asset?.id,
      file_type: item.file_type,
      description: item.description,
      file_url: item.file_url,
      file_name: item.file_name,
    };

    setEditFormData(mapped);
    setInitialData(mapped);
    setIsEditModalOpen(true);
  };

  // ---------- HANDLE DELETE ----------
  const handleDelete = async (id: string, name: string) => {
    alert.confirm(`Yakin ingin menghapus "${name}"?`, async () => {
      const res = await deleteAssetFile(id);
      if (res.success) {
        alert.success('file aset berhasil dihapus!');
      } else {
        alert.error(res.message || 'Terjadi kesalahan saat menghapus.');
      }
    });
  };

  const isFilterActive = Boolean(fileTypeFilter);

  return (
    <div className="mx-auto max-w-6xl p-6">
      {/* HEADER */}
      <div className="mb-6">
        <div className="text-xl font-semibold text-black">Data File Aset</div>
        <div className="text-sm text-black/45">Daftar file aset terdaftar</div>
      </div>

      {/* SEARCH + FILTER ICON */}
      <div className="mb-4 flex items-center justify-between gap-3">
        {/* LEFT — SEARCH */}
        <label className="flex w-full max-w-[320px] items-center gap-2 rounded-md border border-gray-300 bg-white px-3 py-2">
          <Search className="h-4 w-4 text-gray-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name / code..."
            className="w-full bg-transparent text-sm outline-none placeholder:text-gray-500"
          />
        </label>

        {/* RIGHT — ACTIONS */}
        <div className="flex items-center gap-2">
          {/* FILTER */}
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline-general" size="small">
                <SlidersHorizontal className="mr-1 h-4 w-4" />
                Filter
              </Button>
            </PopoverTrigger>

            <PopoverContent className="w-[200px] space-y-2">
              <Select
                value={fileTypeFilter ?? 'all'}
                onValueChange={(val) => setFileTypeFilter(val === 'all' ? null : val)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua</SelectItem>
                  {fileTypeOptions.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {isFilterActive && (
                <Button
                  variant="ghost"
                  size="small"
                  onClick={() => setFileTypeFilter(null)}
                  className="w-full"
                >
                  Reset
                </Button>
              )}
            </PopoverContent>
          </Popover>

          {/* ADD BUTTON */}
          {canCreate('VEHICLE') && (
            <Button size="small" variant="black" onClick={() => setIsAddModalOpen(true)}>
              <Plus className="h-4 w-4" />
              Tambah File
            </Button>
          )}
        </div>
      </div>

      {/* TABLE */}
      <DataTable columns={columns} data={tableData} filterField="name" isRemovePagination={false} />
      <ModalForm
        open={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={handleAddSubmit}
        title="Tambah Aset File"
      >
        <AddAssetFileForm
          formData={addFormData ?? undefined}
          onChange={(data) =>
            setAddFormData((prev) => (JSON.stringify(prev) !== JSON.stringify(data) ? data : prev))
          }
        />
      </ModalForm>
      <ModalForm
        open={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSubmit={handleEditSubmit}
        title="Edit Kendaraan"
      >
        {editFormData && (
          <EditAssetFileForm
            formData={editFormData}
            onChange={(data: IUpdateAssetFile) =>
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
