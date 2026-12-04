'use client';

import React, { useState, useMemo } from 'react';
import { DataTable } from '@/components/custom/table/data-table';
import { Button } from '@/components/ui/button';
import { ColumnDef } from '@tanstack/react-table';
import { Search, Edit, SlidersHorizontal, Trash2, Plus } from 'lucide-react';
import ModalForm from '@/components/ui/modal-form';
import AddAssetCategoryForm from '../forms/AddAssetCategory';
import EditAssetCategoryForm from '../forms/EditAssetCategory';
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

import {
  useGetAllCategories,
  createCategories,
  editCategories,
  deleteCategories,
} from '@/api/assets';
import { ICategories, ICreateCategories, IUpdateCategories } from '@/types/assets';

export default function AdminSection() {
  const alert = useAlert();
  /* ===== STATE ===== */
  const [search, setSearch] = useState('');
  const [companyId, setCompanyId] = useState<string | null>(null);
  const [officeId, setOfficeId] = useState<string | null>(null);
  const { canCreate, canEdit, canDelete } = usePermission();
  const { categories } = useGetAllCategories();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const [addFormData, setAddFormData] = useState<ICreateCategories | null>(null);
  const [editFormData, setEditFormData] = useState<IUpdateCategories | null>(null);

  const [initialData, setInitialData] = useState<IUpdateCategories | null>(null);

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
  const companyOptions = useMemo(() => {
    const map = new Map<string, { id: string; name: string }>();
    categories.forEach((v) => {
      if (v.company) map.set(v.company.id, v.company);
    });
    return Array.from(map.values());
  }, [categories]);

  const officeOptions = useMemo(() => {
    if (!companyId) return [];
    const map = new Map<string, { id: string; name: string }>();
    categories
      .filter((v) => v.company?.id === companyId)
      .forEach((v) => {
        if (v.office) map.set(v.office.id, v.office);
      });
    return Array.from(map.values());
  }, [categories, companyId]);

  /* ===== FILTERED DATA ===== */
  const tableData = useMemo(() => {
    let data = categories;

    if (companyId) {
      data = data.filter((v) => v.company?.id === companyId);
    }
    if (officeId) {
      data = data.filter((v) => v.office?.id === officeId);
    }
    const q = search.trim().toLowerCase();
    if (q) {
      data = data.filter((v) => `${v.name}`.toLowerCase().includes(q));
    }

    return data;
  }, [categories, companyId, officeId, search]);

  /* ===== COLUMNS ===== */
  const columns: ColumnDef<ICategories>[] = [
    {
      accessorKey: 'no',
      header: 'No',
      cell: ({ row }) => <div className="text-center font-medium">{row.index + 1}</div>,
    },
    {
      accessorKey: 'name',
      header: 'Name',
      cell: ({ row }) => <div className="font-medium text-black">{row.original.name}</div>,
    },
    {
      accessorKey: 'description',
      header: 'Description',
      cell: ({ row }) => <div className="font-medium text-black">{row.original.description}</div>,
    },
    {
      accessorKey: 'company',
      header: 'Perusahaan',
      cell: ({ row }) => <div className="font-medium text-black">{row.original.company?.name}</div>,
    },
    {
      accessorKey: 'office',
      header: 'Kantor',
      cell: ({ row }) => <div className="font-medium text-black">{row.original.office?.name}</div>,
    },
    {
      accessorKey: 'is_active',
      header: 'Status',
      cell: ({ row }) => {
        const isActive = row.original.is_active;

        if (isActive === null || isActive === undefined) {
          return <span className="text-black/40">-</span>;
        }

        return (
          <Badge variant={isActive ? 'green' : 'red'} size="small">
            {isActive ? 'ACTIVE' : 'INACTIVE'}
          </Badge>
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
              onClick={() => handleDelete(row.original.id, `${row.original.name}`)}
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
    if (!addFormData?.name) {
      alert.error('Nama Kategori wajib diisi!');
      return;
    }

    alert.confirm('Yakin ingin menambahkan kategori ini?', async () => {
      const payload: ICreateCategories = {
        ...addFormData,
        is_active: true,
      };

      const res = await createCategories(payload);

      if (!res) {
        alert.error('Tidak ada response dari server.');
        return;
      }

      if (res.success === false) {
        alert.error(res.message || 'Gagal menambahkan kategori.');
        return;
      }

      alert.success('Kategori berhasil ditambahkan!');
      setAddFormData(null);
      setIsAddModalOpen(false);
      localStorage.removeItem('add_asset_category_form');
    });
  };

  const handleEditSubmit = async () => {
    if (!editFormData?.name) {
      return alert.error('brand wajib diisi!');
    }

    if (!initialData) {
      return alert.error('Data awal tidak tersedia.');
    }

    alert.confirm('Yakin ingin menyimpan perubahan Kategori ini?', async () => {
      try {
        const changedOnly = getChangedFields(editFormData, initialData);

        const payload: Partial<IUpdateCategories> = cleanPayload(changedOnly);

        if (Object.keys(payload).length === 0) {
          alert.info('Tidak ada perubahan data.');
          return;
        }

        const res = await editCategories(editFormData.id!, payload);
        if (!res) throw new Error('Gagal mengedit Kategori');

        alert.success('Kategori berhasil diperbarui!');
        setEditFormData(null);
        setInitialData(null);
        setIsEditModalOpen(false);
      } catch (err) {
        alert.error((err as Error).message || 'Terjadi kesalahan. Coba lagi.');
      }
    });
  };

  const handleOpenEdit = (category: ICategories) => {
    const mapped: IUpdateCategories = {
      id: category.id,
      name: category.name,
      description: category.description,
      company_id: category.company?.id,
      office_id: category.office?.id,
      is_active: category.is_active,
    };

    setEditFormData(mapped);
    setInitialData(mapped);
    setIsEditModalOpen(true);
  };

  // ---------- HANDLE DELETE ----------
  const handleDelete = async (id: string, name: string) => {
    alert.confirm(`Yakin ingin menghapus "${name}"?`, async () => {
      const res = await deleteCategories(id);
      if ((res.status = 200)) {
        alert.success('kategori berhasil dihapus!');
      } else {
        alert.error(res.message || 'Terjadi kesalahan saat menghapus.');
      }
    });
  };

  const isFilterActive = Boolean(companyId || officeId);

  return (
    <div className="mx-auto max-w-6xl p-6">
      {/* HEADER */}
      <div className="mb-6">
        <div className="text-xl font-semibold text-black">Data kategori Aset</div>
        <div className="text-sm text-black/45">Daftar kategori aset terdaftar</div>
      </div>

      {/* SEARCH + FILTER ICON */}
      <div className="mb-4 flex items-center justify-between gap-3">
        {/* LEFT — SEARCH */}
        <label className="flex w-full max-w-[320px] items-center gap-2 rounded-md border border-gray-300 bg-white px-3 py-2">
          <Search className="h-4 w-4 text-gray-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name..."
            className="w-full bg-transparent text-sm outline-none placeholder:text-gray-500"
          />
        </label>

        {/* RIGHT — ACTIONS */}
        <div className="flex items-center gap-2">
          {/* FILTER */}
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline-general" size="small" className="relative">
                <SlidersHorizontal className="mr-1 h-4 w-4" />
                Filter
                {isFilterActive && (
                  <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-blue-600" />
                )}
              </Button>
            </PopoverTrigger>

            <PopoverContent align="end" className="w-[260px] space-y-3">
              <div className="text-sm font-medium">Filter</div>

              {/* COMPANY */}
              <Select
                value={companyId ?? 'all'}
                onValueChange={(val) => {
                  if (val === 'all') {
                    setCompanyId(null);
                    setOfficeId(null);
                  } else {
                    setCompanyId(val);
                    setOfficeId(null);
                  }
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Company" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Company</SelectItem>
                  {companyOptions.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* OFFICE */}
              <Select
                value={officeId ?? 'all'}
                onValueChange={(val) => setOfficeId(val === 'all' ? null : val)}
                disabled={!companyId}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Office" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Office</SelectItem>
                  {officeOptions.map((o) => (
                    <SelectItem key={o.id} value={o.id}>
                      {o.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* RESET */}
              {isFilterActive && (
                <Button
                  variant="ghost"
                  size="small"
                  className="w-full"
                  onClick={() => {
                    setCompanyId(null);
                    setOfficeId(null);
                  }}
                >
                  Reset Filter
                </Button>
              )}
            </PopoverContent>
          </Popover>

          {/* ADD BUTTON */}
          {canCreate('VEHICLE') && (
            <Button size="small" variant="black" onClick={() => setIsAddModalOpen(true)}>
              <Plus className="h-4 w-4" />
              Tambah Kategori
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
        title="Tambah Kendaraan"
      >
        <AddAssetCategoryForm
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
          <EditAssetCategoryForm
            formData={editFormData}
            onChange={(data: IUpdateCategories) =>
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
