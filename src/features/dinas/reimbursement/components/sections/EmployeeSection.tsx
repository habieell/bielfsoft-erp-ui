// ui-hris\src\features\dinas\reimbursement\components\sections\EmployeeSection.tsx

'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  LayoutGrid,
  LayoutList,
  Search,
  X,
  CalendarDays,
  MapPin,
  Wallet,
  ReceiptText,
  ChevronDown,
} from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

import type {
  Reimbursement,
  ReimbursementListQuery,
  PageMeta,
  SortOrder,
} from '@/types/reimbursement';
import { fmtLocalDateDDMMYYYY } from '@/utils/datetime';

/* ================= helpers ================= */

type ViewMode = 'table' | 'cards';

function safeText(v: any) {
  return String(v ?? '').trim();
}
function up(v: any) {
  return safeText(v).toUpperCase();
}

function toDateStr(v: any) {
  const s = safeText(v);
  if (!s) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return `${s}T00:00:00Z`;
  return s;
}

function fmtDDMMYYYY(v: any) {
  const s = toDateStr(v);
  if (!s) return '—';
  try {
    return fmtLocalDateDDMMYYYY(s);
  } catch {
    return '—';
  }
}

function moneyIDR(amount?: number | null) {
  if (amount == null || Number.isNaN(Number(amount))) return '—';
  const n = Number(amount);
  try {
    return `Rp ${new Intl.NumberFormat('id-ID').format(n)}`;
  } catch {
    return `Rp ${n}`;
  }
}

function sumNumber(arr: any[], pick: (x: any) => any) {
  return (arr || []).reduce((acc, x) => {
    const n = Number(pick(x));
    return acc + (Number.isFinite(n) ? n : 0);
  }, 0);
}

function mapStatusToBadgeVariant(status?: string) {
  const v = up(status);

  switch (v) {
    case 'PAID':
      return { variant: 'success' as const, label: 'PAID' };
    case 'APPROVED':
      return { variant: 'green' as const, label: 'APPROVED' };
    case 'PENDING':
    case 'PENDING_APPROVAL':
    case 'SUBMITTED':
      return { variant: 'pending' as const, label: v };
    case 'REJECTED':
      return { variant: 'danger' as const, label: 'REJECTED' };
    case 'CANCELED':
      return { variant: 'grey-500' as const, label: 'CANCELED' };
    case 'DRAFT':
      return { variant: 'outline' as const, label: 'DRAFT' };
    case 'VERIFIED':
      return { variant: 'blue' as const, label: 'VERIFIED' };
    default:
      return { variant: 'outline' as const, label: v || '—' };
  }
}

function StatChip({
  icon: Icon,
  label,
  value,
  title,
}: {
  icon: any;
  label: string;
  value: string;
  title?: string;
}) {
  return (
    <div className="flex min-w-0 items-start gap-2 rounded-2xl border border-black/10 bg-white px-3 py-2 shadow-[0_10px_30px_rgba(0,0,0,0.04)]">
      <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-2xl bg-black/[0.04]">
        <Icon className="h-4 w-4 text-black/60" />
      </span>
      <div className="min-w-0">
        <div className="text-[11px] font-semibold text-black/45">{label}</div>
        <div
          className="mt-0.5 min-w-0 text-[13px] leading-tight font-semibold break-words text-black tabular-nums"
          title={title ?? value}
        >
          {value}
        </div>
      </div>
    </div>
  );
}

/* ================= row mapping ================= */

type Row = {
  id: string;
  dateLabel: string;
  typeName: string;
  destination: string;
  totalAmount: number;
  status: string;
  note?: string;
};

function pickTripFromReimbursement(r: any) {
  return r?.trip ?? r?.request ?? r?.business_trip ?? r?.businessTrip ?? null;
}

function pickTypeNameFromTrip(trip: any) {
  return (
    safeText(trip?.type_info?.name) ||
    safeText(trip?.type?.name) ||
    safeText(trip?.trip_type?.name) ||
    safeText(trip?.kind) ||
    'Dinas'
  );
}

function pickDestinationFromTrip(trip: any) {
  return (
    safeText(trip?.trip_detail?.trip_destination) ||
    safeText(trip?.trip_detail?.destination) ||
    safeText(trip?.destination) ||
    safeText(trip?.trip_destination) ||
    '—'
  );
}

function computeTotalFromReimbursement(r: any) {
  const items =
    (Array.isArray(r?.items) && r.items) ||
    (Array.isArray(r?.expenses) && r.expenses) ||
    (Array.isArray(r?.reimbursement_items) && r.reimbursement_items) ||
    [];

  const total = sumNumber(items, (x: any) => x?.amount ?? x?.expense_amount ?? x?.value);

  const fallback =
    Number(r?.total_amount ?? r?.total ?? r?.grand_total ?? r?.amount_total ?? 0) || 0;

  return total > 0 ? total : fallback;
}

/* ================= cards view ================= */

function ReimbursementCard({ item, onDetail }: { item: Row; onDetail: (id: string) => void }) {
  const { variant, label } = mapStatusToBadgeVariant(item.status);

  return (
    <Card
      className="group overflow-hidden rounded-3xl border border-black/10 bg-white p-0 shadow-[0_14px_40px_rgba(0,0,0,0.06)] transition hover:-translate-y-[1px] hover:shadow-[0_18px_55px_rgba(0,0,0,0.10)]"
      role="button"
      tabIndex={0}
      onClick={() => item.id && onDetail(item.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') item.id && onDetail(item.id);
      }}
    >
      {/* HEADER */}
      <div className="border-b border-black/10 bg-black/[0.04] px-4 py-3">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="truncate text-[14px] font-semibold text-black">{item.typeName}</div>
                <div className="mt-1 text-[11px] font-medium text-black/45">
                  <span className="mr-1 font-semibold text-black/50">ID:</span>
                  <span className="tabular-nums">{item.id}</span>
                </div>
              </div>

              <Badge variant={variant as any} size="small" className="shrink-0">
                {label}
              </Badge>
            </div>
          </div>
        </div>
      </div>

      {/* BODY */}
      <div className="space-y-3 p-4">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <StatChip icon={CalendarDays} label="Tanggal" value={item.dateLabel || '—'} />
          <StatChip icon={ChevronDown} label="Jenis" value={item.typeName || '—'} />
          <div className="sm:col-span-2">
            <StatChip icon={MapPin} label="Tujuan" value={item.destination || '—'} />
          </div>
          <div className="sm:col-span-2">
            <StatChip icon={Wallet} label="Total" value={moneyIDR(item.totalAmount)} />
          </div>

          {item.note ? (
            <div className="sm:col-span-2">
              <StatChip icon={ReceiptText} label="Note" value={item.note} />
            </div>
          ) : null}
        </div>

        <div className="flex justify-end">
          <Button
            size="large"
            variant="black"
            className="h-10 rounded-2xl px-4"
            onClick={(e) => {
              e.stopPropagation();
              item.id && onDetail(item.id);
            }}
            disabled={!item.id}
          >
            Detail
          </Button>
        </div>
      </div>
    </Card>
  );
}

/* ================= table view ================= */

function DesktopTable({ rows, onDetail }: { rows: Row[]; onDetail: (id: string) => void }) {
  return (
    <Card className="overflow-hidden rounded-3xl border border-black/10 bg-white p-0 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
      <div className="relative overflow-x-auto">
        <table className="w-full min-w-[1100px] border-separate border-spacing-0 text-sm">
          <thead className="sticky top-0 z-10">
            <tr className="bg-black text-xs font-semibold tracking-wide text-white uppercase">
              <th className="border-b border-black/10 px-5 py-3 text-left">Tanggal</th>
              <th className="border-b border-black/10 px-5 py-3 text-left">Jenis</th>
              <th className="border-b border-black/10 px-5 py-3 text-left">Tujuan</th>
              <th className="border-b border-black/10 px-5 py-3 text-left">Total</th>
              <th className="border-b border-black/10 px-5 py-3 text-left">Status</th>
              <th className="border-b border-black/10 px-5 py-3 text-right">Aksi</th>
            </tr>
          </thead>

          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-5 py-10 text-center text-sm font-semibold text-black/45"
                >
                  Tidak ada data.
                </td>
              </tr>
            ) : (
              rows.map((it, idx) => {
                const { variant, label } = mapStatusToBadgeVariant(it.status);

                return (
                  <tr
                    key={it.id || idx}
                    className="cursor-pointer border-b border-black/5 last:border-0 hover:bg-black/[0.02]"
                    onClick={() => it.id && onDetail(it.id)}
                  >
                    <td className="px-5 py-3 text-sm font-medium text-black/70">
                      <span className="whitespace-nowrap">{it.dateLabel}</span>
                    </td>

                    <td className="px-5 py-3 text-sm font-medium text-black/70">{it.typeName}</td>

                    <td className="px-5 py-3 text-sm font-medium text-black/70">
                      <div className="max-w-[520px] truncate">{it.destination}</div>
                    </td>

                    <td className="px-5 py-3 text-sm font-medium text-black/70">
                      <div className="font-semibold text-black tabular-nums">
                        {moneyIDR(it.totalAmount)}
                      </div>
                    </td>

                    <td className="px-5 py-3">
                      <Badge variant={variant as any} size="small">
                        {label}
                      </Badge>
                    </td>

                    <td className="px-5 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                      <Button
                        size="small"
                        variant="outline-general"
                        className="rounded-2xl px-4 text-xs"
                        onClick={() => it.id && onDetail(it.id)}
                        disabled={!it.id}
                      >
                        Detail
                      </Button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

/* ===================== Props ===================== */

type Props = {
  rows: Reimbursement[];
  meta?: PageMeta;
  loading?: boolean;
  error?: any;

  page: number;
  perPage: number;
  status?: string;

  sort?: ReimbursementListQuery['sort'];
  order?: SortOrder;

  startDate?: string;
  endDate?: string;

  onChangePage: (n: number) => void;
  onChangePerPage: (n: number) => void;
  onChangeStatus: (s?: string) => void;
  onChangeSort: (sort: ReimbursementListQuery['sort'], order: SortOrder) => void;

  onChangeStartDate?: (v?: string) => void;
  onChangeEndDate?: (v?: string) => void;
};

const BASE_PATH = '/dinas/reimbursement';
const RELATED_TRIP_PATH = '/dinas/pengajuan';

/* ================= component ================= */

export default function EmployeeSection({
  rows,
  meta,
  loading,
  error,
  page,
  onChangePage,
  onChangePerPage,
  onChangeStatus,
  onChangeStartDate,
  onChangeEndDate,
  onChangeSort,
}: Props) {
  const router = useRouter();

  const [q, setQ] = useState('');
  const [view, setView] = useState<ViewMode>('table');

  const tableData: Row[] = useMemo(() => {
    const list = (rows || []).map((r: any) => {
      const trip = pickTripFromReimbursement(r);

      const start = trip?.start_date ?? trip?.startDate ?? null;
      const end = trip?.end_date ?? trip?.endDate ?? null;

      const dateLabel =
        start || end
          ? start && end && fmtDDMMYYYY(start) === fmtDDMMYYYY(end)
            ? fmtDDMMYYYY(start)
            : `${start ? fmtDDMMYYYY(start) : '—'}${end ? ` – ${fmtDDMMYYYY(end)}` : ''}`
          : trip?.created_at
            ? fmtDDMMYYYY(trip.created_at)
            : r?.created_at
              ? fmtDDMMYYYY(r.created_at)
              : '—';

      const typeName = pickTypeNameFromTrip(trip);
      const destination = pickDestinationFromTrip(trip);

      const note = safeText(trip?.note || r?.note || r?.remarks || '');

      const statusVal =
        safeText(r?.status) ||
        safeText(r?.trip_reimbursement?.status) ||
        safeText(r?.reimbursement_status) ||
        safeText(trip?.trip_reimbursement?.status) ||
        safeText(trip?.status) ||
        '';

      return {
        id: safeText(r?.id),
        dateLabel,
        typeName,
        destination,
        totalAmount: computeTotalFromReimbursement(r),
        status: up(statusVal),
        note: note || undefined,
      } as Row;
    });

    const s = q.trim().toLowerCase();
    if (!s) return list;

    return list.filter((it) =>
      `${it.id} ${it.dateLabel} ${it.typeName} ${it.destination} ${it.status} ${it.note || ''}`
        .toLowerCase()
        .includes(s)
    );
  }, [rows, q]);

  const goToDetail = (id: string) => router.push(`${BASE_PATH}/${encodeURIComponent(id)}`);

  const clearFilter = () => {
    setQ('');
    onChangeStatus(undefined);
    onChangeStartDate?.(undefined);
    onChangeEndDate?.(undefined);
    onChangeSort('created_at', 'desc');
    onChangePerPage(10);
    onChangePage(1);
  };

  // ✅ cuma pakai PageMeta yang valid (camelCase)
  const totalPages = Number(meta?.totalPages ?? 1);
  const currentPage = Number(meta?.page ?? page);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold tracking-tight text-black">Reimbursement</h2>
          <p className="text-sm font-medium text-black/50">
            Daftar reimbursement dinas yang kamu ajukan / miliki aksesnya.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Toggle ONLY desktop */}
          <div className="hidden h-10 overflow-hidden rounded-2xl border border-black/10 bg-white shadow-sm lg:inline-flex">
            <button
              type="button"
              onClick={() => setView('table')}
              aria-pressed={view === 'table'}
              className={[
                'inline-flex items-center justify-center gap-1.5 px-3 text-sm font-semibold transition',
                'focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:outline-none',
                view === 'table' ? 'bg-black text-white' : 'text-black/70 hover:bg-black/[0.03]',
              ].join(' ')}
            >
              <LayoutList className="h-4 w-4" />
              <span className="hidden xl:inline">Table</span>
            </button>

            <button
              type="button"
              onClick={() => setView('cards')}
              aria-pressed={view === 'cards'}
              className={[
                'inline-flex items-center justify-center gap-1.5 border-l border-black/10 px-3 text-sm font-semibold transition',
                'focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:outline-none',
                view === 'cards' ? 'bg-black text-white' : 'text-black/70 hover:bg-black/[0.03]',
              ].join(' ')}
            >
              <LayoutGrid className="h-4 w-4" />
              <span className="hidden xl:inline">Cards</span>
            </button>
          </div>
        </div>
      </div>

      {/* Filter bar (same style) */}
      <Card className="rounded-3xl border border-black/10 bg-white p-3 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex-1 space-y-1">
            <div className="text-sm font-semibold text-black/70">Cari reimbursement</div>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-black/35" />
              <Input
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  onChangePage(1);
                }}
                placeholder="Cari ID / jenis / tujuan / status / note…"
                className="h-10 w-full rounded-2xl border border-black/10 pl-9 text-sm font-medium text-black/80 shadow-sm focus-visible:ring-2 focus-visible:ring-black/20"
              />
            </div>
          </div>

          <div className="lg:pt-[22px]">
            <Button
              type="button"
              variant="outline-general"
              className="h-10 w-full rounded-2xl lg:w-auto"
              disabled={!q}
              onClick={clearFilter}
            >
              <X className="mr-2 h-4 w-4" />
              Clear
            </Button>
          </div>
        </div>
      </Card>

      {/* Error */}
      {error && !loading ? (
        <Card className="rounded-3xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-700">
          Terjadi kesalahan saat memuat data reimbursement.
        </Card>
      ) : null}

      {/* Content */}
      {loading ? (
        <Card className="rounded-3xl border border-black/10 bg-white px-4 py-6 text-sm font-semibold text-black/55 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
          Loading…
        </Card>
      ) : tableData.length === 0 ? (
        <Card className="rounded-3xl border border-black/10 bg-white px-4 py-6 text-sm font-semibold text-black/55 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
          Tidak ada data.
        </Card>
      ) : (
        <>
          {/* Mobile ALWAYS cards */}
          <div className="grid gap-3 sm:grid-cols-2 lg:hidden">
            {tableData.map((it) => (
              <ReimbursementCard key={it.id} item={it} onDetail={goToDetail} />
            ))}
          </div>

          {/* Desktop toggle */}
          <div className="hidden lg:block">
            {view === 'cards' ? (
              <div className="grid gap-3 xl:grid-cols-3 2xl:grid-cols-4">
                {tableData.map((it) => (
                  <ReimbursementCard key={it.id} item={it} onDetail={goToDetail} />
                ))}
              </div>
            ) : (
              <DesktopTable rows={tableData} onDetail={goToDetail} />
            )}
          </div>
        </>
      )}

      {/* Pagination */}
      {totalPages > 1 ? (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-sm font-medium text-black/55">
            Halaman <span className="font-semibold text-black">{currentPage}</span> dari{' '}
            <span className="font-semibold text-black">{totalPages}</span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="small"
              variant="outline-general"
              className="rounded-2xl"
              disabled={currentPage <= 1 || !!loading}
              onClick={() => onChangePage(currentPage - 1)}
            >
              Prev
            </Button>
            <Button
              size="small"
              variant="outline-general"
              className="rounded-2xl"
              disabled={currentPage >= totalPages || !!loading}
              onClick={() => onChangePage(currentPage + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}

      <div className="text-xs font-medium text-black/45">
        Mau cek detail dinas terkait? buka dari pengajuan:{' '}
        <Link className="font-semibold text-black hover:underline" href={RELATED_TRIP_PATH}>
          /dinas/pengajuan
        </Link>
      </div>
    </div>
  );
}
