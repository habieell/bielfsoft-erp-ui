// ui-hris/src/features/dinas/reimbursement/components/dynamic-sections/EmployeeDynamicSection.tsx

'use client';
import { HRIS_CDN_BASE } from '@/config-global';

import { useMemo } from 'react';
import Link from 'next/link';
import useSWR from 'swr';
import {
  ArrowLeft,
  CalendarDays,
  ExternalLink,
  MapPin,
  ReceiptText,
  Wallet,
  Paperclip,
  CreditCard,
} from 'lucide-react';

import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge, type BadgeProps } from '@/components/ui/badge';
import { fmtLocalDateDDMMYYYY } from '@/utils/datetime';
import type { Reimbursement } from '@/types/reimbursement';
import axiosInstance, { endpoints } from '@/utils/axios';

/* ===================== CDN ===================== */

const SPACES_BASE = HRIS_CDN_BASE;

function resolvePublicUrl(path?: string) {
  const p = String(path ?? '').trim();
  if (!p) return '';
  if (/^https?:\/\//i.test(p)) return p;
  return `${SPACES_BASE}/${p.replace(/^\/+/, '')}`;
}

/* ===================== Types (lite) ===================== */

type FinancePaymentLite = {
  id?: string;
  kind?: string;
  pay_to?: string;
  amount?: number;
  currency_code?: string;
  payment_method?: string;
  payment_date?: string; // yyyy-mm-dd
  payment_ref?: string;
  note?: string;
  created_at?: string;
};

type ReimbursementItemLite = {
  expense_id?: string;
  amount?: number;
  approved_amount?: number;
  currency_code?: string;
  note?: string;
  receipt_url?: string;
  status?: string;
  created_at?: string;
};

type AttachmentLite = {
  id?: string;
  url?: string;
  filename?: string;
  created_at?: string;
};

/* ===================== Helpers ===================== */

function safeText(v: unknown) {
  return String(v ?? '').trim();
}

function up(v: unknown) {
  return safeText(v).toUpperCase();
}

function toDateStr(v: unknown) {
  const s = safeText(v);
  if (!s) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return `${s}T00:00:00Z`;
  return s;
}

function fmtDDMMYYYY(v: unknown) {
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

function sumNumber<T>(arr: T[], pick: (x: T) => unknown) {
  return (arr || []).reduce((acc, x) => {
    const n = Number(pick(x));
    return acc + (Number.isFinite(n) ? n : 0);
  }, 0);
}

/* ===================== Status ===================== */
type BadgeVariant = NonNullable<BadgeProps['variant']>;

function mapStatusToBadgeVariant(status?: string): { label: string; variant: BadgeVariant } {
  const v = String(status ?? '')
    .trim()
    .toUpperCase();

  switch (v) {
    case 'PAID':
      return { label: 'PAID', variant: 'success' };

    case 'APPROVED':
      // kalau mau lebih “strong” pakai success, kalau mau soft pakai green
      return { label: 'APPROVED', variant: 'green' };

    case 'PENDING':
    case 'PENDING_APPROVAL':
    case 'SUBMITTED':
      return { label: v, variant: 'pending' };

    case 'REJECTED':
      return { label: 'REJECTED', variant: 'danger' };

    case 'CANCELED':
    case 'CANCELLED':
      return { label: 'CANCELED', variant: 'grey-500' };

    case 'DRAFT':
      return { label: 'DRAFT', variant: 'outline' };

    case 'VERIFIED':
      return { label: 'VERIFIED', variant: 'blue' };

    default:
      return { label: v || '—', variant: 'outline' };
  }
}

function StatusBadge({ value }: { value?: string }) {
  const b = mapStatusToBadgeVariant(value);
  return (
    <Badge variant={b.variant} size="small">
      {b.label}
    </Badge>
  );
}

/* ===================== Data mapping ===================== */

function pickTrip(r: any) {
  return r?.trip ?? r?.request ?? r?.business_trip ?? r?.businessTrip ?? null;
}

function pickTripLabel(trip: any) {
  const typeName =
    safeText(trip?.type_info?.name) ||
    safeText(trip?.type?.name) ||
    safeText(trip?.trip_type?.name) ||
    safeText(trip?.kind) ||
    'Dinas';

  const destination =
    safeText(trip?.trip_detail?.trip_destination) ||
    safeText(trip?.trip_detail?.destination) ||
    safeText(trip?.destination) ||
    safeText(trip?.trip_destination) ||
    '';

  return destination ? `${typeName} • ${destination}` : typeName;
}

function computeTotal(r: any) {
  const items = Array.isArray(r?.items) ? (r.items as ReimbursementItemLite[]) : [];
  const total = sumNumber(items, (x) => x?.amount ?? 0);
  const fallback = Number(r?.total_amount ?? 0) || 0;
  return total > 0 ? total : fallback;
}

function computePaidTotal(r: any) {
  const direct = Number(
    (r as any)?.paid_amount ?? (r as any)?.total_paid ?? (r as any)?.paid_total ?? NaN
  );
  if (Number.isFinite(direct) && direct > 0) return direct;

  const trip = pickTrip(r);
  const tripPays = Array.isArray((trip as any)?.trip_finance_payments)
    ? (((trip as any).trip_finance_payments as FinancePaymentLite[]) ?? [])
    : [];

  const fromTrip = sumNumber(
    tripPays.filter((p) => up(p?.kind) === 'REIMBURSEMENT'),
    (p) => p?.amount ?? 0
  );

  return fromTrip || 0;
}

function pickStatus(r: any) {
  return (
    safeText((r as any)?.status) ||
    safeText((r as any)?.trip_reimbursement?.status) ||
    safeText((pickTrip(r) as any)?.trip_reimbursement?.status) ||
    safeText((pickTrip(r) as any)?.status) ||
    ''
  );
}

/* ===================== Data fetching ===================== */

const fetcher = async (url: string) => {
  const res = await axiosInstance.get(url);
  return res.data?.data as Reimbursement;
};

/* ===================== UI bits ===================== */

function Skeleton() {
  return (
    <div className="space-y-4">
      <div className="h-10 w-56 animate-pulse rounded-2xl bg-black/[0.06]" />
      <div className="h-48 animate-pulse rounded-3xl bg-black/[0.05]" />
      <div className="h-72 animate-pulse rounded-3xl bg-black/[0.05]" />
      <div className="h-72 animate-pulse rounded-3xl bg-black/[0.05]" />
    </div>
  );
}

function EmptyState() {
  return (
    <Card className="rounded-3xl border border-black/10 bg-white p-6 text-sm font-medium text-black/60">
      Data reimbursement tidak ditemukan / tidak bisa diakses.
    </Card>
  );
}

function SectionHeader({ title, desc }: { title: string; desc?: string }) {
  return (
    <div className="flex items-end justify-between gap-3 border-b border-black/10 px-4 py-3">
      <div>
        <div className="text-sm font-semibold text-black">{title}</div>
        {desc ? <div className="text-xs font-medium text-black/45">{desc}</div> : null}
      </div>
    </div>
  );
}

function AttachmentItem({
  url,
  filename,
  createdAt,
}: {
  url?: string;
  filename?: string;
  createdAt?: string;
}) {
  const u = safeText(url);
  if (!u) return null;

  const href = resolvePublicUrl(u);
  const name = safeText(filename) || 'Attachment';

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex items-center justify-between gap-3 rounded-2xl border border-black/10 bg-white px-3 py-3 shadow-[0_10px_30px_rgba(0,0,0,0.04)] transition hover:shadow-[0_16px_40px_rgba(0,0,0,0.08)]"
    >
      <div className="flex min-w-0 items-center gap-2">
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-black/[0.04]">
          <Paperclip className="h-4 w-4 text-black/60" />
        </span>
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold text-black">{name}</div>
          <div className="mt-0.5 text-xs font-medium text-black/45">
            {createdAt ? `Uploaded: ${createdAt}` : 'Open attachment'}
          </div>
        </div>
      </div>

      <span className="inline-flex items-center gap-1 rounded-2xl bg-black px-3 py-2 text-xs font-semibold text-white">
        Open <ExternalLink className="h-3.5 w-3.5" />
      </span>
    </a>
  );
}

/* ===================== Props ===================== */

type Props = {
  reimbursementId: string;
  mode?: 'detail' | 'action';
};

const BASE_LIST_PATH = '/dinas/reimbursement';
const TRIP_LIST_PATH = '/dinas/pengajuan';

export default function EmployeeDynamicSection({ reimbursementId, mode = 'action' }: Props) {
  const id = safeText(reimbursementId);

  // ✅ endpoint normalize (biar ga kena "v1..." tanpa slash)
  const detailUrl = useMemo(() => {
    if (!id) return '';
    const fn = (endpoints as any)?.businessTrip?.employee?.reimbursementDetail;
    const raw =
      typeof fn === 'function'
        ? fn(id)
        : safeText(fn) || `v1/business-trip/employee/reimbursements/${encodeURIComponent(id)}`;
    return raw.startsWith('/') ? raw : `/${raw}`;
  }, [id]);

  const { data, error, isLoading } = useSWR(detailUrl || null, fetcher, {
    revalidateOnFocus: false,
  });

  const trip = useMemo(() => pickTrip(data), [data]);

  const dateLabel = useMemo(() => {
    const start = (trip as any)?.start_date ?? (trip as any)?.startDate ?? null;
    const end = (trip as any)?.end_date ?? (trip as any)?.endDate ?? null;

    if (start || end) {
      const a = start ? fmtDDMMYYYY(start) : '—';
      const b = end ? fmtDDMMYYYY(end) : '';
      return b && a !== b ? `${a} – ${b}` : a;
    }

    if ((trip as any)?.created_at) return fmtDDMMYYYY((trip as any).created_at);
    if ((data as any)?.created_at) return fmtDDMMYYYY((data as any).created_at);
    return '—';
  }, [trip, data]);

  const tripLabel = useMemo(() => (trip ? pickTripLabel(trip) : 'Dinas'), [trip]);
  const totalAmount = useMemo(() => computeTotal(data), [data]);
  const paidTotal = useMemo(() => computePaidTotal(data), [data]);
  const statusVal = useMemo(() => pickStatus(data), [data]);

  const note = useMemo(
    () => safeText((data as any)?.note) || safeText((trip as any)?.note) || '',
    [data, trip]
  );

  const destination = useMemo(() => {
    return (
      safeText((trip as any)?.trip_detail?.trip_destination) ||
      safeText((trip as any)?.trip_detail?.destination) ||
      safeText((trip as any)?.destination) ||
      ''
    );
  }, [trip]);

  const items = useMemo(() => {
    const t = pickTrip(data);

    const list =
      (Array.isArray((t as any)?.trip_reimbursement?.items) &&
        ((t as any).trip_reimbursement.items as ReimbursementItemLite[])) ||
      (Array.isArray((data as any)?.trip_reimbursement?.items) &&
        ((data as any).trip_reimbursement.items as ReimbursementItemLite[])) ||
      (Array.isArray((data as any)?.items) && ((data as any).items as ReimbursementItemLite[])) ||
      [];

    return list.map((it) => ({
      expenseId: safeText(it?.expense_id),
      note: safeText(it?.note),
      amount: Number(it?.amount ?? 0) || 0,
      approvedAmount: Number(it?.approved_amount ?? 0) || 0,
      status: up(it?.status),
      createdAt: it?.created_at ? fmtDDMMYYYY(it.created_at) : '—',
      receiptUrl: safeText(it?.receipt_url),
    }));
  }, [data]);

  const attachments = useMemo(() => {
    const list = Array.isArray((data as any)?.attachments)
      ? ((data as any).attachments as AttachmentLite[])
      : [];
    return list.map((a) => ({
      id: safeText(a?.id),
      url: safeText(a?.url),
      filename: safeText(a?.filename),
      createdAt: a?.created_at ? fmtDDMMYYYY(a.created_at) : '',
    }));
  }, [data]);

  const payments = useMemo(() => {
    const t = pickTrip(data);
    const list = Array.isArray((t as any)?.trip_finance_payments)
      ? (((t as any).trip_finance_payments as FinancePaymentLite[]) ?? [])
      : [];
    const filtered = list.filter((p) => up(p?.kind) === 'REIMBURSEMENT');

    return filtered.map((p, idx) => ({
      key: safeText(p?.id) || `${idx}`,
      amount: Number(p?.amount ?? 0) || 0,
      method: safeText(p?.payment_method || ''),
      ref: safeText(p?.payment_ref || ''),
      date: p?.payment_date
        ? fmtDDMMYYYY(p.payment_date)
        : p?.created_at
          ? fmtDDMMYYYY(p.created_at)
          : '—',
      note: safeText(p?.note),
      kind: up(p?.kind),
      payTo: up(p?.pay_to),
    }));
  }, [data]);

  if (isLoading) return <Skeleton />;

  if (error) {
    return (
      <div className="space-y-3">
        <Button asChild variant="black" className="h-11 rounded-2xl">
          <Link href={BASE_LIST_PATH}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Link>
        </Button>

        <Card className="rounded-3xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-700">
          Gagal memuat detail reimbursement.
        </Card>
      </div>
    );
  }

  if (!data) return <EmptyState />;

  return (
    <div className="w-full min-w-0 space-y-4">
      {/* Top actions */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="black" className="h-11 w-24 rounded-2xl">
            <Link href={BASE_LIST_PATH}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Link>
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge value={statusVal} />
          <span className="text-xs font-medium text-black/45">
            ID: <span className="font-semibold text-black">{id}</span>
          </span>
        </div>
      </div>

      {/* Header (premium) */}
      <Card className="overflow-hidden rounded-3xl border border-black/10 bg-white p-0 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
        <div className="border-b border-black/10 bg-black/[0.03] px-4 py-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="truncate text-[15px] font-semibold text-black">{tripLabel}</div>
              <div className="mt-0.5 truncate text-xs font-medium text-black/45">
                {destination || '—'}
              </div>
            </div>

            <div className="shrink-0 text-right">
              <div className="text-xs font-semibold text-black/45">Total</div>
              <div className="text-lg font-bold text-black tabular-nums">
                {moneyIDR(totalAmount)}
              </div>
            </div>
          </div>

          {/* Total Paid (no percent / no bar) */}
          <div className="mt-3 rounded-2xl border border-black/10 bg-white px-3 py-2">
            <div className="flex items-center justify-between text-xs font-semibold text-black/55">
              <span className="inline-flex items-center gap-1.5">
                <CreditCard className="h-4 w-4" />
                Total Paid
              </span>
              <span className="tabular-nums">{paidTotal > 0 ? moneyIDR(paidTotal) : '—'}</span>
            </div>
          </div>
        </div>

        <div className="grid gap-3 p-4 sm:grid-cols-2">
          <div className="flex items-center justify-between rounded-2xl border border-black/10 bg-white px-3 py-2 shadow-[0_10px_30px_rgba(0,0,0,0.04)]">
            <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-black/45">
              <CalendarDays className="h-4 w-4" />
              Tanggal Dinas
            </span>
            <span className="ml-3 truncate text-[13px] font-semibold text-black">{dateLabel}</span>
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-black/10 bg-white px-3 py-2 shadow-[0_10px_30px_rgba(0,0,0,0.04)]">
            <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-black/45">
              <MapPin className="h-4 w-4" />
              Tujuan
            </span>
            <span className="ml-3 truncate text-[13px] font-semibold text-black">
              {destination || '—'}
            </span>
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-black/10 bg-white px-3 py-2 shadow-[0_10px_30px_rgba(0,0,0,0.04)]">
            <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-black/45">
              <Wallet className="h-4 w-4" />
              Total Reimbursement
            </span>
            <span className="ml-3 truncate text-[13px] font-semibold text-black">
              {moneyIDR(totalAmount)}
            </span>
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-black/10 bg-white px-3 py-2 shadow-[0_10px_30px_rgba(0,0,0,0.04)]">
            <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-black/45">
              <ReceiptText className="h-4 w-4" />
              Status
            </span>
            <StatusBadge value={statusVal} />
          </div>

          {note ? (
            <div className="rounded-2xl border border-black/10 bg-white px-3 py-3 text-sm sm:col-span-2">
              <div className="text-xs font-semibold text-black/45">Note</div>
              <div className="mt-1 font-medium whitespace-pre-wrap text-black/80">{note}</div>
            </div>
          ) : null}

          <div className="flex items-center justify-between rounded-2xl border border-black/10 bg-white px-3 py-2 sm:col-span-2">
            <div className="text-xs font-semibold text-black/60">Trip terkait</div>

            <Button asChild size="small" variant="outline-general" className="rounded-2xl">
              <Link href={TRIP_LIST_PATH}>
                Open
                <ExternalLink className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </Card>

      {/* Payments (mobile cards, desktop table) */}
      <Card className="rounded-3xl border border-black/10 bg-white p-0 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
        <SectionHeader title="Payments" desc="Riwayat pembayaran reimbursement." />

        {/* MOBILE */}
        <div className="space-y-2 p-4 lg:hidden">
          {payments.length ? (
            payments.map((p) => (
              <div
                key={p.key}
                className="rounded-2xl border border-black/10 bg-white p-3 shadow-[0_10px_30px_rgba(0,0,0,0.04)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline" size="small">
                        {p.kind || '—'}
                      </Badge>
                      <Badge variant="outline" size="small">
                        {p.payTo || '—'}
                      </Badge>
                      <span className="text-xs font-semibold text-black/45">{p.date}</span>
                    </div>

                    <div className="mt-2 text-xs font-medium text-black/55">
                      Method: <span className="font-semibold text-black/75">{p.method || '—'}</span>
                    </div>

                    <div className="mt-0.5 text-xs font-medium text-black/55">
                      Ref:{' '}
                      <span className="font-mono text-[11px] text-black/75">{p.ref || '—'}</span>
                    </div>

                    {p.note ? (
                      <div className="mt-2 text-xs font-medium text-black/65">{p.note}</div>
                    ) : null}
                  </div>

                  <div className="shrink-0 text-right">
                    <div className="text-xs font-semibold text-black/45">Amount</div>
                    <div className="mt-0.5 text-base font-bold text-black tabular-nums">
                      {moneyIDR(p.amount)}
                    </div>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="rounded-2xl border border-dashed border-black/15 bg-black/[0.02] p-4 text-sm font-medium text-black/55">
              Belum ada pembayaran.
            </div>
          )}
        </div>

        {/* DESKTOP */}
        <div className="hidden lg:block">
          <div className="overflow-x-auto">
            <table className="w-full border-separate border-spacing-0 text-sm">
              <thead>
                <tr className="bg-black text-left text-xs font-semibold tracking-wide text-white uppercase">
                  <th className="px-4 py-3">Kind</th>
                  <th className="px-4 py-3">Pay To</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3">Ref</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Note</th>
                </tr>
              </thead>
              <tbody>
                {payments.length ? (
                  payments.map((p) => (
                    <tr key={p.key} className="border-t border-black/10 hover:bg-black/[0.02]">
                      <td className="px-4 py-3">
                        <Badge variant="outline" size="small">
                          {p.kind || '—'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="outline" size="small">
                          {p.payTo || '—'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 font-semibold text-black tabular-nums">
                        {moneyIDR(p.amount)}
                      </td>
                      <td className="px-4 py-3 text-black/80">{p.method || '—'}</td>
                      <td className="px-4 py-3 font-mono text-[12px] text-black/70">
                        {p.ref || '—'}
                      </td>
                      <td className="px-4 py-3 text-black/70">{p.date}</td>
                      <td className="px-4 py-3 text-black/70">{p.note || '—'}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-4 py-8 text-center text-sm font-medium text-black/55"
                    >
                      Belum ada pembayaran.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </Card>

      {/* Items (mobile cards, desktop table) */}
      <Card className="rounded-3xl border border-black/10 bg-white p-0 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
        <SectionHeader title="Items" desc="List item pengeluaran yang direimburse." />

        {/* MOBILE */}
        <div className="space-y-2 p-4 lg:hidden">
          {items.length ? (
            items.map((it, idx) => (
              <div
                key={`${it.expenseId}-${idx}`}
                className="rounded-2xl border border-black/10 bg-white p-3 shadow-[0_10px_30px_rgba(0,0,0,0.04)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge value={it.status} />
                      <span className="text-xs font-semibold text-black/45">{it.createdAt}</span>
                    </div>

                    <div className="mt-2 text-xs font-semibold text-black/45">Expense ID</div>
                    <div className="mt-0.5 font-mono text-[11px] break-all text-black/75">
                      {it.expenseId || '—'}
                    </div>

                    <div className="mt-2 text-xs font-semibold text-black/45">Note</div>
                    <div className="mt-0.5 text-sm font-medium text-black/80">{it.note || '—'}</div>

                    {it.receiptUrl ? (
                      <a
                        href={resolvePublicUrl(it.receiptUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3 inline-flex items-center gap-2 rounded-2xl bg-black px-3 py-2 text-xs font-semibold text-white"
                      >
                        Open Receipt <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    ) : null}
                  </div>

                  <div className="shrink-0 text-right">
                    <div className="text-xs font-semibold text-black/45">Amount</div>
                    <div className="mt-0.5 text-base font-bold text-black tabular-nums">
                      {moneyIDR(it.amount)}
                    </div>

                    <div className="mt-3 text-xs font-semibold text-black/45">Approved</div>
                    <div className="mt-0.5 text-sm font-bold text-black tabular-nums">
                      {it.approvedAmount > 0 ? moneyIDR(it.approvedAmount) : '—'}
                    </div>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="rounded-2xl border border-dashed border-black/15 bg-black/[0.02] p-4 text-sm font-medium text-black/55">
              Belum ada item reimbursement.
            </div>
          )}
        </div>

        {/* DESKTOP */}
        <div className="hidden lg:block">
          <div className="overflow-x-auto">
            <table className="w-full border-separate border-spacing-0 text-sm">
              <thead>
                <tr className="bg-black text-left text-xs font-semibold tracking-wide text-white uppercase">
                  <th className="px-4 py-3">Expense ID</th>
                  <th className="px-4 py-3">Note</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Approved</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3">Receipt</th>
                </tr>
              </thead>
              <tbody>
                {items.length ? (
                  items.map((it, idx) => (
                    <tr
                      key={`${it.expenseId}-${idx}`}
                      className="border-t border-black/10 hover:bg-black/[0.02]"
                    >
                      <td className="px-4 py-3 font-mono text-[12px] text-black/70">
                        {it.expenseId || '—'}
                      </td>
                      <td className="px-4 py-3 text-black/80">{it.note || '—'}</td>
                      <td className="px-4 py-3 font-semibold text-black tabular-nums">
                        {moneyIDR(it.amount)}
                      </td>
                      <td className="px-4 py-3 font-semibold text-black tabular-nums">
                        {it.approvedAmount > 0 ? moneyIDR(it.approvedAmount) : '—'}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge value={it.status} />
                      </td>
                      <td className="px-4 py-3 text-black/70">{it.createdAt}</td>
                      <td className="px-4 py-3">
                        {it.receiptUrl ? (
                          <a
                            href={resolvePublicUrl(it.receiptUrl)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-2xl bg-black px-3 py-2 text-xs font-semibold text-white"
                          >
                            Open <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        ) : (
                          <span className="text-xs font-semibold text-black/35">—</span>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-4 py-8 text-center text-sm font-medium text-black/55"
                    >
                      Belum ada item reimbursement.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </Card>

      {/* Attachments */}
      <Card className="rounded-3xl border border-black/10 bg-white p-0 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
        <SectionHeader title="Attachments" desc="Lampiran reimbursement." />
        <div className="space-y-2 p-4">
          {attachments.length ? (
            attachments.map((a) => (
              <AttachmentItem
                key={a.id}
                url={a.url}
                filename={a.filename}
                createdAt={a.createdAt}
              />
            ))
          ) : (
            <div className="rounded-2xl border border-dashed border-black/15 bg-black/[0.02] p-4 text-sm font-medium text-black/55">
              Tidak ada attachment.
            </div>
          )}
        </div>
      </Card>

      {mode === 'detail' ? null : (
        <div className="text-xs font-medium text-black/45">
          View ini dipakai untuk <span className="font-semibold text-black">Employee Action</span>.
          Kalau mau tambah tombol “Edit / Submit / Cancel”, taro di Top actions dan lock by status.
        </div>
      )}
    </div>
  );
}
