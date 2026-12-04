'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Search, Download, User, Upload, Trash2, PowerOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/custom/table/data-table';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu';
import { usePermission } from '@/auth/permission/use-permission';
import { paths } from '@/routes/paths';
import { ColumnDef } from '@tanstack/react-table';
import { useGetAllUsersMin, deleteUser, changeStatus } from '@/api/employee';
import { useAlert } from '@/components/providers/alert-dialog-global';
import {
  useGetAllCompany,
  useGetAllOffice,
  useGetAllDepartments,
  useGetAllPosition,
} from '@/api/company';
import { useRouter } from 'next/navigation';
import { downloadUsersExcel } from './fitur/userDownload';
import UploadUserModal from './UploadUserModal';
import PusatDataSkeleton from '@/features/karyawan/pages/pusat-data/components/PusatDataSkeleton';

/* ================= TYPES ================= */

type FilterState = {
  q: string;
  isActive: '' | 'active' | 'inactive';
  companyId: string;
  officeId: string;
  departmentId: string;
  jabatan: string;
};

const initialFilter: FilterState = {
  q: '',
  isActive: '',
  companyId: '',
  officeId: '',
  departmentId: '',
  jabatan: '',
};

/* ================= PAGE ================= */

export default function AdminSectionPusatData() {
  const [f, setF] = useState<FilterState>(initialFilter);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);

  const { canCreate, canDelete, canView } = usePermission();
  const router = useRouter();
  const alert = useAlert();

  /* ================= MASTER DATA ================= */
  const { company: companies } = useGetAllCompany();
  const { office: offices } = useGetAllOffice(f.companyId || undefined);
  const { departments } = useGetAllDepartments(f.officeId || undefined);
  const { position: positions } = useGetAllPosition(f.departmentId || undefined);

  /* ================= USERS ================= */
  const { user, userLoading, userError } = useGetAllUsersMin();

  /* ================= FILTER LOGIC ================= */
  const filteredUsers = useMemo(() => {
    if (!user) return [];

    const q = (f.q || '').toLowerCase();

    return user.filter((u) => {
      /* SEARCH */
      if (q) {
        const fullName = `${u.first_name ?? ''} ${u.last_name ?? ''}`.toLowerCase();

        if (!fullName.includes(q) && !u.nip?.toLowerCase().includes(q)) {
          return false;
        }
      }

      /* STATUS */
      if (f.isActive) {
        const active = u.auth?.is_active ? 'active' : 'inactive';
        if (active !== f.isActive) return false;
      }

      /* MASTER FILTER */
      if (f.companyId && u.company?.id !== f.companyId) return false;
      if (f.officeId && u.office?.id !== f.officeId) return false;
      if (f.departmentId && u.department?.id !== f.departmentId) return false;
      if (f.jabatan && u.position?.id !== f.jabatan) return false;

      return true;
    });
  }, [user, f]);

  // ---------- HANDLE DELETE ----------
  const handleDelete = async (id: string, name: string) => {
    alert.confirm(`Yakin ingin menghapus "${name}"?`, async () => {
      const res = await deleteUser(id);
      if (res.status === 200) {
        alert.success('user berhasil dihapus!');
      } else {
        alert.error(res.message || 'Terjadi kesalahan saat menghapus.');
      }
    });
  };

  // ---------- HANDLE NONAKTIFKAN ----------
  const handleNonaktif = async (authId: string, name: string) => {
    alert.confirm(`Yakin ingin menonaktifkan "${name}"?`, async () => {
      try {
        const res = await changeStatus(authId, false);

        if (res.status === 200) {
          alert.success('User berhasil dinonaktifkan!');
        } else {
          alert.error(res.message || 'Terjadi kesalahan.');
        }
      } catch {
        alert.error('Terjadi kesalahan saat menonaktifkan user.');
      }
    });
  };

  const columns: ColumnDef<any>[] = [
    {
      id: 'no',
      header: 'No',
      cell: ({ row }) => <div className="text-center font-medium">{row.index + 1}</div>,
    },
    {
      accessorKey: 'first_name',
      header: 'Nama',
      cell: ({ row }) => (
        <div className="font-medium text-black">
          {row.original.first_name} {row.original.last_name}
        </div>
      ),
    },
    {
      accessorKey: 'nip',
      header: 'NIP',
      cell: ({ row }) => <div className="text-sm text-black/60">{row.original.nip || '-'}</div>,
    },
    {
      id: 'office',
      header: 'Office',
      cell: ({ row }) => <div className="text-sm">{row.original.office?.name || '-'}</div>,
    },
    {
      id: 'department',
      header: 'Department',
      cell: ({ row }) => <div className="text-sm">{row.original.department?.name || '-'}</div>,
    },
    {
      id: 'status',
      header: 'Status',
      cell: ({ row }) => {
        const active = row.original.auth?.is_active;
        return (
          <Badge variant={active ? 'green' : 'red'} size="small">
            {active ? 'Active' : 'Inactive'}
          </Badge>
        );
      },
    },
    {
      id: 'action',
      header: 'Aksi',
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          {canView('PUSAT_DATA') && (
            <Button
              size="small"
              variant="outline-general"
              onClick={(e) => {
                e.stopPropagation();
                handleNonaktif(row.original.auth.id, `${row.original.first_name} `);
              }}
            >
              <PowerOff className="h-4 w-4" />
            </Button>
          )}
          {canDelete('PUSAT_DATA') && (
            <Button
              size="small"
              variant="destructive"
              onClick={(e) => {
                e.stopPropagation();
                handleDelete(
                  row.original.id,
                  `${row.original.first_name} ${row.original.last_name}`
                );
              }}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      ),
    },
  ];

  const resetFilters = () => setF(initialFilter);

  if (userLoading) return <PusatDataSkeleton />;
  if (userError) return <div className="p-6 text-red-500">Gagal memuat user</div>;

  return (
    <div className="space-y-4">
      {/* HEADER */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col items-start justify-between gap-3 md:flex-row md:items-center">
          <h2 className="text-2xl font-semibold">Data User</h2>

          <div className="flex gap-2">
            {canCreate('PUSAT_DATA') && (
              <Button asChild variant="black">
                <Link href={paths.karyawan.pusatData.add}>+ Add New User</Link>
              </Button>
            )}

            <Button
              onClick={() => downloadUsersExcel(filteredUsers)}
              variant="outline-general"
              className="px-3"
              aria-label="Download Excel"
              title="Download Excel"
            >
              <Download className="h-4 w-4" />
            </Button>

            {canCreate('PUSAT_DATA') && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline-general">
                    <User className="mr-2 h-4 w-4" />
                    User Import
                  </Button>
                </DropdownMenuTrigger>

                <DropdownMenuContent sideOffset={6} className="min-w-[220px]">
                  <DropdownMenuItem
                    onClick={() => window.open('/api/templates/user', '_blank')}
                    className="flex items-center gap-2"
                  >
                    <Download className="h-4 w-4" />
                    Download Template Excel
                  </DropdownMenuItem>

                  <DropdownMenuItem
                    className="flex items-center gap-2"
                    onClick={() => setUploadModalOpen(true)}
                  >
                    <Upload className="h-4 w-4" />
                    Upload User Excel
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </div>
      </div>

      {/* SEARCH + FILTER */}
      <div className="flex items-center justify-between gap-3">
        {/* SEARCH */}
        <label className="flex w-full max-w-[320px] items-center gap-2 rounded-md border border-gray-300 bg-white px-3 py-2">
          <Search className="h-4 w-4 text-gray-500" />
          <input
            value={f.q}
            onChange={(e) => setF((prev) => ({ ...prev, q: e.target.value }))}
            placeholder="Search nama / NIP"
            className="w-full bg-transparent text-sm outline-none"
          />
        </label>

        {/* RIGHT SIDE */}
        <div className="flex items-center gap-2">
          {/* FILTER POPOVER */}
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline-general">Filter</Button>
            </PopoverTrigger>

            <PopoverContent className="w-[260px] space-y-3">
              {/* COMPANY */}
              <Select
                value={f.companyId || 'all'}
                onValueChange={(val) =>
                  setF({
                    ...initialFilter,
                    companyId: val === 'all' ? '' : val,
                  })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Company" />
                </SelectTrigger>
                <SelectContent className="pb-2">
                  <SelectItem value="all">Semua Company</SelectItem>
                  {companies?.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* OFFICE */}
              <Select
                value={f.officeId || 'all'}
                onValueChange={(val) =>
                  setF((prev) => ({
                    ...prev,
                    officeId: val === 'all' ? '' : val,
                    departmentId: '',
                    jabatan: '',
                  }))
                }
                disabled={!f.companyId}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Office" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Office</SelectItem>
                  {offices?.map((o) => (
                    <SelectItem key={o.id} value={o.id}>
                      {o.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* DEPARTMENT */}
              <Select
                value={f.departmentId || 'all'}
                onValueChange={(val) =>
                  setF((prev) => ({
                    ...prev,
                    departmentId: val === 'all' ? '' : val,
                    jabatan: '',
                  }))
                }
                disabled={!f.officeId}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Department" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Department</SelectItem>
                  {departments?.map((d) => (
                    <SelectItem key={d.id} value={d.id}>
                      {d.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* POSITION */}
              <Select
                value={f.jabatan || 'all'}
                onValueChange={(val) =>
                  setF((prev) => ({
                    ...prev,
                    jabatan: val === 'all' ? '' : val,
                  }))
                }
                disabled={!f.departmentId}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Jabatan" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Jabatan</SelectItem>
                  {positions?.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Button variant="ghost" size="small" className="w-full" onClick={resetFilters}>
                Reset Filter
              </Button>
            </PopoverContent>
          </Popover>

          {/* STATUS */}
          <Select
            value={f.isActive || 'all'}
            onValueChange={(val) =>
              setF((prev) => ({
                ...prev,
                isActive: val === 'all' ? '' : (val as 'active' | 'inactive'),
              }))
            }
          >
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="All Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* TABLE */}
      <DataTable
        columns={columns}
        data={filteredUsers}
        filterField="first_name"
        isRemovePagination={false}
        rowProps={(row) => ({
          onClick: () =>
            router.push(`${paths.karyawan.pusatData.root}/${(row.original as any).id}`),
          className:
            'cursor-pointer transition-colors hover:bg-black/[0.02] active:bg-black/[0.03]',
        })}
      />

      <UploadUserModal open={uploadModalOpen} onClose={() => setUploadModalOpen(false)} />
    </div>
  );
}
