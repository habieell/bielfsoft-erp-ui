'use client';

import React, { useState, useMemo } from 'react';
import { DataTable } from '@/components/custom/table/data-table';
import { Button } from '@/components/ui/button';
import { ColumnDef } from '@tanstack/react-table';
import { Search, SlidersHorizontal, Plus, MoreVertical } from 'lucide-react';
import { useAlert } from '@/components/providers/alert-dialog-global';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { usePermission } from '@/auth/permission/use-permission';
import { Badge } from '@/components/ui/badge';
import ModalForm from '@/components/ui/modal-form';
import {
  useGetAllAssignment,
  editAssignment,
  deleteAssignment,
  createAssignment,
  returnAssignment,
} from '@/api/assets';
import {
  IAssignment,
  ICreateAssignment,
  IUpdateAssignment,
  IReturnAssignment,
} from '@/types/assets';
import AddAssignmentForm from '../forms/AddAssignment';
import EditAssignmentForm from '../forms/EditAssignment';
import ReturnAssignmentForm from '../forms/ReturnAssignment';

export default function AdminSection() {
  const alert = useAlert();

  /* ===== STATE ===== */
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string | null>(null);

  const { canEdit, canDelete, canCreate, canView } = usePermission();
  const { assignments } = useGetAllAssignment();

  const [editFormData, setEditFormData] = useState<IUpdateAssignment | null>(null);
  const [initialData, setInitialData] = useState<IUpdateAssignment | null>(null);
  const [addFormData, setAddFormData] = useState<ICreateAssignment | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [addMode, setAddMode] = useState<'USER' | 'PLACE' | null>(null);

  const [returnFormData, setReturnFormData] = useState<IReturnAssignment | null>(null);
  const [isReturnModalOpen, setIsReturnModalOpen] = useState(false);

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

  /* ===== FILTERED DATA ===== */
  const tableData = useMemo(() => {
    let data = assignments;

    // FILTER STATUS
    if (statusFilter) {
      data = data.filter((v) => v.status === statusFilter);
    }

    // SEARCH BY ASSET NAME
    const q = search.trim().toLowerCase();
    if (q) {
      data = data.filter((v) => v.asset?.name?.toLowerCase().includes(q));
    }

    return data;
  }, [assignments, statusFilter, search]);

  /* ===== COLUMNS ===== */
  const columns: ColumnDef<IAssignment>[] = [
    {
      header: 'No',
      cell: ({ row }) => <div className="text-center font-medium">{row.index + 1}</div>,
    },
    {
      header: 'Asset',
      cell: ({ row }) => <div className="font-medium">{row.original.asset?.name ?? '-'}</div>,
    },
    {
      header: 'Pemegang Aset',
      cell: ({ row }) => <div>{row.original.assignee_user?.first_name ?? '-'}</div>,
    },
    {
      header: 'Lokasi Aset',
      cell: ({ row }) => <div>{row.original.assigned_place ?? '-'}</div>,
    },
    {
      header: 'Jumlah',
      cell: ({ row }) => <div>{row.original.quantity}</div>,
    },
    {
      header: 'Status',
      cell: ({ row }) => {
        const status = row.original.status;

        const colorMap: Record<string, any> = {
          ACTIVE: 'green',
          RETURNED: 'blue',
          OVERDUE: 'red',
        };

        return <Badge variant={colorMap[status] || 'secondary'}>{status}</Badge>;
      },
    },
    {
      id: 'action',
      header: 'Aksi',
      cell: ({ row }) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="rounded-md p-2 hover:bg-gray-100">
              <MoreVertical className="h-4 w-4" />
            </button>
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" className="w-[180px]">
            {canEdit('ASSET_ASSIGNMENT') && (
              <DropdownMenuItem onClick={() => handleOpenEdit(row.original)}>Edit</DropdownMenuItem>
            )}

            {canEdit('ASSET_ASSIGNMENT') && (
              <DropdownMenuItem onClick={() => handleOpenReturn(row.original)}>
                Return
              </DropdownMenuItem>
            )}

            {canDelete('ASSET_ASSIGNMENT') && (
              <DropdownMenuItem
                onClick={() => handleDelete(row.original.id, row.original.asset?.name ?? '')}
                className="text-red-600 focus:text-red-600"
              >
                Delete
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];

  /* ===== EDIT ===== */
  const handleOpenEdit = (data: IAssignment) => {
    const mapped: IUpdateAssignment = {
      id: data.id,
      asset_id: data.asset?.id,
      assignee_user_id: data.assignee_user?.id,
      assigned_place: data.assigned_place,
      assigned_date: data.assigned_date ? data.assigned_date.split('T')[0] : '',

      expected_return_date: data.expected_return_date
        ? data.expected_return_date.split('T')[0]
        : undefined,
      quantity: data.quantity,
      condition_on_assign: data.condition_on_assign,
      notes: data.notes,
    };

    setEditFormData(mapped);
    setInitialData(mapped);
    setIsEditModalOpen(true);
  };

  const handleOpenReturn = (data: IAssignment) => {
    const mapped: IReturnAssignment = {
      id: data.id,
      returned_date: '',
      condition_on_return: 'GOOD',
      notes: '',
    };

    setReturnFormData(mapped);
    setIsReturnModalOpen(true);
  };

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
        alert.error(res.message || 'Gagal menambahkan kendaran.');
        return;
      }

      alert.success('Assignment berhasil ditambahkan!');
      setAddFormData(null);
      setIsAddModalOpen(false);
      localStorage.removeItem('add_assignment_form');
    });
  };

  const handleEditSubmit = async () => {
    if (!editFormData?.asset_id) {
      return alert.error('Asset wajib diisi!');
    }
    if (!initialData) {
      return alert.error('Data awal tidak tersedia.');
    }
    alert.confirm('Yakin ingin menyimpan perubahan Assignment ini?', async () => {
      try {
        const changedOnly = getChangedFields(editFormData, initialData);

        const payload: Partial<IUpdateAssignment> = cleanPayload(changedOnly);

        if (Object.keys(payload).length === 0) {
          alert.info('Tidak ada perubahan data.');
          return;
        }
        const res = await editAssignment(editFormData.id!, payload);
        if (!res) throw new Error('Gagal mengedit Assignment');

        alert.success('Assignment berhasil diperbarui!');
        setEditFormData(null);
        setInitialData(null);
        setIsEditModalOpen(false);
      } catch (err) {
        alert.error((err as Error).message || 'Terjadi kesalahan. Coba lagi.');
      }
    });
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

        alert.success('Aset berhasil dikembalikan!');
        setReturnFormData(null);
        setIsReturnModalOpen(false);
        localStorage.removeItem('return_assignment_form');
      } catch (err) {
        alert.error((err as Error).message);
      }
    });
  };

  /* ===== DELETE ===== */
  const handleDelete = async (id: string, name: string) => {
    alert.confirm(`Hapus ${name}?`, async () => {
      const res = await deleteAssignment(id);
      if (res.success) {
        alert.success('Berhasil dihapus');
      } else {
        alert.error(res.message);
      }
    });
  };

  const isFilterActive = Boolean(statusFilter);

  return (
    <div className="mx-auto max-w-6xl p-6">
      <div className="mb-4 flex items-start justify-between">
        {/* TITLE + SUBTITLE */}
        <div>
          <div className="text-xl font-semibold">Assignment Aset</div>
          <div className="text-sm text-gray-500">Kelola peminjaman aset ke user atau lokasi</div>
        </div>

        {/* CREATE BUTTON */}
        {canView('ASSET_ASSIGNMENT') && (
          <DropdownMenu>
            <DropdownMenuTrigger className="inline-flex items-center rounded-md bg-black px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
              <Plus className="mr-2 h-4 w-4" />
              New Assignment
            </DropdownMenuTrigger>

            <DropdownMenuContent sideOffset={6} className="min-w-[200px]">
              {canCreate('ASSET_ASSIGNMENT') && (
                <>
                  <DropdownMenuItem
                    onClick={() => {
                      setAddMode('USER');
                      setIsAddModalOpen(true);
                    }}
                  >
                    Tambah Pemegang Aset
                  </DropdownMenuItem>

                  <DropdownMenuItem
                    onClick={() => {
                      setAddMode('PLACE');
                      setIsAddModalOpen(true);
                    }}
                  >
                    Tambah Lokasi Aset
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      {/* TOOL ROW (SEARCH + FILTER) */}
      <div className="mb-6 flex items-center justify-between">
        {/* SEARCH */}
        <div className="flex w-[300px] items-center gap-2 rounded-md border px-3 py-2">
          <Search className="h-4 w-4" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search asset..."
            className="w-full text-sm outline-none"
          />
        </div>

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
              value={statusFilter ?? 'all'}
              onValueChange={(val) => setStatusFilter(val === 'all' ? null : val)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua</SelectItem>
                <SelectItem value="ACTIVE">Active</SelectItem>
                <SelectItem value="RETURNED">Returned</SelectItem>
                <SelectItem value="OVERDUE">Overdue</SelectItem>
              </SelectContent>
            </Select>

            {isFilterActive && (
              <Button
                variant="ghost"
                size="small"
                onClick={() => setStatusFilter(null)}
                className="w-full"
              >
                Reset
              </Button>
            )}
          </PopoverContent>
        </Popover>
      </div>

      {/* TABLE */}
      <DataTable columns={columns} data={tableData} filterField="name" isRemovePagination={false} />
      <ModalForm
        open={isAddModalOpen}
        onClose={() => {
          setIsAddModalOpen(false);
          setAddMode(null);
        }}
        onSubmit={handleAddSubmit}
        title="Tambah Assignment"
      >
        <AddAssignmentForm
          formData={addFormData ?? undefined}
          mode={addMode ?? 'USER'} // 🔥 penting
          onChange={(data) =>
            setAddFormData((prev) => (JSON.stringify(prev) !== JSON.stringify(data) ? data : prev))
          }
        />
      </ModalForm>
      <ModalForm
        open={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSubmit={handleEditSubmit}
        title="Edit Assignment"
      >
        {editFormData && (
          <EditAssignmentForm
            formData={editFormData}
            onChange={(data: IUpdateAssignment) =>
              setEditFormData((prev) =>
                JSON.stringify(prev) !== JSON.stringify(data) ? data : prev
              )
            }
          />
        )}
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
            onChange={(data: Partial<IReturnAssignment>) =>
              setReturnFormData((prev) =>
                JSON.stringify(prev) !== JSON.stringify(data) ? (data as IReturnAssignment) : prev
              )
            }
          />
        )}
      </ModalForm>
    </div>
  );
}
