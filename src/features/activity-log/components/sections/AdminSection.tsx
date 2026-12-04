// ui-hris/src/features/activity-log/pages/admin/components/sections/AdminSection.tsx
// (sesuaikan path file lu, tapi isi component ini full replacement)

'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ColumnDef } from '@tanstack/react-table';
import { Search, X, RefreshCw, ChevronDown, Clock3, User2, ShieldCheck } from 'lucide-react';

import { DataTable } from '@/components/custom/table/data-table';
import { useGetAllActivityLog } from '@/api/activity-log';
import { IActivityLog } from '@/types/activity-log';

import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import { formatDateTimeLong } from '@/utils/datetime';
import PageHeading from '@/layout/page-heading';
import { useDebounce } from '@/hooks/useDebounce';

/* ───────────────── responsive helper ───────────────── */

function useIsMobile(breakpointPx = 1024) {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const mq = window.matchMedia(`(max-width: ${breakpointPx - 1}px)`);
    const apply = () => setIsMobile(mq.matches);

    apply();
    mq.addEventListener?.('change', apply);
    return () => mq.removeEventListener?.('change', apply);
  }, [breakpointPx]);

  return isMobile;
}

/* ───────────────── helpers ───────────────── */

function upper(v?: string | null) {
  return (v || '').toString().toUpperCase();
}

function safeText(v: any) {
  const s = (v ?? '').toString().trim();
  return s ? s : '—';
}

function categoryMeta(category?: string | null): {
  label: string;
  variant: 'green' | 'red' | 'orange' | 'blue' | 'purple' | 'grey';
} {
  const v = upper(category);

  const map: Record<
    string,
    { label: string; variant: 'green' | 'red' | 'orange' | 'blue' | 'purple' | 'grey' }
  > = {
    AUTH: { label: 'Auth', variant: 'purple' },
    LEAVE: { label: 'Leave', variant: 'blue' },
    PERMIT: { label: 'Permit', variant: 'orange' },
    ATTENDANCE: { label: 'Attendance', variant: 'green' },
    CONTRACT: { label: 'Contract', variant: 'red' },
    BUSINESS_TRIP: { label: 'Business Trip', variant: 'grey' },
  };

  return map[v] ?? { label: safeText(v), variant: 'blue' };
}

function StatPill({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-black/10 bg-white px-3 py-2 shadow-[0_10px_30px_rgba(0,0,0,0.04)]">
      <div className="text-[11px] font-semibold text-black/45">{label}</div>
      <div className="mt-0.5 text-[13px] font-semibold text-black">{value}</div>
    </div>
  );
}

function SkeletonBlock() {
  return (
    <Card className="rounded-3xl border border-black/10 bg-white shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
      <CardContent className="p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="h-10 w-64 animate-pulse rounded-2xl bg-black/10" />
          <div className="h-10 w-32 animate-pulse rounded-2xl bg-black/10" />
        </div>

        <div className="mt-4 space-y-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-10 animate-pulse rounded-2xl bg-black/10" />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

/* ───────────────── component ───────────────── */

type CategoryFilter =
  | 'ALL'
  | 'AUTH'
  | 'LEAVE'
  | 'PERMIT'
  | 'ATTENDANCE'
  | 'CONTRACT'
  | 'BUSINESS_TRIP';

export default function AdminSection() {
  const router = useRouter();
  const isMobile = useIsMobile(1024);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<CategoryFilter>('ALL');

  const debouncedSearch = useDebounce(search, 500);
  const categoryParam = category === 'ALL' ? '' : category;

  const hook: any = useGetAllActivityLog({
    search: debouncedSearch,
    category: categoryParam,
  });

  // ✅ FIX WARNING: bikin array stabil (jangan fallback [] langsung di luar memo)
  const rawActivityLog = hook?.activityLog;
  const activityLog = useMemo<IActivityLog[]>(() => {
    return Array.isArray(rawActivityLog) ? (rawActivityLog as IActivityLog[]) : [];
  }, [rawActivityLog]);

  const activityLogLoading = !!hook?.activityLogLoading;
  const activityLogError = hook?.activityLogError;

  const refresh =
    hook?.refresh ||
    hook?.mutate ||
    hook?.activityLogMutate ||
    hook?.activityLogRefresh ||
    undefined;

  const stats = useMemo(() => {
    const total = activityLog.length;
    const uniqUser = new Set(activityLog.map((x: any) => x?.user?.id ?? x?.user?.name ?? '')).size;
    const last = activityLog?.[0]?.created_at ? formatDateTimeLong(activityLog[0].created_at) : '—';
    return { total, uniqUser, last };
  }, [activityLog]);

  // columns: memo biar gak re-create tiap render (lebih stabil untuk DataTable)

  const columnsDesktop = useMemo<ColumnDef<IActivityLog>[]>(
    () => [
      { header: 'No.', cell: ({ row }) => row.index + 1 },
      {
        accessorKey: 'user',
        header: 'User',
        cell: ({ row }) => (
          <div className="truncate font-semibold text-black">{row.original.user.name}</div>
        ),
      },
      {
        accessorKey: 'action',
        header: 'Action',
        cell: ({ row }) => <div className="font-medium text-black/70">{row.original.action}</div>,
      },
      {
        accessorKey: 'category',
        header: 'Kategori',
        cell: ({ getValue }) => {
          const meta = categoryMeta(getValue() as any);
          return (
            <Badge variant={meta.variant} size="small" className="rounded-full px-2.5">
              {meta.label}
            </Badge>
          );
        },
      },
      {
        accessorKey: 'desription',
        header: 'Deskripsi',
        cell: ({ row }) => (
          <div className="max-w-[520px] text-sm font-medium whitespace-normal text-black/70">
            <span className="line-clamp-2">{row.original.description}</span>
          </div>
        ),
      },
      {
        accessorKey: 'date',
        header: 'Tanggal',
        cell: ({ row }) => (
          <div className="text-sm font-medium whitespace-nowrap text-black/60">
            {formatDateTimeLong(row.original.created_at)}
          </div>
        ),
      },
    ],
    []
  );

  const columnsMobile = useMemo<ColumnDef<IActivityLog>[]>(() => {
    return [
      {
        id: 'user',
        header: 'Activity',
        accessorFn: (row) => (row as any)?.user?.name ?? '—',
        cell: ({ row }) => {
          const r: any = row.original as any;
          const u: any = r?.user ?? {};
          const name = u?.name ?? u?.full_name ?? u?.email ?? '—';
          const meta = categoryMeta(r?.category);

          return (
            <div className="min-w-0 space-y-1">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-2xl bg-black/[0.06]">
                      <User2 className="h-4 w-4 text-black/60" />
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-black">
                        {safeText(name)}
                      </div>
                      <div className="truncate text-xs font-medium text-black/45">
                        {safeText(r?.action)}
                      </div>
                    </div>
                  </div>
                </div>

                <Badge variant={meta.variant} size="small" className="shrink-0 rounded-full px-2.5">
                  {meta.label}
                </Badge>
              </div>

              {r?.description ? (
                <div className="rounded-2xl border border-black/10 bg-black/[0.03] p-3 text-xs font-medium text-black/70">
                  <div className="line-clamp-3 whitespace-pre-wrap">{safeText(r?.description)}</div>
                </div>
              ) : null}

              <div className="flex items-center justify-between gap-2 text-xs font-medium text-black/45">
                <span className="inline-flex items-center gap-1">
                  <Clock3 className="h-3.5 w-3.5" />
                  {formatDateTimeLong(row.original.created_at)}
                </span>

                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Tap untuk detail
                </span>
              </div>
            </div>
          );
        },
      },
    ];
  }, []);

  const activityColumns = useMemo(() => {
    return isMobile ? columnsMobile : columnsDesktop;
  }, [isMobile, columnsMobile, columnsDesktop]);

  const canClear = !!search || category !== 'ALL';

  return (
    <div className="space-y-5">
      {/* Heading */}
      <div className="flex flex-col gap-2">
        <PageHeading heading="Log Aktivitas" />
        <p className="text-sm font-medium text-black/50">
          Pantau aktivitas pengguna berdasarkan kategori dan kata kunci.
        </p>
      </div>

      {/* Top action + quick stats */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="grid gap-2 sm:grid-cols-3">
          <StatPill label="Total logs" value={stats.total} />
          <StatPill label="Unique users" value={stats.uniqUser} />
          <StatPill label="Latest" value={stats.last} />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline-general"
            className="h-10 rounded-2xl"
            onClick={() => refresh?.()}
            disabled={activityLogLoading}
          >
            <RefreshCw className="mr-2 h-4 w-4" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card className="rounded-3xl border border-black/10 bg-white p-3 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex-1 space-y-1">
            <div className="text-sm font-semibold text-black/70">Cari</div>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-black/35" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari user / action / deskripsi…"
                className="h-10 w-full rounded-2xl border border-black/10 pl-9 text-sm font-medium text-black/80 shadow-sm focus-visible:ring-2 focus-visible:ring-black/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 lg:flex lg:items-end lg:justify-end">
            <div className="space-y-1 lg:w-56">
              <div className="text-sm font-semibold text-black/70">Kategori</div>
              <Select value={category} onValueChange={(v) => setCategory(v as CategoryFilter)}>
                <SelectTrigger className="h-10 w-full rounded-2xl border border-black/10 bg-white px-3 text-sm font-semibold text-black/70 shadow-sm">
                  <SelectValue placeholder="Semua kategori" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Semua kategori</SelectItem>
                  <SelectItem value="AUTH">Auth</SelectItem>
                  <SelectItem value="ATTENDANCE">Attendance</SelectItem>
                  <SelectItem value="LEAVE">Leave</SelectItem>
                  <SelectItem value="PERMIT">Permit</SelectItem>
                  <SelectItem value="BUSINESS_TRIP">Business Trip</SelectItem>
                  <SelectItem value="CONTRACT">Contract</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button
              type="button"
              variant="outline-general"
              className="h-10 rounded-2xl lg:mt-[22px]"
              disabled={!canClear}
              onClick={() => {
                setSearch('');
                setCategory('ALL');
              }}
            >
              <X className="mr-2 h-4 w-4" />
              Clear
            </Button>
          </div>
        </div>
      </Card>

      {/* States */}
      {activityLogLoading ? (
        <SkeletonBlock />
      ) : activityLogError ? (
        <Card className="rounded-3xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-700">
          Failed to load activity logs.
        </Card>
      ) : activityLog.length === 0 ? (
        <Card className="flex items-center gap-2 rounded-3xl border border-black/10 bg-white px-4 py-6 text-sm font-semibold text-black/55 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-2xl bg-black/[0.06]">
            <ChevronDown className="h-4 w-4 text-black/50" />
          </span>
          Tidak ada activity log untuk filter saat ini.
        </Card>
      ) : (
        <Card className="overflow-hidden rounded-3xl border border-black/10 bg-white shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
          <CardContent className="p-0">
            <DataTable
              columns={activityColumns}
              data={activityLog}
              filterField="user"
              isRemovePagination={false}
              viewAllLabel="View all activity logs"
              rowProps={(row) => ({
                onClick: () => router.push(`/activity-log/${(row.original as any).id}`),
                className:
                  'cursor-pointer transition-colors hover:bg-black/[0.02] active:bg-black/[0.03]',
              })}
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
