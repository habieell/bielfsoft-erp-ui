'use client';

import React, { useState, useMemo } from 'react';
import { DataTable } from '@/components/custom/table/data-table';
import { Button } from '@/components/ui/button';
import { useGetAllVehicle, createVehicle, editVehicle, deleteVehicle } from '@/api/assets';
import { IVehicle, ICreateVehicle, IUpdateVehicle } from '@/types/assets';
import { ColumnDef } from '@tanstack/react-table';
import { Search, Edit, SlidersHorizontal, Eye, Trash2, Plus } from 'lucide-react';
import { DataCardGrid } from '@/components/ui/data-card-view';
import ModalForm from '@/components/ui/modal-form';
import AddVehicleForm from '../forms/AddVehicle';
import EditVehicleForm from '../forms/EditVehicle';
import ViewVehicle from '../forms/ViewVehicle';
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

export default function AdminSection() {
  const alert = useAlert();
  /* ===== STATE ===== */
  const [search, setSearch] = useState('');
  const [companyId, setCompanyId] = useState<string | null>(null);
  const [officeId, setOfficeId] = useState<string | null>(null);
  const { canCreate, canEdit, canDelete } = usePermission();
  const { vehicle } = useGetAllVehicle();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);

  const [addFormData, setAddFormData] = useState<ICreateVehicle | null>(null);
  const [editFormData, setEditFormData] = useState<IUpdateVehicle | null>(null);
  const [viewFormData, setViewFormData] = useState<IVehicle | null>(null);

  const [initialData, setInitialData] = useState<IUpdateVehicle | null>(null);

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
    vehicle.forEach((v) => {
      if (v.company) map.set(v.company.id, v.company);
    });
    return Array.from(map.values());
  }, [vehicle]);

  const officeOptions = useMemo(() => {
    if (!companyId) return [];
    const map = new Map<string, { id: string; name: string }>();
    vehicle
      .filter((v) => v.company?.id === companyId)
      .forEach((v) => {
        if (v.office) map.set(v.office.id, v.office);
      });
    return Array.from(map.values());
  }, [vehicle, companyId]);

  /* ===== FILTERED DATA ===== */
  const tableData = useMemo(() => {
    let data = vehicle;

    if (companyId) {
      data = data.filter((v) => v.company?.id === companyId);
    }
    if (officeId) {
      data = data.filter((v) => v.office?.id === officeId);
    }
    const q = search.trim().toLowerCase();
    if (q) {
      data = data.filter((v) => `${v.brand} ${v.plate_number}`.toLowerCase().includes(q));
    }

    return data;
  }, [vehicle, companyId, officeId, search]);

  /* ===== COLUMNS ===== */
  const columns: ColumnDef<IVehicle>[] = [
    {
      accessorKey: 'brand',
      header: 'Brand',
      cell: ({ row }) => <div className="font-medium text-black">{row.original.brand}</div>,
    },
    {
      accessorKey: 'model',
      header: 'Model',
      cell: ({ row }) => <div className="text-sm text-black/60">{row.original.model}</div>,
    },
    {
      accessorKey: 'plate_number',
      header: 'Plat Nomor',
      cell: ({ row }) => <div className="text-sm text-black/60">{row.original.plate_number}</div>,
    },
    {
      accessorKey: 'manufacture_year',
      header: 'Tahun',
      cell: ({ row }) => (
        <div className="font-medium text-black">{row.original.manufacture_year}</div>
      ),
    },
    {
      id: 'action',
      header: 'Aksi',
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <Button
            size="small"
            variant="ghost"
            onClick={() => {
              setViewFormData(row.original);
              setIsViewModalOpen(true);
            }}
          >
            <Eye className="h-4 w-4" />
          </Button>
          {canEdit('VEHICLE') && (
            <Button size="small" variant="warning" onClick={() => handleOpenEdit(row.original)}>
              <Edit className="h-4 w-4" />
            </Button>
          )}
          {canDelete('VEHICLE') && (
            <Button
              size="small"
              variant="destructive"
              onClick={() =>
                handleDelete(
                  row.original.id,
                  `${row.original.brand} ${row.original.model} (${row.original.plate_number})`
                )
              }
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
    if (!addFormData?.brand) {
      alert.error('Nama Tipe Request wajib diisi!');
      return;
    }

    alert.confirm('Yakin ingin menambahkan kendaraan ini?', async () => {
      const payload: ICreateVehicle = {
        ...addFormData,
        manufacture_year: Number(addFormData.manufacture_year),
        active: true,
      };

      const res = await createVehicle(payload);

      if (!res) {
        alert.error('Tidak ada response dari server.');
        return;
      }

      if (res.success === false) {
        alert.error(res.message || 'Gagal menambahkan kendaran.');
        return;
      }

      alert.success('Kendaraan berhasil ditambahkan!');
      setAddFormData(null);
      setIsAddModalOpen(false);
      localStorage.removeItem('add_vehicle_form');
    });
  };

  const handleEditSubmit = async () => {
    if (!editFormData?.brand) {
      return alert.error('brand wajib diisi!');
    }

    if (!initialData) {
      return alert.error('Data awal tidak tersedia.');
    }

    alert.confirm('Yakin ingin menyimpan perubahan Kendaraan ini?', async () => {
      try {
        const changedOnly = getChangedFields(editFormData, initialData);

        const payload: Partial<IUpdateVehicle> = cleanPayload(changedOnly);

        if (Object.keys(payload).length === 0) {
          alert.info('Tidak ada perubahan data.');
          return;
        }

        const res = await editVehicle(editFormData.id!, payload);
        if (!res) throw new Error('Gagal mengedit Kendaraan');

        alert.success('Kendaraan berhasil diperbarui!');
        setEditFormData(null);
        setInitialData(null);
        setIsEditModalOpen(false);
      } catch (err) {
        alert.error((err as Error).message || 'Terjadi kesalahan. Coba lagi.');
      }
    });
  };

  const handleOpenEdit = (vehicle: IVehicle) => {
    const mapped: IUpdateVehicle = {
      id: vehicle.id,
      company_id: vehicle.company?.id ?? '',
      office_id: vehicle.office?.id ?? '',
      brand: vehicle.brand,
      model: vehicle.model,
      plate_number: vehicle.plate_number,
      manufacture_year: vehicle.manufacture_year,
      color: vehicle.color,
      active: vehicle.active,
    };

    setEditFormData(mapped);
    setInitialData(mapped);
    setIsEditModalOpen(true);
  };

  // ---------- HANDLE DELETE ----------
  const handleDelete = async (id: string, name: string) => {
    alert.confirm(`Yakin ingin menghapus "${name}"?`, async () => {
      const res = await deleteVehicle(id);
      if (res.success) {
        alert.success('kendaraan berhasil dihapus!');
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
        <div className="text-xl font-semibold text-black">Data Kendaraan</div>
        <div className="text-sm text-black/45">Daftar kendaraan terdaftar</div>
      </div>

      {/* SEARCH + FILTER ICON */}
      <div className="mb-4 flex items-center justify-between gap-3">
        {/* LEFT — SEARCH */}
        <label className="flex w-full max-w-[320px] items-center gap-2 rounded-md border border-gray-300 bg-white px-3 py-2">
          <Search className="h-4 w-4 text-gray-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search brand / plat nomor"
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
              Tambah Vehicle
            </Button>
          )}
        </div>
      </div>

      {/* TABLE */}
      <DataTable
        columns={columns}
        data={tableData}
        filterField="brand"
        isRemovePagination={false}
        /* ===== VIEW OPTION ===== */
        enableViewSwitch
        defaultView="table"
        renderCard={(data) => (
          <DataCardGrid
            data={data}
            getTitle={(item) => item.brand}
            getSubtitle={(item) => item.plate_number}
            getDescription={(item) => `${item.model} • ${item.manufacture_year}`}
            getBadge={(item) => ({
              label: item.active ? 'Active' : 'Inactive',
              color: item.active ? 'green' : 'red',
            })}
            toDetail={(id) => `/assets/vehicle/${id}`}
          />
        )}
      />
      <ModalForm
        open={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={handleAddSubmit}
        title="Tambah Kendaraan"
      >
        <AddVehicleForm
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
          <EditVehicleForm
            formData={editFormData}
            onChange={(data: IUpdateVehicle) =>
              setEditFormData((prev) =>
                JSON.stringify(prev) !== JSON.stringify(data) ? data : prev
              )
            }
          />
        )}
      </ModalForm>

      <ModalForm
        open={isViewModalOpen}
        onClose={() => setIsViewModalOpen(false)}
        title="Detail Kendaraan"
      >
        {viewFormData && <ViewVehicle data={viewFormData} />}
      </ModalForm>
    </div>
  );
}
