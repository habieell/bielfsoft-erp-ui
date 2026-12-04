// ui-hris/src/features/dinas/finance/realization-payment/components/sections/FinanaceRealizationPaySection.tsx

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
  ReceiptText,
  ArrowRight,
  ChevronDown,
} from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

import { useFinanceRealizationPayment } from '../../hooks/useFinanceRealizationPayment';

/* ================= helpers ================= */

type ViewMode = 'table' | 'cards';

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

function getRequester(item: any) {
  return item?.requester || item?.user || item?.requester_user || null;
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
  return safeText(item?.type_info?.name || item?.type_info?.code || item?.type?.name || 'Dinas');
}

function getDestination(item: any) {
  return safeText(item?.trip_detail?.trip_destination || item?.destination || '—');
}

function getPeriod(item: any) {
  const start = toID(item?.start_date);
  const end = toID(item?.end_date);
  return start && end ? `${start} – ${end}` : start || end || '—';
}

function pickAdvance(item: any) {
  const arr = Array.isArray(item?.trip_advances) ? item.trip_advances : [];
  return arr?.[0] ?? null;
}

function getAdvanceId(item: any) {
  return safeText(pickAdvance(item)?.id) || '';
}

function getApprovedAmount(item: any) {
  const a = pickAdvance(item);
  return a?.approved_amount ?? a?.approvedAmount ?? a?.amount ?? null;
}

function getRealizedAmount(item: any) {
  const a = pickAdvance(item);
  return a?.realized_amount ?? a?.realizedAmount ?? 0;
}

function getDiffAmount(item: any) {
  const a = pickAdvance(item);
  return a?.difference_amount ?? a?.differenceAmount ?? null;
}

function getDiffDir(item: any) {
  const a = pickAdvance(item);
  return safeText(a?.difference_direction || a?.differenceDirection || '');
}

function getRealizationStatus(item: any) {
  const a = pickAdvance(item);
  return (
    safeText(a?.realization_status || a?.realizationStatus || a?.status || item?.status) || '—'
  );
}

function badgeFor(statusRaw?: string) {
  const s = up(statusRaw);
  if (s === 'VERIFIED' || s === 'REALIZED') return { variant: 'success' as const, label: s };
  if (s === 'SUBMITTED') return { variant: 'purple' as const, label: 'SUBMITTED' };
  if (s === 'PENDING' || s === 'PENDING_REALIZATION')
    return { variant: 'pending' as const, label: s };
  if (s === 'REJECTED') return { variant: 'danger' as const, label: 'REJECTED' };
  return { variant: 'outline' as const, label: s || '—' };
}

function hasRealizationPayment(item: any) {
  const advanceId = getAdvanceId(item);
  if (!advanceId) return false;

  const pays = Array.isArray(item?.trip_finance_payments) ? item.trip_finance_payments : [];
  return pays.some(
    (p: any) => up(p?.kind) === 'REALIZATION' && safeText(p?.advance_id) === advanceId
  );
}

function isPaidInAnyWay(item: any) {
  const a = pickAdvance(item);
  const rs = up(a?.realization_status);
  if (rs === 'PAID' || rs === 'SETTLED' || rs === 'DISBURSED') return true;
  if (hasRealizationPayment(item)) return true;
  return false;
}

function InfoRow({
  icon: Icon,
  label,
  value,
  mono,
}: {
  icon: any;
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-black/[0.05]">
        <Icon className="h-4 w-4 text-black/60" />
      </span>

      <div className="min-w-0">
        <div className="text-[11px] font-semibold text-black/45">{label}</div>
        <div
          className={[
            'mt-0.5 min-w-0 text-[13px] font-semibold text-black',
            mono ? 'font-mono text-[12px] break-all text-black/70' : 'break-words',
          ].join(' ')}
          title={value}
        >
          {value}
        </div>
      </div>
    </div>
  );
}

function AmountPanel({
  approved,
  realized,
  diffLabel,
}: {
  approved: any;
  realized: any;
  diffLabel: string;
}) {
  return (
    <div className="rounded-2xl border border-black/10 bg-black/[0.02] p-3">
      <div className="grid grid-cols-3 gap-3">
        <div className="min-w-0">
          <div className="text-[10px] font-semibold text-black/45">Advance</div>
          <div className="mt-1 truncate text-[13px] font-semibold text-black tabular-nums">
            Rp {money(approved)}
          </div>
        </div>

        <div className="min-w-0 border-l border-black/10 pl-3">
          <div className="text-[10px] font-semibold text-black/45">Realisasi</div>
          <div className="mt-1 truncate text-[13px] font-semibold text-black tabular-nums">
            Rp {money(realized)}
          </div>
        </div>

        <div className="min-w-0 border-l border-black/10 pl-3">
          <div className="text-[10px] font-semibold text-black/45">Selisih</div>
          <div className="mt-1 truncate text-[13px] font-semibold text-black tabular-nums">
            {diffLabel}
          </div>
        </div>
      </div>
    </div>
  );
}

function PaySkeleton() {
  return (
    <div className="space-y-4">
      <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
        <div className="h-5 w-44 animate-pulse rounded bg-black/10" />
        <div className="mt-2 h-4 w-72 animate-pulse rounded bg-black/10" />
        <div className="mt-4 h-10 w-full animate-pulse rounded-2xl bg-black/10" />
      </Card>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <Card
            key={i}
            className="overflow-hidden rounded-3xl border border-black/10 bg-white p-0 shadow-[0_14px_40px_rgba(0,0,0,0.06)]"
          >
            <div className="border-b border-black/10 bg-black/[0.04] p-4">
              <div className="flex items-center gap-3">
                <div className="h-11 w-11 animate-pulse rounded-full bg-black/10" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-44 animate-pulse rounded bg-black/10" />
                  <div className="h-3 w-28 animate-pulse rounded bg-black/10" />
                </div>
              </div>
            </div>
            <div className="space-y-3 p-4">
              <div className="h-24 animate-pulse rounded-2xl bg-black/10" />
              <div className="h-10 animate-pulse rounded-2xl bg-black/10" />
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

// Cards View //

function FinanceRealizationPayCard({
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

  const advId = getAdvanceId(item);
  const approved = getApprovedAmount(item);
  const realized = getRealizedAmount(item);

  const diff = getDiffAmount(item);
  const diffDir = getDiffDir(item);
  const diffLabel = diff == null ? '—' : `${diffDir ? `${diffDir}: ` : ''}Rp ${money(diff)}`;

  const status = getRealizationStatus(item);
  const { variant, label } = badgeFor(status);

  const paid = isPaidInAnyWay(item);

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
      {/* Header */}
      <div className="border-b border-black/10 bg-black/[0.03] px-4 py-3">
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

                <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] font-medium text-black/45">
                  <span className="tabular-nums">
                    <span className="mr-1 font-semibold text-black/50">NIP:</span>
                    {nip || '—'}
                  </span>

                  {advId ? (
                    <span className="font-mono text-[11px] font-semibold text-black/40">
                      ADV: {advId}
                    </span>
                  ) : null}
                </div>
              </div>

              <div className="flex flex-col items-end gap-1">
                <Badge variant={variant} size="small" className="shrink-0">
                  {label}
                </Badge>

                {paid ? (
                  <span className="rounded-full bg-black px-2 py-0.5 text-[10px] font-semibold text-white">
                    PAID
                  </span>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Body  */}
      <div className="space-y-3 p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <InfoRow icon={CalendarDays} label="Periode" value={periode} />
          <InfoRow icon={ChevronDown} label="Jenis" value={jenis} />
          <div className="sm:col-span-2">
            <InfoRow icon={MapPin} label="Tujuan" value={tujuan} />
          </div>
        </div>

        <AmountPanel approved={approved} realized={realized} diffLabel={diffLabel} />

        {/* Optional: show request id but not noisy */}
        <div className="rounded-2xl border border-black/10 bg-white p-3">
          <InfoRow icon={ReceiptText} label="Request ID" value={requestId || '—'} mono />
        </div>

        <div className="flex justify-end">
          <Button
            size="large"
            variant={paid ? 'outline-general' : 'black'}
            className="h-10 rounded-2xl px-4"
            onClick={(e) => {
              e.stopPropagation();
              requestId && onDetail(requestId);
            }}
            disabled={!requestId}
          >
            {paid ? 'Detail' : 'Bayar'}
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      </div>
    </Card>
  );
}

// Table View //

function DesktopTable({ rows, onDetail }: { rows: any[]; onDetail: (id: string) => void }) {
  return (
    <Card className="overflow-hidden rounded-3xl border border-black/10 bg-white p-0 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
      <div className="relative overflow-x-auto">
        <table className="w-full min-w-[1280px] border-separate border-spacing-0 text-sm">
          <thead className="sticky top-0 z-10">
            <tr className="bg-black text-xs font-semibold tracking-wide text-white uppercase">
              <th className="border-b border-black/10 px-5 py-3 text-left">Karyawan</th>
              <th className="border-b border-black/10 px-5 py-3 text-left">NIP</th>
              <th className="border-b border-black/10 px-5 py-3 text-left">Jenis</th>
              <th className="border-b border-black/10 px-5 py-3 text-left">Tujuan</th>
              <th className="border-b border-black/10 px-5 py-3 text-left">Periode</th>
              <th className="border-b border-black/10 px-5 py-3 text-left">Advance</th>
              <th className="border-b border-black/10 px-5 py-3 text-left">Realisasi</th>
              <th className="border-b border-black/10 px-5 py-3 text-left">Selisih</th>
              <th className="border-b border-black/10 px-5 py-3 text-left">Status</th>
              <th className="border-b border-black/10 px-5 py-3 text-right">Aksi</th>
            </tr>
          </thead>

          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={10}
                  className="px-5 py-10 text-center text-sm font-semibold text-black/45"
                >
                  Belum ada antrian pembayaran realisasi.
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

                const advId = getAdvanceId(it);
                const approved = getApprovedAmount(it);
                const realized = getRealizedAmount(it);

                const diff = getDiffAmount(it);
                const diffDir = getDiffDir(it);
                const diffLabel =
                  diff == null ? '—' : `${diffDir ? `${diffDir}: ` : ''}Rp ${money(diff)}`;

                const status = getRealizationStatus(it);
                const { variant, label } = badgeFor(status);

                const paid = isPaidInAnyWay(it);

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
                          <div className="mt-0.5 font-mono text-[11px] font-semibold text-black/40">
                            {advId ? `ADV: ${advId}` : `REQ: ${requestId}`}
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
                        Rp {money(approved)}
                      </div>
                    </td>

                    <td className="px-5 py-3 text-sm font-medium text-black/70">
                      <div className="font-semibold text-black tabular-nums">
                        Rp {money(realized)}
                      </div>
                    </td>

                    <td className="px-5 py-3 text-sm font-medium text-black/70">{diffLabel}</td>

                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <Badge variant={variant} size="small">
                          {label}
                        </Badge>
                        {paid ? (
                          <span className="rounded-full bg-black px-2 py-0.5 text-[10px] font-semibold text-white">
                            PAID
                          </span>
                        ) : null}
                      </div>
                    </td>

                    <td className="px-5 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                      <Button
                        size="small"
                        variant="outline-general"
                        className="rounded-2xl px-4 text-xs"
                        onClick={() => requestId && onDetail(requestId)}
                        disabled={!requestId}
                      >
                        {paid ? 'Detail' : 'Bayar'}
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

export default function FinanaceRealizationPaySection() {
  const router = useRouter();

  const [q, setQ] = useState('');
  const [view, setView] = useState<ViewMode>('table'); // desktop toggle only
  const [page, setPage] = useState(1);
  const perPage = 10;

  const {
    realizationPaymentRows: items,
    realizationPaymentMeta: meta,
    realizationPaymentLoading: loading,
    realizationPaymentError: error,
    realizationPaymentIsValidating: isValidating,
    realizationPaymentMutate: mutate,
  } = useFinanceRealizationPayment({
    page,
    perPage,
    sort: 'created_at',
    order: 'desc' as any,
  } as any);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return items || [];
    return (items || []).filter((it: any) => {
      const id = safeText(it?.id).toLowerCase();
      const nama = getNama(it).toLowerCase();
      const nip = getNip(it).toLowerCase();
      const tujuan = getDestination(it).toLowerCase();
      const jenis = getTypeName(it).toLowerCase();
      const advId = getAdvanceId(it).toLowerCase();
      return (
        id.includes(s) ||
        nama.includes(s) ||
        nip.includes(s) ||
        tujuan.includes(s) ||
        jenis.includes(s) ||
        advId.includes(s)
      );
    });
  }, [items, q]);

  const goToDetail = (requestId: string) =>
    router.push(`/dinas/finance/realization-payment/${requestId}`);

  const clearFilter = () => {
    setQ('');
    setPage(1);
  };

  const onRefresh = () => mutate?.();

  const totalPages = Number(
    (meta as any)?.totalPages ?? (meta as any)?.total_pages ?? (meta as any)?.last_page ?? 1
  );
  const currentPage = Number(
    (meta as any)?.page ?? (meta as any)?.current_page ?? (meta as any)?.currentPage ?? page
  );

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold tracking-tight text-black">
            Pembayaran Realisasi (Finance)
          </h2>
          <p className="text-sm font-medium text-black/50">
            Daftar realisasi yang sudah verified dan perlu dibayar (realization_payment_queue).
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

          <Button
            size="small"
            variant="outline-general"
            className="h-10 rounded-2xl"
            onClick={onRefresh}
            disabled={loading || isValidating}
          >
            <RefreshCw className={`mr-2 h-4 w-4 ${isValidating ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Filter bar */}
      <Card className="rounded-3xl border border-black/10 bg-white p-3 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex-1 space-y-1">
            <div className="text-sm font-semibold text-black/70">Cari pembayaran</div>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-black/35" />
              <Input
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setPage(1);
                }}
                placeholder="Cari request ID / advance ID / nama / NIP / tujuan…"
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
      {error && !loading && (
        <Card className="rounded-3xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-700">
          Gagal memuat data pembayaran realisasi:{' '}
          {safeText((error as any)?.response?.data?.message) ||
            safeText((error as any)?.message) ||
            'Unknown error'}
        </Card>
      )}

      {/* Content */}
      {loading ? (
        <PaySkeleton />
      ) : filtered.length === 0 ? (
        <Card className="flex items-center gap-2 rounded-3xl border border-black/10 bg-white px-4 py-6 text-sm font-semibold text-black/55 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-2xl bg-black/[0.06]">
            <ChevronDown className="h-4 w-4 text-black/50" />
          </span>
          Belum ada antrian pembayaran realisasi.
        </Card>
      ) : (
        <>
          {/* Mobile ALWAYS cards (no toggle) */}
          <div className="grid gap-3 sm:grid-cols-2 lg:hidden">
            {filtered.map((it: any, idx: number) => (
              <FinanceRealizationPayCard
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
                  <FinanceRealizationPayCard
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
      {totalPages > 1 && (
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
              disabled={page <= 1 || loading || isValidating}
              onClick={() => setPage(page - 1)}
            >
              Prev
            </Button>
            <Button
              size="small"
              variant="outline-general"
              className="rounded-2xl"
              disabled={page >= totalPages || loading || isValidating}
              onClick={() => setPage(page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
