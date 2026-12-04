// ui-hris/src/features/dinas/pengajuan/persetujuan-manager/components/sections/ManagerSection.tsx
'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type { ColumnDef } from '@tanstack/react-table';
import {
  CalendarDays,
  Clock3,
  ExternalLink,
  LayoutGrid,
  Table as TableIcon,
  MapPin,
  Wallet,
  ArrowLeft,
  ChevronRight,
} from 'lucide-react';

import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { DataTable } from '@/components/custom/table/data-table';
import type { BusinessTrip, BusinessTripListQuery, SortOrder } from '@/types/dinas';
import { fmtLocalDateDDMMYYYY } from '@/utils/datetime';
import usePengajuanDinasManagerList from '../../hooks/usePengajuanDinasManagerList';
import { useRouter } from 'next/navigation';
import { paths } from '@/routes/paths';

/* ===================== Helpers ===================== */

function safeText(v: any) {
  return String(v ?? '').trim();
}

function toName(u?: BusinessTrip['requester']) {
  if (!u) return '—';
  const fn = safeText((u as any)?.first_name);
  const ln = safeText((u as any)?.last_name);
  const full = `${fn} ${ln}`.trim();
  return (
    full ||
    safeText((u as any)?.full_name) ||
    safeText((u as any)?.name) ||
    safeText((u as any)?.email) ||
    safeText((u as any)?.nip) ||
    safeText((u as any)?.id) ||
    '—'
  );
}

function pickNumber(...vals: any[]): number | null {
  for (const v of vals) {
    if (v == null) continue;
    const n = typeof v === 'number' ? v : Number(String(v).replace(/[^\d.-]/g, ''));
    if (!Number.isNaN(n)) return n;
  }
  return null;
}

/**
 * Biaya (advance) resolver:
 * - sumber utama dari response: trip_advances[0].amount + currency_code
 * - fallback beberapa kandidat lain biar aman
 */
function resolveTripCost(r: any): { needs: boolean; amount: number | null; currency: string } {
  const td = r?.trip_detail ?? r?.tripDetail ?? {};
  const adv0 =
    (Array.isArray(r?.trip_advances) && r.trip_advances[0]) ||
    r?.advance ||
    (Array.isArray(r?.advances) && r.advances[0]) ||
    null;

  const amount = pickNumber(
    // ✅ ini yang ada di response lo
    adv0?.amount,

    // jaga-jaga variasi field
    adv0?.requested_amount,
    adv0?.cash_advance_amount,
    adv0?.cash_advance_total,

    // fallback dari trip detail
    td?.cash_advance_amount,
    td?.cash_advance_total,
    td?.total_cash_advance
  );

  const needs = !!td?.needs_cash_advance || !!td?.needsCashAdvance || !!adv0 || amount != null;

  const currency = String(adv0?.currency_code ?? td?.currency_code ?? 'IDR').toUpperCase() || 'IDR';

  return { needs, amount, currency };
}

function StatusChip({ value }: { value?: string }) {
  const v = String(value || '').toUpperCase();

  const map: Record<string, string> = {
    DRAFT: 'bg-slate-100 text-slate-700 ring-slate-200',
    PENDING: 'bg-amber-100 text-amber-800 ring-amber-200',
    PENDING_APPROVAL: 'bg-amber-100 text-amber-800 ring-amber-200',
    SUBMITTED: 'bg-amber-100 text-amber-800 ring-amber-200',
    APPROVED: 'bg-emerald-100 text-emerald-700 ring-emerald-200',
    REJECTED: 'bg-rose-100 text-rose-800 ring-rose-200',
    CANCELED: 'bg-gray-100 text-gray-600 ring-gray-200',
  };

  const cls = map[v] ?? 'bg-gray-100 text-gray-700 ring-gray-200';

  return (
    <span
      className={[
        'inline-flex shrink-0 items-center gap-2 rounded-full px-3 py-1 text-[11px] font-semibold ring-1',
        cls,
      ].join(' ')}
    >
      <span className="inline-block h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {v || '—'}
    </span>
  );
}

function PeriodValue({ start, end }: { start?: string | null; end?: string | null }) {
  if (!start && !end) return <span className="opacity-70">—</span>;
  const s = start ? fmtLocalDateDDMMYYYY(start) : '';
  const e = end ? fmtLocalDateDDMMYYYY(end) : '';
  if (s && e)
    return (
      <span className="whitespace-nowrap">
        {s} – {e}
      </span>
    );
  return <span className="whitespace-nowrap">{s || e}</span>;
}

function MoneyValue({ amount, currency }: { amount?: number | null; currency?: string | null }) {
  if (amount == null || Number.isNaN(amount)) return <span className="opacity-70">—</span>;
  const cur = String(currency || 'IDR').toUpperCase();
  const formatted = new Intl.NumberFormat('id-ID').format(Number(amount));
  return (
    <span className="whitespace-nowrap tabular-nums">
      {cur} {formatted}
    </span>
  );
}

/* ===================== Types ===================== */

type Row = {
  id: string;
  requesterName: string;
  destination: string;
  startDate?: string | null;
  endDate?: string | null;
  status: string;
  needsCashAdvance: boolean;
  cashAdvanceAmount?: number | null;
  currencyCode?: string | null;
};

function AvatarImg({ alt }: { alt: string }) {
  const img = '/images/avatar.svg';
  return (
    <Image
      src={img}
      alt={alt}
      width={40}
      height={40}
      className="size-10 rounded-full border border-black/10 object-cover shadow-sm"
      unoptimized
    />
  );
}

/**
 * Route manager: /dinas/persetujuan-manager
 * Detail: /dinas/persetujuan-manager/[id]
 */
const BASE_PATH = '/dinas/persetujuan-manager';

function KV({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex w-full min-w-0 items-center justify-between gap-3 overflow-hidden rounded-2xl border border-black/10 bg-white px-3 py-2 shadow-sm">
      <span className="inline-flex min-w-0 flex-1 items-center gap-2 text-[12px] font-medium text-gray-600">
        <span className="shrink-0">{icon}</span>
        <span className="truncate">{label}</span>
      </span>
      <span className="max-w-[60%] shrink-0 truncate text-right text-[13px] font-semibold text-gray-900 tabular-nums">
        {value}
      </span>
    </div>
  );
}

/* ===================== Modern card list ===================== */

function ModernCards({ data }: { data: Row[] }) {
  return (
    <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {data.map((r) => (
        <Card
          key={r.id}
          className="group w-full min-w-0 overflow-hidden rounded-3xl border border-black/10 bg-white p-0 shadow-[0_14px_40px_rgba(0,0,0,0.06)] transition hover:shadow-[0_18px_48px_rgba(0,0,0,0.09)]"
        >
          {/* header */}
          <div className="flex items-center gap-3 border-b border-black/10 bg-gray-50/60 px-4 py-3">
            <AvatarImg alt={r.requesterName} />
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-gray-900">{r.requesterName}</div>
              <div className="truncate font-mono text-[11px] text-gray-500">{r.id}</div>
            </div>

            <Link
              href={`${BASE_PATH}/${encodeURIComponent(r.id)}`}
              className="ml-auto inline-flex items-center gap-2 rounded-2xl border border-black/10 bg-white px-3 py-2 text-xs font-semibold text-gray-900 shadow-sm transition hover:bg-gray-50"
              title="Detail"
            >
              Detail
              <ExternalLink className="h-4 w-4 text-gray-600" />
            </Link>
          </div>

          {/* body */}
          <div className="space-y-3 p-4">
            <KV
              icon={<MapPin className="h-4 w-4 text-gray-600" />}
              label="Tujuan"
              value={r.destination || '—'}
            />

            <KV
              icon={<CalendarDays className="h-4 w-4 text-gray-600" />}
              label="Periode"
              value={<PeriodValue start={r.startDate} end={r.endDate} />}
            />

            <div className="flex items-center justify-between gap-3 rounded-2xl border border-black/10 bg-white px-3 py-2 shadow-sm">
              <span className="inline-flex items-center gap-2 text-[12px] font-medium text-gray-600">
                <Clock3 className="h-4 w-4 text-gray-600" />
                Status
              </span>
              <StatusChip value={r.status} />
            </div>

            <KV
              icon={<Wallet className="h-4 w-4 text-gray-600" />}
              label="Biaya"
              value={
                r.needsCashAdvance ? (
                  <MoneyValue amount={r.cashAdvanceAmount} currency={r.currencyCode ?? 'IDR'} />
                ) : (
                  <Badge variant="outline" size="small">
                    Tidak ada
                  </Badge>
                )
              }
            />

            <Link
              href={`${BASE_PATH}/${encodeURIComponent(r.id)}`}
              className="inline-flex w-full items-center justify-between rounded-2xl border border-black/10 bg-black px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-black/90"
            >
              Review Pengajuan
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
        </Card>
      ))}

      {data.length === 0 && (
        <Card className="w-full rounded-3xl border border-black/10 bg-white p-10 text-center text-sm text-gray-600 shadow-sm">
          Tidak ada data untuk filter saat ini.
        </Card>
      )}
    </div>
  );
}

/* ===================== Main ===================== */

export default function ManagerSection() {
  // NOTE: toggle disembunyiin di mobile => default cards
  const [view, setView] = useState<'cards' | 'table'>('cards');
  const [q, setQ] = useState('');
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [status, setStatus] = useState<string | undefined>(undefined);

  const [sort, setSort] = useState<BusinessTripListQuery['sort']>('created_at');
  const [order, setOrder] = useState<SortOrder>('DESC');

  const { rows, meta, loading, error } = usePengajuanDinasManagerList(true, {
    page,
    perPage,
    sort: String(sort),
    order: String(order).toLowerCase() as any,
    search: q,
  });

  const tableData: Row[] = useMemo(() => {
    return (rows || [])
      .map((r: any) => {
        const cash = resolveTripCost(r);

        return {
          id: String(r.id),
          requesterName: toName(r.requester ?? r.user),
          destination: r?.trip_detail?.trip_destination || '-',
          startDate: r?.start_date ?? null,
          endDate: r?.end_date ?? null,
          status: String(r?.status || '').toUpperCase(),
          needsCashAdvance: cash.needs,
          cashAdvanceAmount: cash.amount,
          currencyCode: cash.currency,
        };
      })
      .filter((r) => {
        const passQ = q.trim()
          ? `${r.requesterName} ${r.id} ${r.destination} ${r.status}`
              .toLowerCase()
              .includes(q.toLowerCase())
          : true;

        const passStatus = status ? r.status === String(status).toUpperCase() : true;

        return passQ && passStatus;
      });
  }, [rows, q, status]);

  const columns: ColumnDef<Row>[] = [
    {
      accessorKey: 'requesterName',
      header: 'Nama',
      cell: ({ row }) => {
        const r = row.original;
        return (
          <Link
            href={`${BASE_PATH}/${encodeURIComponent(r.id)}`}
            className="inline-flex max-w-[360px] items-center gap-2 hover:underline"
            title="Lihat detail dinas"
          >
            <AvatarImg alt={r.requesterName} />
            <span className="truncate">{r.requesterName}</span>
          </Link>
        );
      },
    },
    { accessorKey: 'destination', header: 'Tujuan' },
    {
      accessorKey: 'startDate',
      header: 'Periode',
      cell: ({ row }) => <PeriodValue start={row.original.startDate} end={row.original.endDate} />,
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => <StatusChip value={row.original.status} />,
    },
    {
      accessorKey: 'cashAdvanceAmount',
      header: 'Biaya',
      cell: ({ row }) =>
        row.original.needsCashAdvance ? (
          <MoneyValue
            amount={row.original.cashAdvanceAmount}
            currency={row.original.currencyCode}
          />
        ) : (
          <Badge variant="outline" size="small">
            Tidak ada
          </Badge>
        ),
    },
    {
      id: 'detail',
      header: '',
      cell: ({ row }) => (
        <Link
          href={`${BASE_PATH}/${encodeURIComponent(row.original.id)}`}
          className="inline-flex items-center gap-1 text-sm font-semibold text-gray-900 hover:underline"
          title="Detail"
        >
          Detail <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      ),
    },
  ];

  const total = meta?.total ?? tableData.length;
  const totalPages = meta?.totalPages ?? 1;
  const currentPage = meta?.page ?? page;

  const hasPrev = currentPage > 1;
  const hasNext = currentPage < totalPages;

  // force cards in mobile (toggle hidden anyway, but still safe)
  const effectiveView = view;

  return (
    <div className="w-full overflow-x-hidden">
      <div className="space-y-4">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <h2 className="text-2xl font-bold tracking-tight text-gray-900">Persetujuan Dinas</h2>
            <p className="text-muted-foreground text-sm">
              Daftar pengajuan dinas yang perlu kamu review sebagai atasan.
            </p>
          </div>

          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center sm:justify-end">
            <Button
              variant="outline-general"
              onClick={() => router.push(paths.dinas.pengajuanDinas)}
              className="h-10 justify-center rounded-2xl px-4 text-sm"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Kembali
            </Button>

            {/* Toggle: HIDE on mobile */}
            <div className="hidden overflow-hidden rounded-2xl border border-black/10 bg-white shadow-sm sm:inline-flex">
              <button
                type="button"
                onClick={() => setView('cards')}
                aria-pressed={view === 'cards'}
                className={[
                  'inline-flex h-10 items-center gap-2 px-4 text-sm font-semibold transition',
                  'focus-visible:ring-ring focus:outline-none focus-visible:ring-2',
                  view === 'cards'
                    ? 'bg-black text-white'
                    : 'bg-white text-gray-900 hover:bg-gray-50',
                ].join(' ')}
              >
                <LayoutGrid className="h-4 w-4" />
                Cards
              </button>

              <button
                type="button"
                onClick={() => setView('table')}
                aria-pressed={view === 'table'}
                className={[
                  'inline-flex h-10 items-center gap-2 border-l border-black/10 px-4 text-sm font-semibold transition',
                  'focus-visible:ring-ring focus:outline-none focus-visible:ring-2',
                  view === 'table'
                    ? 'bg-black text-white'
                    : 'bg-white text-gray-900 hover:bg-gray-50',
                ].join(' ')}
              >
                <TableIcon className="h-4 w-4" />
                Table
              </button>
            </div>
          </div>
        </div>

        {/* Filters */}
        <Card className="w-full min-w-0 rounded-3xl border border-black/10 bg-white p-4 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex-1">
              <Input
                placeholder="Cari nama / tujuan / status…"
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setPage(1);
                }}
                className="h-11 rounded-2xl"
              />
            </div>

            <div className="grid w-full grid-cols-2 gap-2 sm:w-auto sm:grid-cols-[180px_200px_160px]">
              <Select
                value={status ?? 'ALL'}
                onValueChange={(v) => {
                  setStatus(v === 'ALL' ? undefined : v);
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-11 rounded-2xl">
                  <SelectValue placeholder="Semua status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Semua status</SelectItem>
                  <SelectItem value="DRAFT">Draft</SelectItem>
                  <SelectItem value="PENDING">Pending</SelectItem>
                  <SelectItem value="SUBMITTED">Submitted</SelectItem>
                  <SelectItem value="APPROVED">Approved</SelectItem>
                  <SelectItem value="REJECTED">Rejected</SelectItem>
                  <SelectItem value="CANCELED">Canceled</SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={`${sort || 'created_at'}:${String(order || 'DESC').toLowerCase()}`}
                onValueChange={(v) => {
                  const [s, o] = v.split(':') as [BusinessTripListQuery['sort'], 'asc' | 'desc'];
                  const mappedOrder: SortOrder = o === 'asc' ? 'ASC' : 'DESC';
                  setSort(s);
                  setOrder(mappedOrder);
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-11 rounded-2xl">
                  <SelectValue placeholder="Urutkan" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="created_at:desc">Terbaru dibuat</SelectItem>
                  <SelectItem value="created_at:asc">Terlama dibuat</SelectItem>
                  <SelectItem value="start_date:desc">Mulai Dinas (↓)</SelectItem>
                  <SelectItem value="start_date:asc">Mulai Dinas (↑)</SelectItem>
                  <SelectItem value="end_date:desc">Selesai Dinas (↓)</SelectItem>
                  <SelectItem value="end_date:asc">Selesai Dinas (↑)</SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={String(perPage)}
                onValueChange={(v) => {
                  setPerPage(Number(v));
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-11 rounded-2xl">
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

        {/* Content */}
        <div className="space-y-4">
          {/* Mobile: ALWAYS cards */}
          <div className="sm:hidden">
            <ModernCards data={tableData} />
          </div>

          {/* Desktop: follow view */}
          <div className="hidden sm:block">
            {effectiveView === 'cards' ? (
              <ModernCards data={tableData} />
            ) : (
              <Card className="w-full min-w-0 overflow-hidden rounded-3xl border border-black/10 bg-white p-0 shadow-sm">
                <div className="border-b border-black/10 bg-gray-50/60 p-4">
                  <div className="text-sm font-semibold text-gray-900">Daftar Persetujuan</div>
                  <div className="text-xs text-gray-500">Tampilan tabel untuk analisa cepat.</div>
                </div>
                <div className="w-full overflow-x-auto">
                  <DataTable columns={columns} data={tableData} filterField="requesterName" />
                </div>
              </Card>
            )}
          </div>
        </div>

        {/* Footer pagination */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-muted-foreground text-xs">
            {loading
              ? 'Memuat…'
              : `Halaman ${currentPage} dari ${totalPages} • Total ${total} data`}
          </div>

          <div className="inline-flex w-full items-center justify-end gap-2 sm:w-auto">
            <Button
              size="small"
              variant="outline-general"
              className="h-10 rounded-2xl px-4"
              disabled={!!loading || !hasPrev}
              onClick={() => setPage(Math.max(1, currentPage - 1))}
            >
              Prev
            </Button>
            <Button
              size="small"
              variant="black"
              className="h-10 rounded-2xl px-4"
              disabled={!!loading || !hasNext}
              onClick={() => setPage(currentPage + 1)}
            >
              Next
            </Button>
          </div>
        </div>

        {error ? (
          <Card className="rounded-2xl border-rose-300 bg-rose-50 p-3 text-rose-700">
            Terjadi kesalahan saat memuat data persetujuan dinas.
          </Card>
        ) : null}
      </div>
    </div>
  );
}
