// ui-hris/src/features/absensi/pages/izin/components/sections/EmployeeSection.tsx
'use client';

import React, { useMemo, useState, useEffect } from 'react';
import Link from 'next/link';
import type { ColumnDef } from '@tanstack/react-table';
import {
  CalendarDays,
  Clock3,
  ExternalLink,
  LayoutGrid,
  Table as TableIcon,
  Plus,
  User2,
  ShieldCheck,
  NotepadText,
  Search,
} from 'lucide-react';

import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { DataTable } from '@/components/custom/table/data-table';
import { paths } from '@/routes/paths';
import type { Izin } from '@/types/izin';
import { fmtLocalDateDDMMYYYY, extractTimeHHmm } from '@/utils/datetime';
import { useAuthContext } from '@/auth/hooks';
import { encodeId } from '@/utils/encode';

/* ===================== Hooks ===================== */

function useIsMobile(breakpointPx = 768) {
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

/**
 * ✅ Check apakah department punya MANAGER.
 * Expected response: { hasManager: boolean }
 * NOTE: sesuaikan URL kalau backend kamu beda.
 */

/* ===================== Helpers ===================== */

function toName(r?: Izin['requester']) {
  if (!r) return '—';
  const fn = r.first_name || '';
  const ln = r.last_name || '';
  const full = `${fn} ${ln}`.trim();
  return full || r.nip || r.id || '—';
}

function statusToBadgeVariant(v?: string) {
  const s = (v || '').toUpperCase();
  switch (s) {
    case 'APPROVED':
    case 'DONE':
      return 'green';
    case 'PENDING':
      return 'orange';
    case 'SUBMITTED':
      return 'blue';
    case 'REJECTED':
      return 'red';
    case 'CANCELLED':
      return 'grey-400';
    default:
      return 'outline';
  }
}

function StatusChip({ value }: { value?: string }) {
  const label = (value || '—').toUpperCase();
  return (
    <Badge variant={statusToBadgeVariant(value) as any} size="small">
      <span className="inline-block h-1.5 w-1.5 rounded-full bg-current opacity-100" />
      {label}
    </Badge>
  );
}

function JamValue({ start, end }: { start?: string | null; end?: string | null }) {
  const s = extractTimeHHmm(start || '');
  const e = extractTimeHHmm(end || '');
  if (!s && !e) return <span className="opacity-70">—</span>;
  if (s && e)
    return (
      <span className="whitespace-nowrap">
        {s} – {e}
      </span>
    );
  return <span className="whitespace-nowrap">{s || e}</span>;
}

/* ======== NORMALISASI + LABEL JENIS IZIN ========= */

function norm(v?: string | null) {
  return (v || '').toUpperCase().replace(/\s+/g, '_').trim();
}

const GENERIC_TYPES = ['PERMIT', 'IZIN', 'REQUEST', 'LEAVE', 'PERMIT_REQUEST', 'PERMIT_KARYAWAN'];

function isGenericType(v?: string | null) {
  const n = norm(v);
  return GENERIC_TYPES.includes(n);
}

function permitTypeLabel(code?: string) {
  const c = norm(code);
  switch (c) {
    case 'TELAT':
    case 'LATE':
    case 'LATE_ARRIVAL':
    case 'PERMIT_TELAT':
      return 'Telat';
    case 'PULANG_AWAL':
    case 'EARLY_LEAVE':
    case 'PERMIT_PULANG_AWAL':
      return 'Pulang Cepat';
    case 'MENINGGALKAN_JAM_KERJA':
    case 'LEAVE_DURING_WORK':
    case 'LEAVE_DURING_WORK_HOURS':
    case 'PERMIT_MENINGGALKAN_JAM_KERJA':
      return 'Meninggalkan Jam Kerja';
    case 'TIDAK_MASUK':
    case 'ABSENT':
    case 'PERSONAL_LEAVE':
    case 'PERMIT_TIDAK_MASUK':
      return 'Tidak Masuk';
    default:
      return code || '—';
  }
}

function labelFromTime(r: any): string {
  const start = r?.start_time ?? r?.startTime ?? r?.start_time_local ?? r?.start ?? null;
  const end = r?.end_time ?? r?.endTime ?? r?.end_time_local ?? r?.end ?? null;

  if (!start && !end) return 'Tidak Masuk';
  if (start && !end) return 'Telat';
  if (!start && end) return 'Pulang Cepat';
  return 'Meninggalkan Jam Kerja';
}

function resolveJenis(r: any): string {
  const name =
    r?.type_name ??
    r?.typeName ??
    r?.type?.name ??
    r?.permit_type?.name ??
    r?.category_name ??
    r?.category?.name;

  const code =
    r?.type_code ??
    r?.typeCode ??
    r?.type?.code ??
    r?.permit_type?.code ??
    r?.category_code ??
    r?.category?.code ??
    r?.kind ??
    r?.permit_kind;

  if (name && !isGenericType(name)) return String(name);
  if (code && !isGenericType(code)) return permitTypeLabel(code);
  return labelFromTime(r);
}

/* ===================== Types ===================== */

type Row = {
  id: string;
  name: string;
  jenis: string;
  tanggal: string;
  jamMulai?: string | null;
  jamSelesai?: string | null;
  status: string;
  keterangan?: string;
  avatar?: string | null;
};

type Props = {
  rows: Izin[];
  meta?: {
    page: number;
    per_page: number;
    total: number;
    total_pages: number;
    has_next: boolean;
    has_prev: boolean;
  };
  loading?: boolean;
  error?: any;

  page: number;
  perPage: number;
  status?: string;
  sort?: string;
  order?: 'asc' | 'desc';

  onChangePage: (n: number) => void;
  onChangePerPage: (n: number) => void;
  onChangeStatus: (s?: string) => void;
  onChangeSort: (sort: string, order: 'asc' | 'desc') => void;
  onRefresh: () => void;
};

/* ===================== UI atoms ===================== */
function Chip({
  icon,
  label,
  children,
  wide = false,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div
      className={[
        'flex flex-col items-start gap-1',
        'sm:flex-row sm:items-center sm:justify-between sm:gap-2',
        'rounded-2xl border border-black/15 bg-white px-3 py-2',
        'shadow-[0_12px_34px_rgba(0,0,0,0.06)]',
      ].join(' ')}
    >
      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-black/55">
        {icon}
        {label}
      </span>

      <span
        className={[
          'w-full text-[13px] font-semibold text-black tabular-nums',
          'sm:w-auto sm:max-w-[260px] sm:truncate',
          wide ? 'sm:max-w-none' : '',
        ].join(' ')}
      >
        {children}
      </span>
    </div>
  );
}

/* ===================== Modern Cards ===================== */

function ModernCards({ data, basePath }: { data: Row[]; basePath: string }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {data.map((r) => (
        <Card
          key={r.id}
          className="group overflow-hidden rounded-3xl border border-black/10 bg-white p-0 shadow-[0_14px_40px_rgba(0,0,0,0.06)] transition hover:-translate-y-[1px] hover:shadow-[0_18px_55px_rgba(0,0,0,0.10)]"
        >
          <div className="flex items-center gap-3 border-b border-black/10 bg-black/[0.04] px-4 py-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <div className="truncate text-[14px] font-semibold text-black">{r.name}</div>
                <span className="bg-primary/15 inline-flex size-6 items-center justify-center rounded-full">
                  <ShieldCheck className="text-primary h-4 w-4" />
                </span>
              </div>
              <div className="truncate text-[11px] font-medium text-black/40">{r.id}</div>
            </div>

            <Link
              href={`${basePath}/${encodeId(r.id)}`}
              className="ml-auto inline-flex items-center gap-1 rounded-full border border-black/10 bg-black px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm transition hover:bg-black hover:text-white"
              title="Detail"
            >
              Detail <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="space-y-3 p-4">
            <div className="grid grid-cols-2 gap-2">
              <Chip icon={<CalendarDays className="h-3.5 w-3.5" />} label="Tanggal">
                {fmtLocalDateDDMMYYYY(r.tanggal)}
              </Chip>

              <Chip icon={<Clock3 className="h-3.5 w-3.5" />} label="Jam">
                <JamValue start={r.jamMulai} end={r.jamSelesai} />
              </Chip>

              <div className="col-span-2">
                <Chip icon={<User2 className="h-3.5 w-3.5" />} label="Jenis" wide>
                  {r.jenis || '—'}
                </Chip>
              </div>

              <div className="col-span-2">
                <div className="flex items-center justify-between rounded-2xl border border-black/10 bg-white px-3 py-2 shadow-[0_10px_30px_rgba(0,0,0,0.04)]">
                  <span className="text-[12px] font-medium text-black/50">Status</span>
                  <StatusChip value={r.status} />
                </div>
              </div>
            </div>

            {r.keterangan && r.keterangan !== '—' ? (
              <div
                className={[
                  'rounded-2xl border border-black/15 bg-black/[0.04] p-3',
                  'text-[12px] leading-relaxed font-medium text-black/75',
                  'w-full min-w-0 overflow-hidden break-words break-all whitespace-pre-wrap',
                ].join(' ')}
              >
                {r.keterangan}
              </div>
            ) : null}
          </div>
        </Card>
      ))}

      {data.length === 0 && (
        <Card className="rounded-3xl border border-black/10 bg-white p-8 text-center text-sm font-medium text-black/60 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
          Tidak ada data untuk filter saat ini.
        </Card>
      )}
    </div>
  );
}

/* ===================== Main ===================== */

export default function EmployeeSection({
  rows,
  meta,
  loading,
  error,

  page,
  perPage,
  status,
  sort = 'created_at',
  order = 'desc',

  onChangePage,
  onChangePerPage,
  onChangeStatus,
  onChangeSort,
}: Props) {
  const isMobile = useIsMobile(768);

  const [view, setView] = useState<'cards' | 'table'>('cards');
  const effectiveView: 'cards' | 'table' = isMobile ? 'cards' : view;

  const [q, setQ] = useState('');
  const { contract } = useAuthContext();
  const level = String(contract?.position?.level?.name || '').toUpperCase();
  const showApprovalButton = ['SUPERVISOR', 'MANAGER', 'DIRECTOR', 'OWNER'].includes(level);

  const basePath = paths.absensi.izin.root;

  const tableData: Row[] = useMemo(
    () =>
      (rows || [])
        .map((r) => ({
          id: r.id,
          name: toName(r.requester),
          jenis: resolveJenis(r),
          tanggal: r.start_date,
          jamMulai: (r as any).start_time ?? null,
          jamSelesai: (r as any).end_time ?? null,
          status: String(r.status || '').toUpperCase(),
          keterangan: (r as any).note || '—',
          avatar: (r as any).requester?.avatar_url ?? null,
        }))
        .filter((x) => {
          const keyword = q.trim().toLowerCase();
          if (!keyword) return true;
          return `${x.name} ${x.id} ${x.jenis} ${x.status}`.toLowerCase().includes(keyword);
        }),
    [rows, q]
  );

  const columns: ColumnDef<Row>[] = [
    {
      accessorKey: 'name',
      header: 'Nama',
      cell: ({ row }) => {
        const r = row.original;
        return (
          <Link
            href={`${basePath}/${encodeId(r.id)}`}
            className="inline-flex max-w-[260px] items-center gap-2 hover:underline"
            title="Lihat detail izin"
          >
            <span className="truncate">{r.name}</span>
          </Link>
        );
      },
    },
    { accessorKey: 'id', header: 'ID' },
    { accessorKey: 'jenis', header: 'Jenis' },
    {
      accessorKey: 'tanggal',
      header: 'Tanggal',
      cell: ({ row }) => fmtLocalDateDDMMYYYY(row.original.tanggal),
    },
    {
      accessorKey: 'jamMulai',
      header: 'Jam',
      cell: ({ row }) => <JamValue start={row.original.jamMulai} end={row.original.jamSelesai} />,
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => <StatusChip value={row.original.status} />,
    },
    {
      id: 'detail',
      header: '',
      cell: ({ row }) => (
        <Link
          href={`${basePath}/${encodeId(row.original.id)}`}
          className="inline-flex items-center gap-1 text-sm font-semibold text-black hover:underline"
          title="Detail"
        >
          Detail <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      {/* ================= Header ================= */}
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold tracking-tight text-black">Izin</h2>
          <p className="text-sm font-medium text-black/50">Ringkasan & daftar pengajuan izin.</p>
        </div>

        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:justify-end">
          {/* ✅ UPDATED: showApproval */}
          {showApprovalButton && (
            <Button asChild variant="black" className="col-span-2 h-10 sm:col-span-1">
              <Link href={paths.absensi.izin.approval}>
                <NotepadText className="mr-2 h-4 w-4" />
                Persetujuan
              </Link>
            </Button>
          )}
          <Button asChild variant="black" className="col-span-2 h-10 sm:col-span-1">
            <Link href={paths.absensi.izin.add}>
              <Plus className="mr-2 h-4 w-4" />
              Ajukan Izin
            </Link>
          </Button>

          {!isMobile && (
            <div className="col-span-2 inline-flex h-10 overflow-hidden rounded-xl border border-black/10 bg-white shadow-sm sm:col-auto">
              <button
                type="button"
                onClick={() => setView('cards')}
                aria-pressed={view === 'cards'}
                className={[
                  'inline-flex items-center gap-1.5 px-3 text-sm font-semibold transition',
                  'focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:outline-none',
                  view === 'cards' ? 'bg-black text-white' : 'text-black/70 hover:bg-black/[0.03]',
                ].join(' ')}
                title="Cards"
              >
                <LayoutGrid className="h-4 w-4" />
                <span className="hidden sm:inline">Cards</span>
              </button>

              <button
                type="button"
                onClick={() => setView('table')}
                aria-pressed={view === 'table'}
                className={[
                  'inline-flex items-center gap-1.5 border-l border-black/10 px-3 text-sm font-semibold transition',
                  'focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:outline-none',
                  view === 'table' ? 'bg-black text-white' : 'text-black/70 hover:bg-black/[0.03]',
                ].join(' ')}
                title="Table"
              >
                <TableIcon className="h-4 w-4" />
                <span className="hidden sm:inline">Table</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ================= Filters (responsive) ================= */}
      <Card className="rounded-3xl border border-black/10 bg-white p-3 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
        <div className="grid gap-2 md:grid-cols-[1fr_auto] md:items-center">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-black/40" />
            <Input
              placeholder="Cari nama / ID / jenis / status…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="h-10 rounded-2xl border-black/10 pl-9"
            />
          </div>

          <div className="grid grid-cols-2 gap-2 md:grid-cols-[170px_190px_170px]">
            <Select
              value={status ?? 'ALL'}
              onValueChange={(v) => onChangeStatus(v === 'ALL' ? undefined : v)}
            >
              <SelectTrigger className="h-10 rounded-2xl border-black/10">
                <SelectValue placeholder="Semua status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua status</SelectItem>
                <SelectItem value="SUBMITTED">Submitted</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="APPROVED">Approved</SelectItem>
                <SelectItem value="REJECTED">Rejected</SelectItem>
                <SelectItem value="DONE">Done</SelectItem>
                <SelectItem value="CANCELLED">Cancelled</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={`${sort}:${order}`}
              onValueChange={(v) => {
                const [s, o] = v.split(':') as [string, 'asc' | 'desc'];
                onChangeSort(s, o);
              }}
            >
              <SelectTrigger className="h-10 rounded-2xl border-black/10">
                <SelectValue placeholder="Urutkan" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="created_at:desc">Terbaru</SelectItem>
                <SelectItem value="created_at:asc">Terlama</SelectItem>
                <SelectItem value="start_date:desc">Tanggal Izin (↓)</SelectItem>
                <SelectItem value="start_date:asc">Tanggal Izin (↑)</SelectItem>
              </SelectContent>
            </Select>

            <Select value={String(perPage)} onValueChange={(v) => onChangePerPage(Number(v))}>
              <SelectTrigger className="h-10 rounded-2xl border-black/10">
                <SelectValue placeholder="Per halaman" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="5">5 / halaman</SelectItem>
                <SelectItem value="10">10 / halaman</SelectItem>
                <SelectItem value="20">20 / halaman</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </Card>

      {/* ================= Content ================= */}
      {effectiveView === 'cards' ? (
        <ModernCards data={tableData} basePath={basePath} />
      ) : (
        <Card className="overflow-hidden rounded-3xl border border-black/10 bg-white p-0 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
          <div className="border-b border-black/10 p-4">
            <div className="text-sm font-semibold text-black">Daftar Pengajuan</div>
            <div className="mt-1 text-xs font-medium text-black/45">
              Klik nama untuk membuka detail izin.
            </div>
          </div>
          <DataTable columns={columns} data={tableData} filterField="name" />
        </Card>
      )}

      {/* ================= Pagination ================= */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-xs font-medium text-black/45">
          {loading
            ? 'Memuat…'
            : meta
              ? `Halaman ${meta.page} dari ${meta.total_pages} • Total ${meta.total} data`
              : null}
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
          <Button
            variant="outline-general"
            className="h-10"
            disabled={loading || !(meta?.has_prev || page > 1)}
            onClick={() => onChangePage(Math.max(1, page - 1))}
          >
            Prev
          </Button>

          <Button
            variant="outline-general"
            className="h-10"
            disabled={loading || !(meta?.has_next || (meta && page < meta.total_pages))}
            onClick={() => onChangePage(page + 1)}
          >
            Next
          </Button>
        </div>
      </div>

      {error ? (
        <Card className="rounded-3xl border border-rose-300 bg-rose-50 p-3 text-sm font-semibold text-rose-700">
          Terjadi kesalahan saat memuat data izin.
        </Card>
      ) : null}
    </div>
  );
}
