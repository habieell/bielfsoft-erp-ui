// ui-hris/src/features/dinas/pengajuan/components/sections/EmployeeSection.tsx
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
  MapPin,
  Wallet,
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
import { encodeId } from '@/utils/encode';
import { paths } from '@/routes/paths';
import type { BusinessTrip, BusinessTripListQuery, PageMeta, SortOrder } from '@/types/dinas';
import { fmtLocalDateDDMMYYYY } from '@/utils/datetime';
import { useAuthContext } from '@/auth/hooks';

/* ===================== Hooks ===================== */

function useIsMobile(breakpointPx = 640) {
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

function safeText(v: any) {
  return String(v ?? '').trim();
}

function toName(u?: BusinessTrip['requester']) {
  if (!u) return '—';
  const fn = safeText((u as any)?.first_name);
  const ln = safeText((u as any)?.last_name);
  const full = `${fn} ${ln}`.trim();
  return full || safeText((u as any)?.nip) || safeText((u as any)?.id) || '—';
}

function PeriodValue({ start, end }: { start?: string | null; end?: string | null }) {
  if (!start && !end) return <span className="opacity-70">—</span>;
  const s = start ? fmtLocalDateDDMMYYYY(start) : '';
  const e = end ? fmtLocalDateDDMMYYYY(end) : '';
  if (s && e)
    return (
      <span className="break-words whitespace-normal">
        {s} – {e}
      </span>
    );
  return <span className="break-words whitespace-normal">{s || e}</span>;
}

function MoneyValue({ amount, currency }: { amount?: number | null; currency?: string | null }) {
  if (amount == null || Number.isNaN(amount)) return <span className="opacity-70">—</span>;
  const cur = String(currency || 'IDR').toUpperCase();
  const formatted = new Intl.NumberFormat('id-ID').format(Number(amount));
  return (
    <span className="font-semibold break-words whitespace-normal text-black tabular-nums">
      {cur} {formatted}
    </span>
  );
}

/**
 * IMPORTANT: Badge component kamu ga punya variant "black"/"outline-general".
 * HIT theme => gunakan:
 * - Badge variant="default" (hitam)
 * - Badge variant="outline" (outline)
 */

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

type Props = {
  rows: BusinessTrip[];
  meta?: PageMeta;
  loading?: boolean;
  error?: any;

  page: number;
  perPage: number;
  status?: string;

  sort?: BusinessTripListQuery['sort'];
  order?: SortOrder;

  onChangePage: (n: number) => void;
  onChangePerPage: (n: number) => void;
  onChangeStatus: (s?: string) => void;
  onChangeSort: (sort: BusinessTripListQuery['sort'], order: SortOrder) => void;
  onRefresh: () => void;
};

/* ===================== UI atoms ===================== */

function Chip({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={[
        // mobile: stack biar ga kepotong
        'flex flex-col items-start gap-1',
        // desktop: row
        'sm:flex-row sm:items-center sm:justify-between sm:gap-2',
        // visual
        'rounded-2xl border border-black/15 bg-white px-3 py-2',
        'shadow-[0_12px_34px_rgba(0,0,0,0.06)]',
        // allow wrap
        'min-w-0',
      ].join(' ')}
    >
      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-black/55">
        {icon}
        {label}
      </span>

      <span
        className={[
          'w-full min-w-0 text-[13px] font-semibold text-black tabular-nums',
          // mobile: wrap, jangan truncate
          'break-words whitespace-normal',
          // desktop: boleh truncate
          'sm:w-auto sm:max-w-[260px] sm:truncate sm:whitespace-nowrap',
        ].join(' ')}
      >
        {children}
      </span>
    </div>
  );
}

/* ===================== Data resolver ===================== */

function pickNumber(...vals: any[]): number | null {
  for (const v of vals) {
    if (v == null) continue;
    const n = typeof v === 'number' ? v : Number(String(v).replace(/[^\d.-]/g, ''));
    if (!Number.isNaN(n)) return n;
  }
  return null;
}

function resolveCashAdvance(r: any): { needs: boolean; amount: number | null; currency: string } {
  const trip = r?.trip_detail ?? r?.tripDetail ?? {};

  const advancesArr: any[] =
    (Array.isArray(r?.trip_advances) && r.trip_advances) ||
    (Array.isArray(r?.tripAdvances) && r.tripAdvances) ||
    (Array.isArray(r?.advances) && r.advances) ||
    [];

  const adv0 = advancesArr[0] ?? r?.advance ?? null;

  // total amount: prefer advance.amount; fallback sum items.amount
  const advanceAmount =
    pickNumber(adv0?.amount) ??
    (Array.isArray(adv0?.items)
      ? adv0.items.reduce((acc: number, it: any) => acc + (pickNumber(it?.amount) ?? 0), 0)
      : null);

  const amount = pickNumber(
    // kalau backend suatu saat isi cash_advance_amount, tetep ke-detect
    trip?.cash_advance_amount,
    trip?.cashAdvanceAmount,
    trip?.cash_advance_total,
    trip?.cashAdvanceTotal,
    trip?.total_cash_advance,
    trip?.totalCashAdvance,

    // ✅ ini yang missing di code lo
    advanceAmount
  );

  const needs =
    !!trip?.needs_cash_advance ||
    !!trip?.needsCashAdvance ||
    advancesArr.length > 0 ||
    !!r?.advance ||
    amount != null;

  const currency =
    String(
      trip?.currency_code ??
        trip?.currencyCode ??
        adv0?.currency_code ??
        adv0?.currencyCode ??
        'IDR'
    ).toUpperCase() || 'IDR';

  return { needs, amount, currency };
}

/* ===================== Modern Cards ===================== */

const BASE_PATH = '/dinas/pengajuan';
const APPROVAL_PATH = '/dinas/persetujuan-manager';

function ModernCards({ data }: { data: Row[]; basePath: string }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {data.map((r) => (
        <Card
          key={r.id}
          className="group overflow-hidden rounded-3xl border border-black/10 bg-white p-0 shadow-[0_14px_40px_rgba(0,0,0,0.06)] transition hover:-translate-y-[1px] hover:shadow-[0_18px_55px_rgba(0,0,0,0.10)]"
        >
          <div className="flex items-center gap-3 border-b border-black/10 bg-black/[0.04] px-4 py-3">
            <div className="min-w-0">
              <div className="truncate text-[14px] font-semibold text-black">{r.requesterName}</div>
            </div>

            <Link
              href={`${paths.dinas.pengajuanDinas}/${encodeId(r.id)}`}
              className="ml-auto inline-flex items-center gap-1 rounded-full border border-black/10 bg-black px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm transition hover:bg-black hover:text-white"
              title="Detail"
            >
              Detail <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="space-y-3 p-4">
            {/* FIX utama: mobile 1 kolom => periode gak kepotong */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Chip icon={<MapPin className="h-3.5 w-3.5" />} label="Tujuan">
                {r.destination || '—'}
              </Chip>

              <Chip icon={<CalendarDays className="h-3.5 w-3.5" />} label="Periode">
                <PeriodValue start={r.startDate} end={r.endDate} />
              </Chip>

              <Chip icon={<Wallet className="h-3.5 w-3.5" />} label="Biaya">
                {r.needsCashAdvance ? (
                  <MoneyValue amount={r.cashAdvanceAmount} currency={r.currencyCode ?? 'IDR'} />
                ) : (
                  <Badge variant="outline" size="small">
                    Tidak ada
                  </Badge>
                )}
              </Chip>

              <div className="sm:col-span-1">
                <div className="flex items-center justify-between rounded-2xl border border-black/10 bg-white px-3 py-2 shadow-[0_10px_30px_rgba(0,0,0,0.04)]">
                  <span className="text-[12px] font-medium text-black/50">Status</span>

                  <Badge
                    variant={
                      r.status === 'APPROVED' ? 'green' : r.status === 'REJECTED' ? 'red' : 'blue'
                    }
                  >
                    {r.status}
                  </Badge>
                </div>
              </div>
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

/* ===================== Main ===================== */

export default function EmployeeSection({
  rows,
  meta,
  loading,
  error,

  page,
  perPage,
  status,

  onChangePage,
  onChangePerPage,
  onChangeStatus,
}: Props) {
  const isMobile = useIsMobile(640);

  // desktop bisa toggle, mobile auto cards
  const [view, setView] = useState<'cards' | 'table'>('cards');
  const effectiveView: 'cards' | 'table' = isMobile ? 'cards' : view;

  const [q, setQ] = useState('');
  const { contract } = useAuthContext();
  const level = contract?.position?.level?.name;

  // guard: mobile selalu cards
  useEffect(() => {
    if (isMobile && view !== 'cards') setView('cards');
  }, [isMobile, view]);

  const tableData: Row[] = useMemo(() => {
    return (rows || [])
      .map((r) => {
        const trip: any = (r as any)?.trip_detail ?? (r as any)?.tripDetail ?? {};
        const cash = resolveCashAdvance(r);

        return {
          id: r.id,
          requesterName: toName(r.requester ?? (r as any)?.user),
          destination: trip?.trip_destination ?? trip?.tripDestination ?? '—',
          startDate: r.start_date,
          endDate: r.end_date,
          status: String(r.status || '').toUpperCase(),
          needsCashAdvance: cash.needs,
          cashAdvanceAmount: cash.amount,
          currencyCode: cash.currency,
        };
      })
      .filter((x) => {
        const keyword = q.trim().toLowerCase();
        if (!keyword) return true;
        return `${x.requesterName} ${x.id} ${x.destination} ${x.status}`
          .toLowerCase()
          .includes(keyword);
      });
  }, [rows, q]);

  const columns: ColumnDef<Row>[] = [
    {
      accessorKey: 'requesterName',
      header: 'Nama',
      cell: ({ row }) => {
        const r = row.original;
        return (
          <Link
            href={`${BASE_PATH}/${encodeURIComponent(r.id)}`}
            className="inline-flex max-w-[260px] items-center gap-2 hover:underline"
            title="Lihat detail dinas"
          >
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
      cell: ({ row }) => {
        const status = row.original.status;

        return (
          <Badge variant={status === 'APPROVED' ? 'green' : status === 'REJECTED' ? 'red' : 'blue'}>
            {status}
          </Badge>
        );
      },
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
          href={`${paths.dinas.pengajuanDinas}/${encodeId(row.original.id)}`}
          className="inline-flex items-center gap-1 text-sm font-semibold text-black hover:underline"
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

  return (
    <div className="space-y-4">
      {/* ================= Header ================= */}
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold tracking-tight text-black">Dinas</h2>
          <p className="text-sm font-medium text-black/50">Ringkasan & daftar pengajuan dinas.</p>
        </div>

        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:justify-end">
          {(level === 'MANAGER' ||
            level === 'DIRECTOR' ||
            level === 'SUPERVISOR' ||
            level === 'OWNER') && (
            <Button asChild variant="black" className="col-span-2 h-10 sm:col-span-1">
              <Link href={APPROVAL_PATH}>
                <NotepadText className="mr-2 h-4 w-4" />
                Persetujuan
              </Link>
            </Button>
          )}

          <Button asChild variant="black" className="col-span-2 h-10 sm:col-span-1">
            <Link href={`${BASE_PATH}/add`}>
              <Plus className="mr-2 h-4 w-4" />
              Ajukan Dinas
            </Link>
          </Button>

          {/* toggle: desktop only */}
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

      {/* ================= Filters (MINIMAL) ================= */}
      <Card className="rounded-3xl border border-black/10 bg-white p-3 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
        <div className="grid gap-2 md:grid-cols-[1fr_auto] md:items-center">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-black/40" />
            <Input
              placeholder="Cari nama / tujuan / status…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="h-10 rounded-2xl border-black/10 pl-9"
            />
          </div>

          <div className="grid grid-cols-2 gap-2 md:grid-cols-[200px_170px]">
            <Select
              value={status ?? 'ALL'}
              onValueChange={(v) => onChangeStatus(v === 'ALL' ? undefined : v)}
            >
              <SelectTrigger className="h-10 rounded-2xl border-black/10">
                <SelectValue placeholder="Semua status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua status</SelectItem>
                <SelectItem value="DRAFT">Draft</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="APPROVED">Approved</SelectItem>
                <SelectItem value="REJECTED">Rejected</SelectItem>
                <SelectItem value="CANCELED">Canceled</SelectItem>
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
        <ModernCards data={tableData} basePath={BASE_PATH} />
      ) : (
        <Card className="overflow-hidden rounded-3xl border border-black/10 bg-white p-0 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
          <div className="border-b border-black/10 p-4">
            <div className="text-sm font-semibold text-black">Daftar Pengajuan</div>
            <div className="mt-1 text-xs font-medium text-black/45">
              Klik nama untuk membuka detail dinas.
            </div>
          </div>
          <DataTable columns={columns} data={tableData} filterField="requesterName" />
        </Card>
      )}

      {/* ================= Pagination ================= */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-xs font-medium text-black/45">
          {loading ? 'Memuat…' : `Halaman ${currentPage} dari ${totalPages} • Total ${total} data`}
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
          <Button
            variant="outline-general"
            className="h-10"
            disabled={loading || !hasPrev}
            onClick={() => onChangePage(Math.max(1, currentPage - 1))}
          >
            Prev
          </Button>

          <Button
            variant="outline-general"
            className="h-10"
            disabled={loading || !hasNext}
            onClick={() => onChangePage(currentPage + 1)}
          >
            Next
          </Button>
        </div>
      </div>

      {error ? (
        <Card className="rounded-3xl border border-black/10 bg-white p-3 text-sm font-semibold text-black/70 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
          Terjadi kesalahan saat memuat data dinas.
        </Card>
      ) : null}
    </div>
  );
}
