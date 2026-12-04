'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ColumnDef } from '@tanstack/react-table';
import { Search, Edit, Eye, Trash2, Plus } from 'lucide-react';
import { paths } from '@/routes/paths';
import { DataTable } from '@/components/custom/table/data-table';
import { Button } from '@/components/ui/button';
import { useAlert } from '@/components/providers/alert-dialog-global';
import { DataCardGrid } from '@/components/ui/data-card-view';
import {
  useGetAllContractComponentTypePrimary,
  editComponentType,
  deleteComponentType,
} from '@/api/contract';
import { IContractComponentType, IContractComponentTypeForm } from '@/types/contract';
import Link from 'next/link';
import ModalForm from '@/components/ui/modal-form';
import ContractComponentTypeDetailCard from '../forms/ViewContractComponentType';
import EditContractComponentType from '../forms/EditContractComponentType';
import { usePermission } from '@/auth/permission/use-permission';

/* =========================
   PAGE
   ========================= */

export default function ContractComponentTypePage() {
  const alert = useAlert();
  const router = useRouter();
  const { canCreate, canDelete, canEdit } = usePermission();
  /* ===== STATE ===== */
  const [search, setSearch] = useState('');

  const { contractComponentType = [] } = useGetAllContractComponentTypePrimary();

  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [viewFormData, setViewFormData] = useState<IContractComponentType | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const [editFormData, setEditFormData] = useState<IContractComponentTypeForm | null>(null);

  const [initialData, setInitialData] = useState<IContractComponentTypeForm | null>(null);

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

  const handleOpenEdit = (component: IContractComponentType) => {
    const mapped: IContractComponentTypeForm = {
      id: component.id,
      code: component.code,
      name: component.name,
      group_code: component.group_code,
      display_group: component.display_group,
      display_order: component.display_order,
      calc_basis: component.calc_basis,
      is_addition: component.is_addition,
      taxable: component.taxable,
      is_active: component.is_active,
      default_amount: component.default_amount,
      currency_code: component.currency_code,
      note: component.note,
    };

    setEditFormData(mapped);
    setInitialData(mapped);
    setIsEditModalOpen(true);
  };

  /* =========================
     FILTERED DATA
     ========================= */
  const tableData = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return contractComponentType;

    return contractComponentType.filter((item) =>
      `${item.code} ${item.name}`.toLowerCase().includes(q)
    );
  }, [contractComponentType, search]);

  /* =========================
     COLUMNS
     ========================= */
  const columns: ColumnDef<IContractComponentType>[] = [
    {
      accessorKey: 'code',
      header: 'Code',
      cell: ({ row }) => <div className="font-medium text-black">{row.original.code}</div>,
    },
    {
      accessorKey: 'name',
      header: 'Component Name',
      cell: ({ row }) => <div className="text-sm text-black/70">{row.original.name}</div>,
    },
    {
      accessorKey: 'display_group',
      header: 'Group',
      cell: ({ row }) => <span className="text-sm">{row.original.display_group}</span>,
    },
    {
      accessorKey: 'calc_basis',
      header: 'Calculation',
      cell: ({ row }) => <span className="text-sm text-black/60">{row.original.calc_basis}</span>,
    },
    {
      id: 'addition',
      header: 'Type',
      cell: ({ row }) => (
        <span
          className={`text-xs font-medium ${
            row.original.is_addition ? 'text-green-600' : 'text-red-600'
          }`}
        >
          {row.original.is_addition ? 'Addition' : 'Deduction'}
        </span>
      ),
    },
    {
      id: 'taxable',
      header: 'Tax',
      cell: ({ row }) => (
        <span className="text-xs">{row.original.taxable ? 'Taxable' : 'Non-Tax'}</span>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      cell: ({ row }) => (
        <span
          className={`text-xs font-medium ${
            row.original.is_active ? 'text-green-600' : 'text-gray-400'
          }`}
        >
          {row.original.is_active ? 'Active' : 'Inactive'}
        </span>
      ),
    },
    {
      id: 'action',
      header: 'Action',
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
          {canEdit('CONTRACT_COMPONENT_TYPE') && (
            <Button size="small" variant="warning" onClick={() => handleOpenEdit(row.original)}>
              <Edit className="h-4 w-4" />
            </Button>
          )}
          {canDelete('CONTRACT_COMPONENT_TYPE') && (
            <Button
              size="small"
              variant="destructive"
              onClick={() => handleDelete(row.original.id, row.original.name)}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      ),
    },
  ];

  /* =========================
     HANDLER
     ========================= */

  const handleEditSubmit = async () => {
    if (!editFormData?.code || !editFormData?.name) {
      return alert.error('Kode dan Nama Komponen wajib diisi!');
    }

    if (!initialData || !editFormData?.id) {
      return alert.error('Data awal tidak tersedia.');
    }

    alert.confirm('Yakin ingin menyimpan perubahan komponen ini?', async () => {
      try {
        const changedOnly = getChangedFields(editFormData, initialData);

        const payload: Partial<IContractComponentTypeForm> = cleanPayload(changedOnly);

        if (Object.keys(payload).length === 0) {
          alert.info('Tidak ada perubahan data.');
          return;
        }

        const res = await editComponentType(editFormData.id, payload);
        if (!res || res.success === false) {
          throw new Error(res?.message || 'Gagal memperbarui komponen');
        }

        alert.success('Komponen kontrak berhasil diperbarui!');
        setEditFormData(null);
        setInitialData(null);
        setIsEditModalOpen(false);
      } catch (err) {
        alert.error((err as Error).message || 'Terjadi kesalahan. Silakan coba lagi.');
      }
    });
  };

  const handleDelete = async (id: string, name: string) => {
    alert.confirm(`Yakin ingin menghapus "${name}"?`, async () => {
      await deleteComponentType(id);
      alert.success('Component berhasil dihapus');
    });
  };

  /* =========================
     RENDER
     ========================= */
  return (
    <div className="mx-auto max-w-6xl p-6">
      {/* HEADER */}
      <Button
        size="small"
        variant="outline-general"
        onClick={() => router.push(`${paths.karyawan.kontrak.root}`)}
        className="mb-2"
      >
        ← Kembali
      </Button>
      <div className="mb-6">
        <div className="text-xl font-semibold">Contract Component Type</div>
        <div className="text-sm text-black/50">Daftar komponen perhitungan kontrak & payroll</div>
      </div>

      {/* SEARCH + ACTION */}
      <div className="mb-4 flex items-center justify-between gap-3">
        <label className="flex w-full max-w-[320px] items-center gap-2 rounded-md border px-3 py-2">
          <Search className="h-4 w-4 text-gray-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search code / component name"
            className="w-full bg-transparent text-sm outline-none"
          />
        </label>
        {canCreate('CONTRACT_COMPONENT_TYPE') && (
          <Link href={paths.karyawan.kontrak.ContractComponentType.create}>
            <Button size="small" variant="black">
              <Plus className="mr-1 h-4 w-4" />
              Add Component
            </Button>
          </Link>
        )}
      </div>

      {/* TABLE */}
      <DataTable
        columns={columns}
        data={tableData}
        filterField="code"
        isRemovePagination={false}
        /* ===== VIEW OPTION ===== */
        enableViewSwitch
        defaultView="table"
        renderCard={(data) => (
          <DataCardGrid
            data={data}
            getTitle={(item) => item.name}
            getSubtitle={(item) => item.code}
            getDescription={(item) => `${item.display_group} • ${item.calc_basis}`}
            getBadge={(item) => ({
              label: item.is_active ? 'Active' : 'Inactive',
              color: item.is_active ? 'green' : 'gray',
            })}
            toDetail={(id) => `/contract/component-type/${id}`}
          />
        )}
      />
      <ModalForm
        open={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSubmit={handleEditSubmit}
        title="Edit Komponen"
      >
        {editFormData && (
          <EditContractComponentType
            formData={editFormData}
            onChange={(data: IContractComponentTypeForm) =>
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
        title="Detail Komponen"
      >
        {viewFormData && <ContractComponentTypeDetailCard data={viewFormData} />}
      </ModalForm>
    </div>
  );
}
