// ui-hris/src/features/absensi/pages/cuti/components/sections/EmployeeSection.tsx

'use client';

import React, { useMemo, useState, useEffect } from 'react';
import Link from 'next/link';
import type { ColumnDef } from '@tanstack/react-table';
import {
  CalendarDays,
  ExternalLink,
  LayoutGrid,
  Table as TableIcon,
  Plus,
  NotepadText,
  Search,
  Clock3,
  BadgeCheck,
} from 'lucide-react';

import { paths } from '@/routes/paths';
import { useAuthContext } from '@/auth/hooks';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { DataTable } from '@/components/custom/table/data-table';

import type { Leave } from '@/types/leave';
import { resolveLeaveTypeGeneric } from '@/types/leave';
import { fmtLocalDateDDMMYYYY } from '@/utils/datetime';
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

/* ===================== Helpers ===================== */

function statusClass(v?: string) {
  const s = (v || '').toUpperCase();
  switch (s) {
    case 'APPROVED':
    case 'DONE':
      return 'bg-success-light text-success ring-success/20';
    case 'PENDING':
      return 'bg-light-orange text-black/70 ring-black/10';
    case 'SUBMITTED':
      return 'bg-light-blue text-black/70 ring-black/10';
    case 'REJECTED':
      return 'bg-danger-light text-danger ring-danger/20';
    case 'CANCELLED':
      return 'bg-gray-400 text-gray ring-black/10';
    default:
      return 'bg-gray-200 text-gray ring-black/10';
  }
}

function StatusChip({ value }: { value?: string }) {
  const label = (value || '—').toUpperCase();
  return (
    <span
      className={[
        'inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-semibold ring-1',
        'max-w-full',
        statusClass(label),
      ].join(' ')}
    >
      <span className="inline-block h-1.5 w-1.5 rounded-full bg-current opacity-80" />
      {label}
    </span>
  );
}

/* ====== FIX: periode pakai "tanggal-tanggal" (selang-seling) ====== */

function pad2(n: number) {
  return String(n).padStart(2, '0');
}

/** normalize ISO/datetime -> YYYY-MM-DD */
function toYMD(iso?: string | null): string | null {
  if (!iso) return null;
  const s = String(iso).trim();
  if (!s) return null;

  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;

  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return null;

  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function expandRangeYMD(startIso: string, endIso: string): string[] {
  const s = toYMD(startIso);
  const e = toYMD(endIso);
  if (!s || !e) return [];

  const [sy, sm, sd] = s.split('-').map(Number);
  const [ey, em, ed] = e.split('-').map(Number);

  const a = new Date(sy, sm - 1, sd);
  const b = new Date(ey, em - 1, ed);
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return [];
  if (a.getTime() > b.getTime()) return [];

  const out: string[] = [];
  const cur = new Date(a);
  while (cur.getTime() <= b.getTime()) {
    out.push(`${cur.getFullYear()}-${pad2(cur.getMonth() + 1)}-${pad2(cur.getDate())}`);
    cur.setDate(cur.getDate() + 1);
  }
  return out;
}

/** ambil daftar tanggal cuti (selang-seling) dari berbagai kemungkinan field BE */
function extractLeaveDates(leave: any): string[] {
  if (!leave) return [];

  const rawArr =
    (Array.isArray(leave?.leave_dates) && leave.leave_dates) ||
    (Array.isArray(leave?.leaveDates) && leave.leaveDates) ||
    (Array.isArray(leave?.selected_dates) && leave.selected_dates) ||
    (Array.isArray(leave?.selectedDates) && leave.selectedDates) ||
    (Array.isArray(leave?.dates) && leave.dates) ||
    (Array.isArray(leave?.date_list) && leave.date_list) ||
    (Array.isArray(leave?.dateList) && leave.dateList) ||
    (Array.isArray(leave?.detail_dates) && leave.detail_dates) ||
    (Array.isArray(leave?.detailDates) && leave.detailDates) ||
    (Array.isArray(leave?.leave_date_details) && leave.leave_date_details) ||
    (Array.isArray(leave?.leaveDateDetails) && leave.leaveDateDetails) ||
    [];

  const out: string[] = [];

  for (const item of rawArr) {
    if (typeof item === 'string') {
      const ymd = toYMD(item);
      if (ymd) out.push(ymd);
      continue;
    }

    if (item && typeof item === 'object') {
      const dStr =
        item.date ??
        item.leave_date ??
        item.leaveDate ??
        item.value ??
        item.day ??
        item.selected ??
        null;

      if (typeof dStr === 'string') {
        const ymd = toYMD(dStr);
        if (ymd) out.push(ymd);
        continue;
      }

      const rs = item.start_date ?? item.startDate ?? null;
      const re = item.end_date ?? item.endDate ?? null;
      if (typeof rs === 'string' && typeof re === 'string') {
        out.push(...expandRangeYMD(rs, re));
      }
    }
  }

  return Array.from(new Set(out)).sort();
}

function deriveLeavePeriod(raw: any): { startDate: string; endDate: string } {
  const dates = extractLeaveDates(raw);
  if (dates.length) return { startDate: dates[0], endDate: dates[dates.length - 1] };

  const startDate = toYMD(raw?.start_date ?? raw?.startDate) || '';
  const endDate = toYMD(raw?.end_date ?? raw?.endDate) || startDate || '';
  return { startDate, endDate };
}

function formatPeriodeText(raw: any): { text: string; title?: string } {
  const dates = extractLeaveDates(raw);

  if (dates.length) {
    const formatted = dates.map((d) => fmtLocalDateDDMMYYYY(d));
    const full = formatted.join(', ');

    // tampil ringkas tapi tetap “tanggal-tanggal”
    if (formatted.length <= 4) return { text: full, title: full };

    const head = formatted.slice(0, 3).join(', ');
    const tail = formatted[formatted.length - 1];
    return {
      text: `${head}, …, ${tail} (${formatted.length} hari)`,
      title: full,
    };
  }

  const { startDate, endDate } = deriveLeavePeriod(raw);
  if (!startDate) return { text: '—' };
  if (!endDate || endDate === startDate) return { text: fmtLocalDateDDMMYYYY(startDate) };

  return { text: `${fmtLocalDateDDMMYYYY(startDate)} – ${fmtLocalDateDDMMYYYY(endDate)}` };
}

function daysLabel(raw: any): string {
  // ✅ 1st priority: selang-seling (tanggal dipilih)
  const dc = Number(raw?.dateCount);
  if (Number.isFinite(dc) && dc > 0) return dc === 1 ? '1 hari' : `${dc} hari`;

  // fallback: nilai dari BE
  const d =
    raw?.days ??
    raw?.total_days ??
    raw?.totalDays ??
    raw?.total_day ??
    raw?.totalDay ??
    raw?.duration ??
    raw?.leave_days ??
    raw?.leaveDays ??
    raw?.day ??
    raw?.jumlah_hari ??
    null;

  if (d != null && !Number.isNaN(+d) && +d > 0) return +d === 1 ? '1 hari' : `${+d} hari`;

  // fallback terakhir: range start-end
  const startDate = raw?.startDate || raw?.start_date;
  const endDate = raw?.endDate || raw?.end_date;
  if (startDate && endDate) {
    const a = new Date(startDate);
    const b = new Date(endDate);
    if (!Number.isNaN(a.getTime()) && !Number.isNaN(b.getTime())) {
      const diff = Math.floor((b.getTime() - a.getTime()) / 86400000) + 1;
      if (Number.isFinite(diff) && diff > 0) return diff === 1 ? '1 hari' : `${diff} hari`;
    }
  }

  return '—';
}

/* ===================== Types ===================== */

type Row = {
  id: string;
  jenis: string;
  periodeText: string;
  periodeTitle?: string;

  startDate: string;
  endDate: string;
  dateCount?: number;
  days?: number | null;

  status: string;
  note?: string;
  createdAt?: string | null;
};

type Props = {
  rows: Leave[];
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
  wide,
  title,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
  wide?: boolean;
  title?: string;
}) {
  return (
    <div
      className={[
        'min-w-0',
        'flex flex-col items-start gap-1',
        'sm:flex-row sm:items-center sm:justify-between sm:gap-2',
        'rounded-2xl border border-black/15 bg-white px-3 py-2',
        'shadow-[0_12px_34px_rgba(0,0,0,0.06)]',
      ].join(' ')}
    >
      <span className="inline-flex min-w-0 items-center gap-1.5 text-[11px] font-semibold text-black/55">
        {icon}
        <span className="truncate">{label}</span>
      </span>

      <span
        title={title}
        className={[
          'w-full min-w-0 text-[13px] font-semibold text-black tabular-nums',
          '[overflow-wrap:anywhere] break-words whitespace-pre-wrap',
          'sm:w-auto sm:truncate sm:whitespace-nowrap',
          wide ? 'sm:max-w-none' : 'sm:max-w-[260px]',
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
          className="group min-w-0 overflow-hidden rounded-3xl border border-black/10 bg-white p-0 shadow-[0_14px_40px_rgba(0,0,0,0.06)] transition hover:-translate-y-[1px] hover:shadow-[0_18px_55px_rgba(0,0,0,0.10)]"
        >
          {/* header */}
          <div className="flex min-w-0 items-center gap-3 border-b border-black/10 bg-black/[0.04] px-4 py-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-black/10 bg-white">
              <BadgeCheck className="h-5 w-5 text-black/70" />
            </div>

            <div className="min-w-0">
              <div className="truncate text-[14px] font-semibold text-black">
                {r.jenis || 'Cuti'}
              </div>
              <div className="truncate text-[11px] font-medium text-black/40">
                ID: {r.id || '—'}
              </div>
            </div>

            <Link
              href={`${basePath}/${encodeId(r.id)}`}
              className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-full border border-black/10 bg-black px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm transition hover:bg-black"
              title="Detail"
            >
              Detail <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="space-y-3 p-4">
            <div className="grid min-w-0 grid-cols-2 gap-2">
              {/* ✅ FIX: ga pake Mulai/Selesai, cuma “Periode” isi tanggal-tanggal */}
              <div className="col-span-2 min-w-0">
                <Chip
                  icon={<CalendarDays className="h-3.5 w-3.5" />}
                  label="Periode"
                  title={r.periodeTitle}
                  wide
                >
                  {r.periodeText || '—'}
                </Chip>
              </div>

              <Chip icon={<Clock3 className="h-3.5 w-3.5" />} label="Durasi">
                {daysLabel(r)}
              </Chip>

              <div className="col-span-2 min-w-0">
                <div className="flex min-w-0 items-center justify-between rounded-2xl border border-black/10 bg-white px-3 py-2 shadow-[0_10px_30px_rgba(0,0,0,0.04)]">
                  <span className="text-[12px] font-medium text-black/50">Status</span>
                  <div className="min-w-0 shrink-0">
                    <StatusChip value={r.status} />
                  </div>
                </div>
              </div>

              {r.note && r.note !== '—' ? (
                <div
                  className={[
                    'col-span-2 min-w-0 overflow-hidden',
                    'rounded-2xl border border-black/15 bg-black/[0.04] p-3',
                    'text-[12px] font-medium text-black/75',
                    '[overflow-wrap:anywhere] break-words whitespace-pre-wrap',
                  ].join(' ')}
                >
                  {r.note}
                </div>
              ) : null}
            </div>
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

/* ===================== Main Component ===================== */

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

  const basePath = paths.absensi.cuti.root;

  const tableData: Row[] = useMemo(
    () =>
      (rows || [])
        .map((r: any) => {
          // ✅ ambil list tanggal (selang-seling) sekali aja
          const dates = extractLeaveDates(r);
          const dateCount = dates.length ? dates.length : undefined;

          const { startDate, endDate } = deriveLeavePeriod(r);
          const p = formatPeriodeText(r);

          // ✅ fallback BE (dipakai kalau ga ada dates)
          const beDays = r.days ?? r.total_days ?? r.totalDays ?? null;

          return {
            id: String(r.id),
            jenis: resolveLeaveTypeGeneric(r) || 'Cuti',

            periodeText: p.text,
            periodeTitle: p.title,

            startDate,
            endDate,

            // ✅ kunci: durasi ikut jumlah tanggal yang dipilih
            dateCount,
            days: dateCount ?? beDays,

            status: (r.status || '').toString().toUpperCase(),
            note: r.note || '—',
            createdAt: r.created_at ?? r.createdAt ?? null,
          };
        })
        .filter((r) => {
          const keyword = q.trim().toLowerCase();
          if (!keyword) return true;
          return `${r.jenis} ${r.status} ${r.id}`.toLowerCase().includes(keyword);
        }),
    [rows, q]
  );

  const columns: ColumnDef<Row>[] = [
    {
      accessorKey: 'jenis',
      header: 'Jenis Cuti',
      cell: ({ row }) => (
        <Link
          href={`${basePath}/${encodeId(row.original.id)}`}
          className="inline-flex max-w-[360px] items-center gap-2 font-semibold text-black hover:underline"
          title="Detail cuti"
        >
          <span className="inline-flex size-8 items-center justify-center rounded-xl bg-black/[0.04] ring-1 ring-black/10">
            <BadgeCheck className="h-4 w-4 text-black/70" />
          </span>
          <span className="truncate">{row.original.jenis || 'Cuti'}</span>
        </Link>
      ),
    },
    {
      accessorKey: 'periodeText',
      header: 'Periode',
      cell: ({ row }) => (
        <span
          title={row.original.periodeTitle || row.original.periodeText}
          className="[overflow-wrap:anywhere] break-words whitespace-pre-wrap"
        >
          {row.original.periodeText || '—'}
        </span>
      ),
    },
    {
      accessorKey: 'days',
      header: 'Durasi',
      cell: ({ row }) => daysLabel(row.original),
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
          <h2 className="text-2xl font-semibold tracking-tight text-black">Cuti</h2>
          <p className="text-sm font-medium text-black/50">
            Riwayat & status pengajuan cuti kamu. Gunakan filter untuk menyaring data.
          </p>
        </div>

        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:justify-end">
          {showApprovalButton && (
            <Button asChild variant="black" className="col-span-2 h-10 sm:col-span-1">
              <Link href={paths.absensi.cuti.approval}>
                <NotepadText className="mr-2 h-4 w-4" />
                Persetujuan
              </Link>
            </Button>
          )}

          <Button asChild variant="black" className="col-span-2 h-10 sm:col-span-1">
            <Link href={paths.absensi.cuti.add}>
              <Plus className="mr-2 h-4 w-4" /> Ajukan Cuti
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

      {/* ================= Filters ================= */}
      <Card className="rounded-3xl border border-black/10 bg-white p-3 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
        <div className="grid gap-2 md:grid-cols-[1fr_auto] md:items-center">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-black/40" />
            <Input
              placeholder="Cari jenis / status / ID…"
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
                <SelectItem value="start_date:desc">Tanggal Cuti (↓)</SelectItem>
                <SelectItem value="start_date:asc">Tanggal Cuti (↑)</SelectItem>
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
            <div className="text-sm font-semibold text-black">Daftar Pengajuan Cuti</div>
            <div className="mt-1 text-xs font-medium text-black/45">
              Klik jenis cuti untuk membuka detail.
            </div>
          </div>
          <DataTable columns={columns} data={tableData} filterField="jenis" />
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
        <Card className="border-danger/30 bg-danger-light text-danger rounded-3xl border p-3 text-sm font-semibold">
          Terjadi kesalahan saat memuat data cuti.
        </Card>
      ) : null}
    </div>
  );
}
