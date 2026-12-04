'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Search, Plus, ChevronDown, ArrowLeft } from 'lucide-react';
import { IUserContractTable } from '@/types/contract';
import { paths } from '@/routes/paths';
import { useGetListContract } from '@/api/contract';
import { Badge } from '@/components/ui/badge';
import { DataTable } from '@/components/custom/table/data-table';
import { ColumnDef } from '@tanstack/react-table';
import { encodeId } from '@/utils/encode';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu';
import { useRouter } from 'next/navigation';

type PegawaiFilter = 'Semua' | 'PKWT' | 'KARTAP';

type StatusFilter = 'SEMUA' | 'AKTIF' | 'BERLANGSUNG' | 'HABIS' | 'BELUM' | 'INACTIVE';

export default function ListContract() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('SEMUA');
  const [pegawaiFilter, setPegawaiFilter] = useState<PegawaiFilter>('Semua');
  const router = useRouter();

  const { users } = useGetListContract();

  const pegawaiLabels: Record<PegawaiFilter, string> = {
    Semua: 'Semua Jenis',
    PKWT: 'PKWT',
    KARTAP: 'KARTAP',
  };

  const statusLabels: Record<StatusFilter, string> = {
    SEMUA: 'Semua Status',
    AKTIF: 'Aktif',
    INACTIVE: 'Tidak aktif',
    HABIS: 'Habis',
    BELUM: 'Belum Punya Kontrak',
    BERLANGSUNG: 'Berlangsung',
  };

  const tableData = useMemo(() => {
    let data = users;

    // ===== SEARCH =====
    const q = search.trim().toLowerCase();

    if (q) {
      data = data.filter((u) =>
        `${u.first_name} ${u.last_name} ${u.nip}`.toLowerCase().includes(q)
      );
    }

    // ===== STATUS FILTER =====
    if (statusFilter === 'AKTIF') data = data.filter((u) => u.status === 'ACTIVE');

    if (statusFilter === 'INACTIVE') data = data.filter((u) => u.status === 'INACTIVE');

    if (statusFilter === 'BERLANGSUNG')
      data = data.filter((u) => u.sisaHariKontrak !== null && u.sisaHariKontrak > 0);

    if (statusFilter === 'HABIS')
      data = data.filter((u) => u.sisaHariKontrak !== null && u.sisaHariKontrak <= 0);

    if (statusFilter === 'BELUM') data = data.filter((u) => u.totalContracts === 0);

    // ===== JENIS FILTER =====
    if (pegawaiFilter === 'PKWT') data = data.filter((u) => u.contractType === 'PKWT');

    if (pegawaiFilter === 'KARTAP') data = data.filter((u) => u.contractType === 'KARTAP');

    return data;
  }, [users, search, statusFilter, pegawaiFilter]);

  const columns: ColumnDef<IUserContractTable>[] = [
    {
      accessorKey: 'no',
      header: 'No',
      cell: ({ row }) => <div className="text-center font-medium">{row.index + 1}</div>,
    },
    {
      accessorKey: 'first_name',
      header: 'Nama',
      cell: ({ row }) => (
        <div className="font-medium text-black">
          {row.original.first_name} {row.original.last_name}
          <Badge variant="success" className="ml-2 rounded px-1 py-0 text-xs">
            {row.original.totalContracts ?? 0}
          </Badge>
        </div>
      ),
    },
    {
      accessorKey: 'nip',
      header: 'NIP',
      cell: ({ row }) => <div className="text-sm text-black/60">{row.original.nip || '-'}</div>,
    },
    {
      accessorKey: 'office',
      header: 'Office',
      cell: ({ row }) => <div>{row.original.office?.name || '-'}</div>,
    },
    {
      accessorKey: 'department',
      header: 'Department',
      cell: ({ row }) => <div>{row.original.department?.name || '-'}</div>,
    },
    {
      accessorKey: 'totalContracts',
      header: 'Total Kontrak',
      cell: ({ row }) => (
        <div className="text-center font-semibold">{row.original.totalContracts ?? 0}</div>
      ),
    },
    {
      accessorKey: 'contractType',
      header: 'Jenis',
      cell: ({ row }) => {
        const type = row.original.contractType;
        if (!type) {
          return <span className="text-black/40">-</span>;
        }
        return (
          <Badge variant={type === 'KARTAP' ? 'blue' : 'purple'} size="small">
            {type}
          </Badge>
        );
      },
    },
    {
      accessorKey: 'sisaHariKontrak',
      header: 'Sisa Kontrak',
      cell: ({ row }) => {
        const sisa = row.original.sisaHariKontrak;
        if (sisa === null || sisa === undefined) {
          return <span>-</span>;
        }
        if (sisa <= 0) {
          return <span>Habis</span>;
        }
        return <span>{sisa} Hari</span>;
      },
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => {
        const status = row.original.status;

        return !status ? (
          <span className="text-center">-</span>
        ) : (
          <Badge variant={status === 'ACTIVE' ? 'green' : 'red'} size="small">
            {status}
          </Badge>
        );
      },
    },
  ];

  return (
    <div className="space-y-4">
      {/* ---------- HEADER + FILTER STATUS ---------- */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-2xl font-semibold">List kontrak</h2>
          <p className="text-muted-foreground text-sm">
            Ringkasan status dan masa berlaku kontrak karyawan.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline-general"
            className="flex items-center gap-2"
            onClick={() => router.back()}
          >
            <ArrowLeft size={18} />
            Kembali
          </Button>
          <Link href={paths.karyawan.kontrak.createContractRegular}>
            <Button size="small" className="flex items-center gap-1" variant="black">
              <Plus size={14} />
              Buat Contract
            </Button>
          </Link>
        </div>
      </div>

      {/* ---------- SEARCH + VIEW TOGGLE ---------- */}
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div className="flex w-full items-center gap-2 md:max-w-[420px]">
          <label className="flex w-full items-center gap-2 rounded-md border border-gray-300 bg-white px-3 py-2">
            <Search className="h-4 w-4 text-black" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Nama employee or NIP"
              className="w-full bg-transparent text-sm outline-none placeholder:text-gray-600"
            />
          </label>
        </div>
        <div className="flex items-center gap-2">
          {/* STATUS FILTER */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline-general" className="w-[170px] justify-between">
                {statusLabels[statusFilter]}
                <ChevronDown className="h-4 w-4 opacity-60" />
              </Button>
            </DropdownMenuTrigger>

            <DropdownMenuContent sideOffset={4} className="w-[170px]">
              {(
                ['SEMUA', 'AKTIF', 'BERLANGSUNG', 'INACTIVE', 'HABIS', 'BELUM'] as StatusFilter[]
              ).map((s) => (
                <DropdownMenuItem
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={
                    statusFilter === s ? 'bg-gray-100 font-semibold text-black' : 'text-gray-700'
                  }
                >
                  {statusLabels[s]}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* JENIS KONTRAK FILTER */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline-general" className="w-[170px] justify-between">
                {pegawaiLabels[pegawaiFilter]}
                <ChevronDown className="h-4 w-4 opacity-60" />
              </Button>
            </DropdownMenuTrigger>

            <DropdownMenuContent sideOffset={6} className="w-[170px]">
              {(['Semua', 'PKWT', 'KARTAP'] as PegawaiFilter[]).map((s) => (
                <DropdownMenuItem
                  key={s}
                  onClick={() => setPegawaiFilter(s)}
                  className={
                    pegawaiFilter === s ? 'bg-gray-100 font-semibold text-black' : 'text-gray-700'
                  }
                >
                  {pegawaiLabels[s]}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      <DataTable
        columns={columns}
        data={tableData}
        filterField="first_name"
        isRemovePagination={false}
        rowProps={(row) => ({
          onClick: () =>
            router.push(`${paths.karyawan.kontrak.employee}/${encodeId((row.original as any).id)}`),
          className:
            'cursor-pointer transition-colors hover:bg-black/[0.02] active:bg-black/[0.03]',
        })}
      />
    </div>
  );
}
