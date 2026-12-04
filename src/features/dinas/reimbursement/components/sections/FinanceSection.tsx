'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { format } from 'date-fns';
import { id as localeID } from 'date-fns/locale';
import {
  LayoutGrid,
  LayoutList,
  Search,
  X,
  RefreshCw,
  CalendarDays,
  MapPin,
  Wallet,
  ReceiptText,
  ChevronDown,
  ExternalLink,
} from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

import type { Reimbursement, PageMeta, SortOrder } from '@/types/reimbursement';

/* ================= types ================= */

type ViewMode = 'table' | 'cards';

type Props = {
  rows: Reimbursement[];
  meta?: PageMeta;

  loading: boolean;
  error: any;

  page: number;
  perPage: number;

  status?: string;
  search?: string;
  from?: string;
  to?: string;

  sort: string;
  order: SortOrder;

  onChangePage: (n: number) => void;
  onChangePerPage: (n: number) => void;
  onChangeStatus: (s?: string) => void;
  onChangeSearch: (v?: string) => void;
  onChangeDateRange: (from?: string, to?: string) => void;
  onChangeSort: (sort?: string, order?: SortOrder) => void;

  onRefresh: () => void;
};

/* ================= helpers (match realization) ================= */

function safeText(v: any) {
  return String(v ?? '').trim();
}
function up(v: any) {
  return safeText(v).toUpperCase();
}

function toID(dateStr?: string | null) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(+d)) return '';
  return format(d, 'dd MMM yyyy', { locale: localeID });
}

function money(v: any) {
  const n = Number(v);
  if (!Number.isFinite(n)) return '-';
  return new Intl.NumberFormat('id-ID').format(n);
}

function fullName(u: any) {
  const fn = safeText(u?.first_name);
  const ln = safeText(u?.last_name);
  const full = `${fn} ${ln}`.trim();
  return full || safeText(u?.full_name) || safeText(u?.name) || safeText(u?.email) || '-';
}

/** finance queue: coba ambil requester */
function getRequester(item: any) {
  return item?.requester || item?.user || item?.requester_user || item?.created_by || null;
}
function getNama(item: any) {
  return fullName(getRequester(item));
}
function getNip(item: any) {
  const u = getRequester(item);
  return safeText(u?.nip) || '—';
}
function getAvatar(item: any): string | undefined {
  const u: any = getRequester(item);
  return u?.photo_url || u?.avatar_url || u?.avatar || u?.profile_photo || undefined;
}

function getTypeName(item: any) {
  const trip = item?.trip ?? item?.request ?? item?.business_trip ?? item?.businessTrip ?? item;
  return safeText(trip?.type_info?.name || trip?.type_info?.code || trip?.type?.name || 'Dinas');
}

function getDestination(item: any) {
  const trip = item?.trip ?? item?.request ?? item?.business_trip ?? item?.businessTrip ?? item;
  return safeText(trip?.trip_detail?.trip_destination || trip?.destination || '—');
}

function getPeriod(item: any) {
  const trip = item?.trip ?? item?.request ?? item?.business_trip ?? item?.businessTrip ?? item;
  const start = toID(trip?.start_date);
  const end = toID(trip?.end_date);
  return start && end ? `${start} – ${end}` : start || end || '—';
}

/* amounts / status */

function toNum(v: unknown) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function inferReimbursementStatus(row: any): string {
  const raw = safeText(row?.trip_reimbursement?.status || row?.status);
  if (raw) return raw;

  const items = row?.trip_reimbursement?.items || [];
  if (!items.length) return 'PENDING';

  const anyApproved = items.some((i: any) => i.approved_amount != null);
  const anyPending = items.some((i: any) => safeText(i.status).toUpperCase() === 'PENDING');

  if (!anyApproved) return 'PENDING';
  if (anyPending) return 'PENDING';

  return 'APPROVED';
}

function getRequestedAmount(row: any) {
  if (row?.trip_reimbursement?.total_amount != null) {
    return toNum(row.trip_reimbursement.total_amount);
  }
  const items = row?.trip_reimbursement?.items || [];
  return items.reduce((a: number, b: any) => a + toNum(b.amount), 0);
}

function getApprovedPreview(row: any) {
  const items = row?.trip_reimbursement?.items || [];
  if (!items.length) return null;

  const hasApproved = items.some((i: any) => i.approved_amount != null);

  if (!hasApproved) {
    return {
      value: items.reduce((a: number, b: any) => a + toNum(b.amount), 0),
      isPreview: true,
    };
  }

  return {
    value: items.reduce((a: number, b: any) => a + toNum(b.approved_amount ?? 0), 0),
    isPreview: false,
  };
}

function badgeFor(statusRaw?: string) {
  const s = up(statusRaw);

  if (s.includes('PENDING')) return { variant: 'pending' as const, label: s };
  if (s.includes('APPROV')) return { variant: 'green' as const, label: 'APPROVED' };
  if (s.includes('PAID')) return { variant: 'success' as const, label: 'PAID' };
  if (s.includes('REJECT')) return { variant: 'danger' as const, label: 'REJECTED' };
  if (s.includes('VERIF')) return { variant: 'blue' as const, label: 'VERIFIED' };

  return { variant: 'outline' as const, label: s || '—' };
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

/* ================= cards view ================= */

function FinanceReimbursementCard({
  item,
  onDetail,
}: {
  item: any;
  onDetail: (id: string) => void;
}) {
  const requestId = safeText(item?.id);

  const nama = getNama(item);
  const nip = getNip(item);
  const avatar = getAvatar(item);

  const jenis = getTypeName(item);
  const tujuan = getDestination(item);
  const periode = getPeriod(item);

  const requested = getRequestedAmount(item);
  const approved = getApprovedPreview(item);

  const status = inferReimbursementStatus(item);
  const { variant, label } = badgeFor(status);

  return (
    <Card
      className="group overflow-hidden rounded-3xl border border-black/10 bg-white p-0 shadow-[0_14px_40px_rgba(0,0,0,0.06)] transition hover:-translate-y-[1px] hover:shadow-[0_18px_55px_rgba(0,0,0,0.10)]"
      role="button"
      tabIndex={0}
      onClick={() => requestId && onDetail(requestId)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') requestId && onDetail(requestId);
      }}
    >
      {/* HEADER */}
      <div className="border-b border-black/10 bg-black/[0.04] px-4 py-3">
        <div className="flex items-start gap-3">
          <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full bg-black/10">
            <Image
              src={avatar || '/images/avatar.svg'}
              alt={nama}
              width={44}
              height={44}
              className="h-11 w-11 object-cover"
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="truncate text-[14px] font-semibold text-black">{nama}</div>
                <div className="mt-1 text-[11px] font-medium text-black/45">
                  <span className="mr-1 font-semibold text-black/50">NIP:</span>
                  <span className="tabular-nums">{nip || '—'}</span>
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
          <StatChip icon={CalendarDays} label="Periode" value={periode} />
          <StatChip icon={ChevronDown} label="Jenis" value={jenis} />
          <div className="sm:col-span-2">
            <StatChip icon={MapPin} label="Tujuan" value={tujuan} />
          </div>

          <div className="sm:col-span-2">
            <StatChip icon={Wallet} label="Requested" value={`Rp ${money(requested)}`} />
          </div>

          <div className="sm:col-span-2">
            <StatChip
              icon={ReceiptText}
              label={`Approved ${approved?.isPreview ? '(preview)' : ''}`.trim()}
              value={`Rp ${money(approved?.value ?? '-')}`}
            />
          </div>
        </div>

        <div className="flex justify-end">
          <Button
            size="large"
            variant="outline-general"
            className="h-10 rounded-2xl px-4"
            onClick={(e) => {
              e.stopPropagation();
              requestId && onDetail(requestId);
            }}
            disabled={!requestId}
          >
            Review
            <ExternalLink className="ml-2 h-4 w-4" />
          </Button>
        </div>
      </div>
    </Card>
  );
}

/* ================= table view ================= */

function DesktopTable({ rows, onDetail }: { rows: any[]; onDetail: (id: string) => void }) {
  return (
    <Card className="overflow-hidden rounded-3xl border border-black/10 bg-white p-0 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
      <div className="relative overflow-x-auto">
        <table className="w-full min-w-[1200px] border-separate border-spacing-0 text-sm">
          <thead className="sticky top-0 z-10">
            <tr className="bg-black text-xs font-semibold tracking-wide text-white uppercase">
              <th className="border-b border-black/10 px-5 py-3 text-left">Karyawan</th>
              <th className="border-b border-black/10 px-5 py-3 text-left">NIP</th>
              <th className="border-b border-black/10 px-5 py-3 text-left">Jenis</th>
              <th className="border-b border-black/10 px-5 py-3 text-left">Tujuan</th>
              <th className="border-b border-black/10 px-5 py-3 text-left">Periode</th>
              <th className="border-b border-black/10 px-5 py-3 text-left">Requested</th>
              <th className="border-b border-black/10 px-5 py-3 text-left">Approved</th>
              <th className="border-b border-black/10 px-5 py-3 text-left">Status</th>
              <th className="border-b border-black/10 px-5 py-3 text-right">Aksi</th>
            </tr>
          </thead>

          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={9}
                  className="px-5 py-10 text-center text-sm font-semibold text-black/45"
                >
                  Belum ada antrian reimbursement.
                </td>
              </tr>
            ) : (
              rows.map((it, idx) => {
                const requestId = safeText(it?.id);

                const nama = getNama(it);
                const nip = getNip(it);
                const avatar = getAvatar(it);

                const jenis = getTypeName(it);
                const tujuan = getDestination(it);
                const periode = getPeriod(it);

                const requested = getRequestedAmount(it);
                const approved = getApprovedPreview(it);

                const status = inferReimbursementStatus(it);
                const { variant, label } = badgeFor(status);

                return (
                  <tr
                    key={requestId || idx}
                    className="cursor-pointer border-b border-black/5 last:border-0 hover:bg-black/[0.02]"
                    onClick={() => requestId && onDetail(requestId)}
                  >
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full bg-black/10">
                          <Image
                            src={avatar || '/images/avatar.svg'}
                            alt={nama}
                            width={36}
                            height={36}
                            className="h-9 w-9 object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="max-w-[260px] truncate text-sm font-semibold text-black">
                            {nama}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-3 text-sm font-medium text-black/70">{nip}</td>
                    <td className="px-5 py-3 text-sm font-medium text-black/70">{jenis}</td>

                    <td className="px-5 py-3 text-sm font-medium text-black/70">
                      <div className="max-w-[420px] truncate">{tujuan}</div>
                    </td>

                    <td className="px-5 py-3 text-sm font-medium text-black/70">{periode}</td>

                    <td className="px-5 py-3 text-sm font-medium text-black/70">
                      <div className="font-semibold text-black tabular-nums">
                        Rp {money(requested)}
                      </div>
                    </td>

                    <td className="px-5 py-3 text-sm font-medium text-black/70">
                      <div className="font-semibold text-black tabular-nums">
                        Rp {money(approved?.value ?? '-')}
                        {approved?.isPreview ? (
                          <span className="ml-2 text-[11px] font-semibold text-black/45">
                            (preview)
                          </span>
                        ) : null}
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
                        onClick={() => requestId && onDetail(requestId)}
                        disabled={!requestId}
                      >
                        Process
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

/* ================= component ================= */

export default function FinanceSection(props: Props) {
  const router = useRouter();

  const { rows, meta, loading, error, page, search, onChangePage, onChangeSearch, onRefresh } =
    props;

  const [view, setView] = useState<ViewMode>('table');

  const filtered = useMemo(() => {
    const s = safeText(search).toLowerCase();
    if (!s) return rows || [];

    return (rows || []).filter((it: any) => {
      const id = safeText(it?.id).toLowerCase();
      const nama = getNama(it).toLowerCase();
      const nip = getNip(it).toLowerCase();
      const tujuan = getDestination(it).toLowerCase();
      const jenis = getTypeName(it).toLowerCase();
      const status = inferReimbursementStatus(it).toLowerCase();

      return (
        id.includes(s) ||
        nama.includes(s) ||
        nip.includes(s) ||
        tujuan.includes(s) ||
        jenis.includes(s) ||
        status.includes(s)
      );
    });
  }, [rows, search]);

  const goToDetail = (id: string) => router.push(`/dinas/reimbursement/${id}`);

  const clearFilter = () => {
    onChangeSearch(undefined);
    onChangePage(1);
  };

  const totalPages = Number(meta?.totalPages ?? (meta as any)?.total_pages ?? 1);
  const currentPage = Number(meta?.page ?? (meta as any)?.current_page ?? page);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold tracking-tight text-black">
            Reimbursement (Finance)
          </h2>
          <p className="text-sm font-medium text-black/50">Queue reimbursement untuk finance.</p>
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

          <Button
            size="small"
            variant="outline-general"
            className="h-10 rounded-2xl"
            onClick={onRefresh}
            disabled={loading}
          >
            <RefreshCw className="mr-2 h-4 w-4" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Filter bar */}
      <Card className="rounded-3xl border border-black/10 bg-white p-3 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex-1 space-y-1">
            <div className="text-sm font-semibold text-black/70">Cari reimbursement</div>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-black/35" />
              <Input
                value={search ?? ''}
                onChange={(e) => {
                  onChangeSearch(e.target.value || undefined);
                  onChangePage(1);
                }}
                placeholder="Cari ID / nama / NIP / tujuan / status…"
                className="h-10 w-full rounded-2xl border border-black/10 pl-9 text-sm font-medium text-black/80 shadow-sm focus-visible:ring-2 focus-visible:ring-black/20"
              />
            </div>
          </div>

          <div className="lg:pt-[22px]">
            <Button
              type="button"
              variant="outline-general"
              className="h-10 w-full rounded-2xl lg:w-auto"
              disabled={!search}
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
          {safeText(error?.message) || 'Terjadi error'}
        </Card>
      ) : null}

      {/* Content */}
      {loading ? (
        <Card className="rounded-3xl border border-black/10 bg-white px-4 py-6 text-sm font-semibold text-black/55 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
          Loading…
        </Card>
      ) : filtered.length === 0 ? (
        <Card className="rounded-3xl border border-black/10 bg-white px-4 py-6 text-sm font-semibold text-black/55 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
          Belum ada antrian reimbursement.
        </Card>
      ) : (
        <>
          {/* Mobile ALWAYS cards */}
          <div className="grid gap-3 sm:grid-cols-2 lg:hidden">
            {filtered.map((it: any, idx: number) => (
              <FinanceReimbursementCard
                key={safeText(it?.id) || idx}
                item={it}
                onDetail={goToDetail}
              />
            ))}
          </div>

          {/* Desktop toggle */}
          <div className="hidden lg:block">
            {view === 'cards' ? (
              <div className="grid gap-3 xl:grid-cols-3 2xl:grid-cols-4">
                {filtered.map((it: any, idx: number) => (
                  <FinanceReimbursementCard
                    key={safeText(it?.id) || idx}
                    item={it}
                    onDetail={goToDetail}
                  />
                ))}
              </div>
            ) : (
              <DesktopTable rows={filtered} onDetail={goToDetail} />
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
              disabled={currentPage <= 1 || loading}
              onClick={() => onChangePage(currentPage - 1)}
            >
              Prev
            </Button>
            <Button
              size="small"
              variant="outline-general"
              className="rounded-2xl"
              disabled={currentPage >= totalPages || loading}
              onClick={() => onChangePage(currentPage + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
