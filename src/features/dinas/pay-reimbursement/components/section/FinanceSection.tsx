// ui-hris/src/features/dinas/pay-reimbursement/components/section/FinanceSection.tsx
'use client';

import { useMemo, useState, useCallback } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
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

import {
  usePayReimbursementQueue,
  type FinanceQueueRow,
} from '@/features/dinas/pay-reimbursement/hooks';

/* ================= helpers ================= */

type ViewMode = 'table' | 'cards';

function safeText(v: unknown) {
  return String(v ?? '').trim();
}
function up(v: unknown) {
  return safeText(v).toUpperCase();
}

function fullName(r: FinanceQueueRow) {
  const fn = safeText(r.requester?.first_name);
  const ln = safeText(r.requester?.last_name);
  const name = `${fn} ${ln}`.trim();
  return (
    name ||
    safeText((r.requester as any)?.full_name) ||
    safeText((r.requester as any)?.name) ||
    safeText((r.requester as any)?.email) ||
    '—'
  );
}

function getAvatar(r: FinanceQueueRow): string | undefined {
  const u: any = r.requester;
  return (
    u?.photo_url ||
    u?.avatar_url ||
    u?.avatar ||
    u?.profile_photo ||
    u?.profile_photo_url ||
    undefined
  );
}

function money(n?: number | null) {
  const x = Number(n);
  if (!Number.isFinite(x)) return '—';
  return new Intl.NumberFormat('id-ID').format(x);
}

function fmtDate(d?: string) {
  if (!d) return '—';
  const dt = new Date(d);
  if (Number.isNaN(+dt)) return '—';
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(dt);
}

function period(r: FinanceQueueRow) {
  const a = fmtDate((r as any)?.start_date);
  const b = fmtDate((r as any)?.end_date);
  if (a === '—' && b === '—') return '—';
  return a !== '—' && b !== '—' ? `${a} – ${b}` : a !== '—' ? a : b;
}

function typeName(r: FinanceQueueRow) {
  return safeText(r.type_info?.name || (r.type_info as any)?.code || 'Dinas') || 'Dinas';
}

function destination(r: FinanceQueueRow) {
  return (
    safeText(r.trip_detail?.trip_destination || (r.trip_detail as any)?.destination || '—') || '—'
  );
}

function primaryMemberId(row: FinanceQueueRow) {
  const m = row.members || [];
  const pic = m.find((x: any) => x.role === 'PIC');
  return (pic || m[0])?.id;
}

function inferStatus(row: FinanceQueueRow): string {
  const s = safeText(row.trip_reimbursement?.status || row.status);
  return s || '—';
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

/* ================= cards ================= */

function FinancePayReimCard({
  row,
  onPay,
}: {
  row: FinanceQueueRow;
  onPay: (row: FinanceQueueRow) => void;
}) {
  const nama = fullName(row);
  const nip = safeText(row.requester?.nip) || '—';
  const avatar = getAvatar(row);

  const jenis = typeName(row);
  const tujuan = destination(row);
  const prd = period(row);

  const tr = row.trip_reimbursement as any;
  const amt = tr?.approved_amount ?? tr?.total_amount ?? null;
  const ccy = safeText(tr?.currency_code || 'IDR') || 'IDR';
  const payTo = safeText(tr?.pay_to || '—') || '—';
  const status = inferStatus(row);

  const { variant, label } = badgeFor(status);

  const payToMemberId = primaryMemberId(row);
  const mustHaveMember = up(tr?.pay_to) === 'EMPLOYEE';
  const disabled = mustHaveMember && !payToMemberId;

  return (
    <Card
      className={[
        'group overflow-hidden rounded-3xl border border-black/10 bg-white p-0',
        'shadow-[0_14px_40px_rgba(0,0,0,0.06)] transition',
        disabled
          ? 'opacity-70'
          : 'hover:-translate-y-[1px] hover:shadow-[0_18px_55px_rgba(0,0,0,0.10)]',
      ].join(' ')}
    >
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
                  <span className="tabular-nums">{nip}</span>
                </div>
              </div>

              <Badge variant={variant as any} size="small" className="shrink-0">
                {label}
              </Badge>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-3 p-4">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <StatChip icon={CalendarDays} label="Periode" value={prd} />
          <StatChip icon={ChevronDown} label="Jenis" value={jenis} />

          <div className="sm:col-span-2">
            <StatChip icon={MapPin} label="Tujuan" value={tujuan} />
          </div>

          <div className="sm:col-span-2">
            <StatChip icon={Wallet} label="Approved Amount" value={`${money(amt)} ${ccy}`} />
          </div>

          <div className="sm:col-span-2">
            <StatChip icon={ReceiptText} label="Pay To" value={payTo} />
          </div>
        </div>

        <div className="flex justify-end">
          <Button
            size="large"
            variant="outline-general"
            className="h-10 rounded-2xl px-4"
            onClick={() => onPay(row)}
            disabled={disabled}
            title={disabled ? 'Member ID tidak ditemukan (pay_to EMPLOYEE)' : 'Bayar'}
          >
            Bayar
            <ExternalLink className="ml-2 h-4 w-4" />
          </Button>
        </div>
      </div>
    </Card>
  );
}

/* ================= desktop table ================= */

function DesktopTable({
  rows,
  onPay,
}: {
  rows: FinanceQueueRow[];
  onPay: (row: FinanceQueueRow) => void;
}) {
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
              <th className="border-b border-black/10 px-5 py-3 text-left">Approved</th>
              <th className="border-b border-black/10 px-5 py-3 text-left">Pay To</th>
              <th className="border-b border-black/10 px-5 py-3 text-left">Status</th>
              <th className="border-b border-black/10 px-5 py-3 text-left">Created</th>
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
                  Belum ada antrian reimbursement.
                </td>
              </tr>
            ) : (
              rows.map((r, idx) => {
                const nama = fullName(r);
                const nip = safeText(r.requester?.nip) || '—';
                const avatar = getAvatar(r);

                const jenis = typeName(r);
                const tujuan = destination(r);
                const prd = period(r);

                const tr: any = r.trip_reimbursement;
                const amt = tr?.approved_amount ?? tr?.total_amount ?? null;
                const ccy = safeText(tr?.currency_code || 'IDR') || 'IDR';
                const payTo = safeText(tr?.pay_to || '—') || '—';

                const status = inferStatus(r);
                const { variant, label } = badgeFor(status);

                const payToMemberId = primaryMemberId(r);
                const mustHaveMember = up(tr?.pay_to) === 'EMPLOYEE';
                const disabled = mustHaveMember && !payToMemberId;

                return (
                  <tr
                    key={safeText((r as any)?.id) || idx}
                    className="border-b border-black/5 last:border-0 hover:bg-black/[0.02]"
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
                          <div className="mt-0.5 max-w-[260px] truncate text-[11px] font-medium text-black/45">
                            {safeText((r as any)?.note) || '—'}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-3 text-sm font-medium text-black/70">{nip}</td>
                    <td className="px-5 py-3 text-sm font-medium text-black/70">{jenis}</td>

                    <td className="px-5 py-3 text-sm font-medium text-black/70">
                      <div className="max-w-[420px] truncate">{tujuan}</div>
                    </td>

                    <td className="px-5 py-3 text-sm font-medium text-black/70">{prd}</td>

                    <td className="px-5 py-3 text-sm font-medium text-black/70">
                      <div className="font-semibold text-black tabular-nums">
                        {money(amt)} {ccy}
                      </div>
                    </td>

                    <td className="px-5 py-3 text-sm font-medium text-black/70">{payTo}</td>

                    <td className="px-5 py-3">
                      <Badge variant={variant as any} size="small">
                        {label}
                      </Badge>
                    </td>

                    <td className="px-5 py-3 text-sm font-medium text-black/70">
                      {fmtDate((r as any)?.created_at)}
                    </td>

                    <td className="px-5 py-3 text-right">
                      <Button
                        size="small"
                        variant="outline-general"
                        className="rounded-2xl px-4 text-xs"
                        onClick={() => onPay(r)}
                        disabled={disabled}
                        title={disabled ? 'Member ID tidak ditemukan (pay_to EMPLOYEE)' : 'Bayar'}
                      >
                        Bayar
                        <ExternalLink className="ml-2 h-4 w-4" />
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

export default function FinancePayReimbursementSection() {
  const router = useRouter();

  const [view, setView] = useState<ViewMode>('table');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [perPage] = useState(10);

  const { rows, meta, loading, isValidating, mutate, error } = usePayReimbursementQueue({
    page,
    per_page: perPage,
    sort: 'created_at',
    order: 'desc',
  });

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return rows || [];

    return (rows || []).filter((r: FinanceQueueRow) => {
      const tr: any = r.trip_reimbursement;
      const blob = [
        safeText((r as any)?.id),
        fullName(r),
        safeText(r.requester?.nip),
        safeText(r.type_info?.name),
        safeText(r.trip_detail?.trip_destination),
        safeText((r as any)?.note),
        safeText(r.status),
        safeText(tr?.status),
        safeText(tr?.pay_to),
        safeText((r as any)?.created_at),
      ]
        .join(' ')
        .toLowerCase();

      return blob.includes(s);
    });
  }, [rows, q]);

  const onPay = useCallback(
    (r: FinanceQueueRow) => {
      const id = safeText((r as any)?.id);
      if (!id) return;
      router.push(`/dinas/pay-reimbursement/${id}`);
    },
    [router]
  );

  const clearSearch = () => {
    setQ('');
    setPage(1);
  };

  const totalPages = Number((meta as any)?.total_pages ?? (meta as any)?.totalPages ?? 1) || 1;
  const currentPage = Number((meta as any)?.page ?? page) || page;

  if (error) {
    return (
      <Card className="rounded-3xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-700">
        <div className="font-semibold">Request failed</div>
        <div className="mt-2 text-xs font-medium break-all text-rose-700/80">{String(error)}</div>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold tracking-tight text-black">Pay Reimbursement</h2>
          <p className="text-sm font-medium text-black/50">
            Daftar reimbursement yang perlu dibayar (Finance).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Toggle (desktop only) */}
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
            onClick={() => mutate()}
            disabled={loading || isValidating}
          >
            <RefreshCw className={['mr-2 h-4 w-4', isValidating ? 'animate-spin' : ''].join(' ')} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Filter bar */}
      <Card className="rounded-3xl border border-black/10 bg-white p-3 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex-1 space-y-1">
            <div className="text-sm font-semibold text-black/70">Cari</div>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-black/35" />
              <Input
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setPage(1);
                }}
                placeholder="Cari nama / NIP / trip / status / catatan…"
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
              onClick={clearSearch}
            >
              <X className="mr-2 h-4 w-4" />
              Clear
            </Button>
          </div>
        </div>
      </Card>

      {/* Content */}
      {loading ? (
        <Card className="rounded-3xl border border-black/10 bg-white px-4 py-6 text-sm font-semibold text-black/55 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
          Loading…
        </Card>
      ) : filtered.length === 0 ? (
        <Card className="rounded-3xl border border-black/10 bg-white px-4 py-6 text-sm font-semibold text-black/55 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
          Tidak ada antrian pay reimbursement di page ini.
        </Card>
      ) : (
        <>
          {/* Mobile ALWAYS cards */}
          <div className="grid gap-3 sm:grid-cols-2 lg:hidden">
            {filtered.map((r, idx) => (
              <FinancePayReimCard key={safeText((r as any)?.id) || idx} row={r} onPay={onPay} />
            ))}
          </div>

          {/* Desktop toggle */}
          <div className="hidden lg:block">
            {view === 'cards' ? (
              <div className="grid gap-3 xl:grid-cols-3 2xl:grid-cols-4">
                {filtered.map((r, idx) => (
                  <FinancePayReimCard key={safeText((r as any)?.id) || idx} row={r} onPay={onPay} />
                ))}
              </div>
            ) : (
              <DesktopTable rows={filtered} onPay={onPay} />
            )}
          </div>
        </>
      )}

      {/* Meta + Pagination */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-sm font-medium text-black/55">
          page <span className="font-semibold text-black">{currentPage}</span> /{' '}
          <span className="font-semibold text-black">{totalPages}</span>
          {meta ? (
            <span className="ml-2 text-black/45">• total {(meta as any)?.total ?? '—'}</span>
          ) : null}
        </div>

        {totalPages > 1 ? (
          <div className="flex items-center gap-2">
            <Button
              size="small"
              variant="outline-general"
              className="rounded-2xl"
              disabled={currentPage <= 1 || loading || isValidating}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Prev
            </Button>

            <Button
              size="small"
              variant="outline-general"
              className="rounded-2xl"
              disabled={currentPage >= totalPages || loading || isValidating}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
