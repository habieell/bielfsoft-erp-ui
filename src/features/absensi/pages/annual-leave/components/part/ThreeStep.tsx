'use client';

import React, { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DataTable } from '@/components/custom/table/data-table';
import { ColumnDef } from '@tanstack/react-table';
import { ArrowLeft, Filter, Check, User2, Search, Save } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from '@/components/ui/dropdown-menu';
import { useGetAllEmployee } from '@/api/attendance';
import { Checkbox } from '@/components/ui/checkbox';
import { formatTenure } from '@/utils/format';
import { Label } from '@/components/ui/label';

/* ================= TYPES ================= */

type FilterState = {
  allocationStatus: 'all' | 'allocated' | 'not_allocated';
  tenure: 'all' | '>=1y' | '<1y';
};

type Props = {
  year: number;

  mode: 'all' | 'manual';
  baseQuota: number;
  extraQuota: number;
  totalQuota: number;

  selectedUserIds: string[];
  onToggleUser: (id: string) => void;

  onChangeMode: (mode: 'all' | 'manual') => void;
  onChangeBaseQuota: (v: number) => void;
  onChangeExtraQuota: (v: number) => void;

  onBack: () => void;
  submitting: boolean;
  onSubmit: () => void;
};

/* ================= COMPONENT ================= */

export default function ThreeStep({
  year,
  mode,
  baseQuota,
  extraQuota,
  totalQuota,
  selectedUserIds,
  onToggleUser,
  onChangeMode,
  onChangeBaseQuota,
  onChangeExtraQuota,
  onBack,
  onSubmit,
  submitting,
}: Props) {
  /* ===== FETCH EMPLOYEE ===== */
  const { employees } = useGetAllEmployee({ year });
  const [search, setSearch] = useState('');
  /* ===== FILTER STATE ===== */
  const [filter, setFilter] = useState<FilterState>({
    allocationStatus: 'all',
    tenure: 'all',
  });

  /* ===== ENRICH USERS (ID STRING + TENURE) ===== */
  const enrichedUsers = useMemo(() => {
    return employees.map((u) => {
      const tenureMonth = Math.floor(
        (Date.now() - new Date(u.created_at).getTime()) / (1000 * 60 * 60 * 24 * 30)
      );

      return {
        ...u,
        id: String(u.id),
        tenureMonth,
        hasAnnualLeave: false,
      };
    });
  }, [employees]);

  /* ===== FILTER LOGIC ===== */
  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();

    return enrichedUsers.filter((u) => {
      /* ===== SEARCH ===== */
      if (q) {
        const haystack = `${u.first_name} ${u.last_name}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      const quota = Number(u.quota_days || 0);

      if (filter.allocationStatus === 'allocated' && quota <= 0) return false;

      if (filter.allocationStatus === 'not_allocated' && quota > 0) return false;

      /* ===== TENURE ===== */
      if (filter.tenure === '>=1y' && u.tenureMonth < 12) return false;
      if (filter.tenure === '<1y' && u.tenureMonth >= 12) return false;

      return true;
    });
  }, [enrichedUsers, filter, search]);

  /* ===== BULK ACTION ===== */
  const handleSelectAll = () => {
    filteredUsers.forEach((u) => {
      if (!selectedUserIds.includes(u.id)) {
        onToggleUser(u.id);
      }
    });
  };

  const handleReset = () => {
    selectedUserIds.forEach((id) => onToggleUser(id));
  };

  /* ===== TABLE COLUMNS ===== */
  const columns = useMemo<ColumnDef<any>[]>(
    () => [
      {
        id: 'select',
        header: '',
        cell: ({ row }) => (
          <Checkbox
            checked={selectedUserIds.includes(row.original.id)}
            onCheckedChange={() => onToggleUser(row.original.id)}
          />
        ),
      },
      {
        accessorKey: 'name',
        header: 'Nama',
        cell: ({ row }) => `${row.original.first_name} ${row.original.last_name} `,
      },
      {
        accessorKey: 'quota_days',
        header: 'Jatah Cuti',
        cell: ({ row }) => (
          <span className="text-sm font-medium">{row.original.quota_days} hari</span>
        ),
      },
      {
        header: 'Masa Kerja',
        cell: ({ row }) => (
          <span className="text-sm text-black/70">{formatTenure(row.original.created_at)}</span>
        ),
      },
    ],
    [selectedUserIds, onToggleUser]
  );

  /* ================= RENDER ================= */

  return (
    <div className="mx-auto max-w-6xl p-6">
      {/* HEADER */}
      <div className="mb-6 flex justify-between">
        <div>
          <div className="text-xl font-semibold">Alokasi Cuti Tahunan</div>
          <div className="text-sm text-black/45">Step 3 — Pilih User & Quota</div>
        </div>
        <Button variant="outline-general" onClick={onBack}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Kembali
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEFT */}
        <div className="lg:col-span-4">
          <Card className="space-y-6 p-6">
            {/* MODE */}
            <div className="space-y-3">
              <div className="text-sm font-semibold">Mode Alokasi</div>

              <RadioGroup
                value={mode}
                onValueChange={(v) => onChangeMode(v as 'all' | 'manual')}
                className="gap-3"
              >
                <label className="flex cursor-pointer items-center gap-3 text-sm">
                  <RadioGroupItem value="all" />
                  Semua user aktif
                </label>
                <label className="flex cursor-pointer items-center gap-3 text-sm">
                  <RadioGroupItem value="manual" />
                  Pilih manual
                </label>
              </RadioGroup>
            </div>

            {/* QUOTA */}
            <div className="space-y-2">
              <Label>Kuota Default</Label>
              <Input
                type="number"
                value={baseQuota}
                onChange={(e) => onChangeBaseQuota(+e.target.value)}
              />
              <Label>Kuota Bonus</Label>
              <Input
                type="number"
                value={extraQuota}
                onChange={(e) => onChangeExtraQuota(+e.target.value)}
              />

              <div className="text-sm">
                Total: <b>{totalQuota} hari</b>
              </div>
            </div>

            <Button variant="black" disabled={submitting} onClick={onSubmit}>
              <Save className="h-4 w-4" />
              {submitting ? 'Menyimpan…' : 'Simpan Alokasi'}
            </Button>
          </Card>
        </div>

        {/* RIGHT */}
        <div className="lg:col-span-8">
          <Card className="space-y-4 p-6">
            {mode === 'all' ? (
              <div className="text-sm">
                Semua user aktif akan mendapat <b>{totalQuota} hari</b>
              </div>
            ) : (
              <>
                {/* FILTER BAR */}

                <div className="mb-2 flex items-center justify-between gap-2">
                  {/* LEFT: SEARCH */}
                  <div className="flex w-full max-w-[420px] items-center gap-2">
                    <label className="flex w-full items-center gap-2 rounded-md border border-gray-300 bg-white px-3 py-2">
                      <Search className="h-4 w-4 text-gray-500" />
                      <input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search name…"
                        className="w-full bg-transparent text-sm outline-none placeholder:text-gray-500"
                      />
                    </label>
                  </div>

                  {/* RIGHT: ACTIONS */}
                  <div className="flex items-center gap-2">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button size="small" variant="ghost" className="h-9 w-9">
                          <Filter className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>

                      <DropdownMenuContent align="end" className="w-56">
                        <DropdownMenuLabel>Status Cuti</DropdownMenuLabel>

                        {['not_allocated', 'allocated', 'all'].map((v) => (
                          <DropdownMenuItem
                            key={v}
                            onClick={() =>
                              setFilter((f) => ({
                                ...f,
                                allocationStatus: v as any,
                              }))
                            }
                          >
                            {v === 'not_allocated'
                              ? 'Belum punya cuti'
                              : v === 'allocated'
                                ? 'Sudah punya cuti'
                                : 'Semua'}
                            {filter.allocationStatus === v && <Check className="ml-auto h-4 w-4" />}
                          </DropdownMenuItem>
                        ))}

                        <DropdownMenuSeparator />

                        <DropdownMenuLabel>Masa Kerja</DropdownMenuLabel>

                        {['all', '>=1y', '<1y'].map((v) => (
                          <DropdownMenuItem
                            key={v}
                            onClick={() =>
                              setFilter((f) => ({
                                ...f,
                                tenure: v as any,
                              }))
                            }
                          >
                            {v === 'all' ? 'Semua' : v === '>=1y' ? '≥ 1 tahun' : '< 1 tahun'}
                            {filter.tenure === v && <Check className="ml-auto h-4 w-4" />}
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button size="small" variant="ghost" className="h-9 w-9">
                          <User2 className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>

                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={handleSelectAll}>Pilih semua</DropdownMenuItem>
                        <DropdownMenuItem onClick={handleReset} className="text-red-600">
                          Reset
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>

                <DataTable
                  columns={columns}
                  data={filteredUsers}
                  filterField="name"
                  isRemovePagination={false}
                />

                <div className="text-xs text-black/45">{selectedUserIds.length} user dipilih</div>
              </>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
