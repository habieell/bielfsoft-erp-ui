'use client';

import React, { useState, useMemo } from 'react';
import { DataTable } from '@/components/custom/table/data-table';
import { Button } from '@/components/ui/button';
import { ColumnDef } from '@tanstack/react-table';
import { Search, Edit, SlidersHorizontal, Loader2, Trash2, Plus } from 'lucide-react';
import { useAlert } from '@/components/providers/alert-dialog-global';
import { useRouter } from 'next/navigation';
import { paths } from '@/routes/paths';
import Link from 'next/link';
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

import { encodeId } from '@/utils/encode';
import { useGetAllAsset, deleteAsset } from '@/api/assets';
import { IAsset } from '@/types/assets';

export default function AdminSection() {
  const alert = useAlert();
  const router = useRouter();
  /* ===== STATE ===== */
  const [search, setSearch] = useState('');
  const [companyId, setCompanyId] = useState<string | null>(null);
  const [officeId, setOfficeId] = useState<string | null>(null);
  const { canCreate, canEdit, canDelete } = usePermission();
  const { assets, assetsLoading } = useGetAllAsset();

  /* ===== OPTIONS ===== */
  const companyOptions = useMemo(() => {
    const map = new Map<string, { id: string; name: string }>();
    assets.forEach((v) => {
      if (v.company) map.set(v.company.id, v.company);
    });
    return Array.from(map.values());
  }, [assets]);

  const officeOptions = useMemo(() => {
    if (!companyId) return [];
    const map = new Map<string, { id: string; name: string }>();
    assets
      .filter((v) => v.company?.id === companyId)
      .forEach((v) => {
        if (v.office) map.set(v.office.id, v.office);
      });
    return Array.from(map.values());
  }, [assets, companyId]);

  /* ===== FILTERED DATA ===== */
  const tableData = useMemo(() => {
    let data = assets;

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
  }, [assets, companyId, officeId, search]);

  /* ===== COLUMNS ===== */
  const columns: ColumnDef<IAsset>[] = [
    {
      accessorKey: 'no',
      header: 'No',
      cell: ({ row }) => <div className="text-center font-medium">{row.index + 1}</div>,
    },
    {
      accessorKey: 'Kategori',
      header: 'Kategori',
      cell: ({ row }) => (
        <div className="font-medium text-black">{row.original.category?.name}</div>
      ),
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
      accessorKey: 'available',
      header: 'Status',
      cell: ({ row }) => {
        const available = row.original.available;

        if (available === null || available === undefined) {
          return <span className="text-black/40">-</span>;
        }

        return (
          <Badge variant={available ? 'green' : 'red'} size="small">
            {available ? 'Tersedia' : 'Terpakai'}
          </Badge>
        );
      },
    },
    {
      id: 'action',
      header: 'Aksi',
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          {canEdit('ASSET') && (
            <Button
              size="small"
              variant="warning"
              onClick={(e) => {
                e.stopPropagation();
                router.push(`${paths.assets.edit}/${encodeId(row.original.id)}`);
              }}
            >
              <Edit className="h-4 w-4" />
            </Button>
          )}
          {canDelete('ASSET') && (
            <Button
              size="small"
              variant="destructive"
              onClick={(e) => {
                e.stopPropagation();
                handleDelete(row.original.id, row.original.name);
              }}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      ),
    },
  ];

  //HANDLE

  // ---------- HANDLE DELETE ----------
  const handleDelete = async (id: string, name: string) => {
    alert.confirm(`Yakin ingin menghapus "${name}"?`, async () => {
      const res = await deleteAsset(id);
      if (res.status === 200 || res.code === 200 || res.status === 'success') {
        alert.success('aset berhasil dihapus!');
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
        <div className="text-xl font-semibold text-black">Data Aset</div>
        <div className="text-sm text-black/45">Daftar aset terdaftar</div>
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
          {canCreate('ASSET') && (
            <Link href={paths.assets.create}>
              <Button size="small" variant="black">
                <Plus className="h-4 w-4" />
                Tambah Aset
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* TABLE */}
      {assetsLoading ? (
        <div className="flex h-[300px] items-center justify-center">
          <div className="flex items-center gap-2 text-black/60">
            <Loader2 className="h-5 w-5 animate-spin" />
            <span>Memuat data Aset...</span>
          </div>
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={tableData}
          filterField="name"
          isRemovePagination={false}
          rowProps={(row) => ({
            onClick: () => router.push(`${paths.assets.base}/${(row.original as any).id}`),
            className:
              'cursor-pointer transition-colors hover:bg-black/[0.02] active:bg-black/[0.03]',
          })}
        />
      )}
    </div>
  );
}
