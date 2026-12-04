// ui-hris/src/features/dinas/finance/realization/components/sections/FinanceSection.tsx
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
  Building2,
} from 'lucide-react';

import { useDebounce } from '@/hooks/useDebounce';
import { useGetAllCompany } from '@/api/company';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';

import FinanceRealizationSkeleton from '../FinanceRealizationSkeleton';
import { useFinanceRealization } from '../../hooks/useFinanceRealization';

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

/** response queue: item.requester ada */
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

/**
 * Dari response:
 * item.trip_advances: [{ id, approved_amount, realized_amount, realization_status, status, items: [...] }]
 */
function pickAdvance(item: any) {
  const arr = Array.isArray(item?.trip_advances) ? item.trip_advances : [];
  return arr?.[0] ?? null;
}

function getAdvanceId(item: any) {
  const a = pickAdvance(item);
  return safeText(a?.id) || '';
}

function getAdvanceApprovedAmount(item: any) {
  const a = pickAdvance(item);
  return a?.approved_amount ?? a?.approvedAmount ?? a?.amount ?? null;
}

function getAdvanceRealizedAmount(item: any) {
  const a = pickAdvance(item);
  return a?.realized_amount ?? a?.realizedAmount ?? 0;
}

/** status queue realisasi: realization_status biasanya PENDING */
function getRealizationStatus(item: any) {
  const a = pickAdvance(item);
  return (
    safeText(a?.realization_status || a?.realizationStatus || a?.status || item?.status) ||
    'PENDING'
  );
}

function badgeFor(statusRaw?: string) {
  const s = up(statusRaw);

  // realisasi states
  if (s === 'PENDING' || s === 'PENDING_REALIZATION')
    return { variant: 'pending' as const, label: s };
  if (s === 'SUBMITTED') return { variant: 'purple' as const, label: 'SUBMITTED' };
  if (s === 'VERIFIED' || s === 'REALIZED') return { variant: 'success' as const, label: s };
  if (s === 'REJECTED') return { variant: 'danger' as const, label: 'REJECTED' };

  return { variant: 'outline' as const, label: s || '—' };
}

/** robust company_id extractor (buat filter company) */
function getItemCompanyId(item: any): string {
  const u: any = getRequester(item);
  const td: any = item?.trip_detail;

  return (
    safeText(item?.company_id) ||
    safeText(item?.company?.id) ||
    safeText(item?.company_info?.id) ||
    safeText(td?.company_id) ||
    safeText(td?.company?.id) ||
    safeText(u?.company_id) ||
    safeText(u?.company?.id) ||
    safeText(u?.company_info?.id) ||
    safeText(u?.business_unit?.company?.id) ||
    ''
  );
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

function FinanceRealizationCard({ item, onDetail }: { item: any; onDetail: (id: string) => void }) {
  const requestId = safeText(item?.id);
  const nama = getNama(item);
  const nip = getNip(item);
  const avatar = getAvatar(item);

  const jenis = getTypeName(item);
  const tujuan = getDestination(item);
  const periode = getPeriod(item);

  const advApproved = getAdvanceApprovedAmount(item);
  const realized = getAdvanceRealizedAmount(item);

  const status = getRealizationStatus(item);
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
      {/* HEADER (clean) */}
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

              <Badge variant={variant} size="small" className="shrink-0">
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
            <StatChip icon={Wallet} label="Advance Disetujui" value={`Rp ${money(advApproved)}`} />
          </div>

          <div className="sm:col-span-2">
            <StatChip icon={ReceiptText} label="Realisasi" value={`Rp ${money(realized)}`} />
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
            Detail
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
              <th className="border-b border-black/10 px-5 py-3 text-left">Advance</th>
              <th className="border-b border-black/10 px-5 py-3 text-left">Realisasi</th>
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
                  Belum ada antrian realisasi.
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

                const advApproved = getAdvanceApprovedAmount(it);
                const realized = getAdvanceRealizedAmount(it);

                const status = getRealizationStatus(it);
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
                        Rp {money(advApproved)}
                      </div>
                    </td>

                    <td className="px-5 py-3 text-sm font-medium text-black/70">
                      <div className="font-semibold text-black tabular-nums">
                        Rp {money(realized)}
                      </div>
                    </td>

                    <td className="px-5 py-3">
                      <Badge variant={variant} size="small">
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

export default function FinanceSection() {
  const router = useRouter();

  // ✅ debounce search biar ga nge-lag
  const [qInput, setQInput] = useState('');
  const q = useDebounce(qInput, 450);

  const [status, setStatus] = useState<string | undefined>(undefined);
  const [companyId, setCompanyId] = useState<string | undefined>(undefined);

  const [view, setView] = useState<ViewMode>('table');

  const [page, setPage] = useState(1);
  const per_page = 10;

  const { items, meta, loading, error, mutate, isValidating } = useFinanceRealization({
    page,
    perPage: per_page, // keep hook signature (perPage)
    sort: 'created_at',
    order: 'desc',
  } as any);

  // company options
  const { company: companies, companyLoading } = useGetAllCompany();
  const companyOptions = useMemo(() => {
    return (companies || [])
      .map((c: any) => ({
        id: safeText(c?.id),
        name: safeText(c?.name) || safeText(c?.company_name) || '—',
      }))
      .filter((c: any) => c.id && c.name && c.name !== '—')
      .sort((a: any, b: any) => a.name.localeCompare(b.name));
  }, [companies]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    const st = up(status);

    return (items || []).filter((it: any) => {
      // 1) search (debounced)
      if (s) {
        const requestId = safeText(it?.id).toLowerCase();
        const nama = getNama(it).toLowerCase();
        const nip = getNip(it).toLowerCase();
        const tujuan = getDestination(it).toLowerCase();
        const jenis = getTypeName(it).toLowerCase();
        const advId = getAdvanceId(it).toLowerCase();

        const okSearch =
          requestId.includes(s) ||
          advId.includes(s) ||
          nama.includes(s) ||
          nip.includes(s) ||
          tujuan.includes(s) ||
          jenis.includes(s);

        if (!okSearch) return false;
      }

      // 2) status filter
      if (st) {
        const cur = up(getRealizationStatus(it));

        // normalize common groupings
        if (st === 'PENDING') {
          if (!(cur === 'PENDING' || cur === 'PENDING_REALIZATION')) return false;
        } else if (st === 'VERIFIED') {
          if (!(cur === 'VERIFIED' || cur === 'REALIZED')) return false;
        } else {
          if (cur !== st) return false;
        }
      }

      // 3) company filter
      if (companyId) {
        const cid = getItemCompanyId(it);
        if (!cid) return false;
        if (cid !== companyId) return false;
      }

      return true;
    });
  }, [items, q, status, companyId]);

  const goToDetail = (requestId: string) => router.push(`/dinas/finance/realization/${requestId}`);

  const clearFilter = () => {
    setQInput('');
    setStatus(undefined);
    setCompanyId(undefined);
    setPage(1);
  };

  const onRefresh = () => mutate?.();

  const totalPages = Number(meta?.total_pages ?? meta?.totalPages ?? 1);
  const currentPage = Number(meta?.page ?? meta?.current_page ?? page);

  const canClear = !!qInput || !!status || !!companyId;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold tracking-tight text-black">
            Realisasi Dinas (Finance)
          </h2>
          <p className="text-sm font-medium text-black/50">Daftar request yang perlu realisasi.</p>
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
            <div className="text-sm font-semibold text-black/70">Cari realisasi</div>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-black/35" />
              <Input
                value={qInput}
                onChange={(e) => {
                  setQInput(e.target.value);
                  setPage(1);
                }}
                placeholder="Cari request ID / advance ID / nama / NIP / tujuan…"
                className="h-10 w-full rounded-2xl border border-black/10 pl-9 text-sm font-medium text-black/80 shadow-sm focus-visible:ring-2 focus-visible:ring-black/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 lg:flex lg:items-end lg:justify-end">
            {/* Status */}
            <div className="space-y-1 lg:w-56">
              <div className="text-sm font-semibold text-black/70">Status</div>
              <Select
                value={status ?? 'ALL'}
                onValueChange={(val) => {
                  const v = val === 'ALL' ? undefined : val;
                  setStatus(v);
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-10 w-full rounded-2xl border border-black/10 bg-white px-3 text-sm font-semibold text-black/70 shadow-sm">
                  <SelectValue placeholder="Semua status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Semua status</SelectItem>
                  <SelectItem value="PENDING">PENDING</SelectItem>
                  <SelectItem value="SUBMITTED">SUBMITTED</SelectItem>
                  <SelectItem value="VERIFIED">VERIFIED</SelectItem>
                  <SelectItem value="REALIZED">REALIZED</SelectItem>
                  <SelectItem value="REJECTED">REJECTED</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Company */}
            <div className="space-y-1 lg:w-72">
              <div className="text-sm font-semibold text-black/70">Perusahaan</div>
              <Select
                value={companyId ?? 'ALL'}
                onValueChange={(val) => {
                  const v = val === 'ALL' ? undefined : val;
                  setCompanyId(v);
                  setPage(1);
                }}
                disabled={companyLoading}
              >
                <SelectTrigger className="h-10 w-full rounded-2xl border border-black/10 bg-white px-3 text-sm font-semibold text-black/70 shadow-sm">
                  <div className="flex min-w-0 items-center gap-2">
                    <Building2 className="h-4 w-4 text-black/40" />
                    <div className="min-w-0">
                      <SelectValue placeholder={companyLoading ? 'Loading…' : 'Semua'} />
                    </div>
                  </div>
                </SelectTrigger>

                <SelectContent>
                  <SelectItem value="ALL">Semua</SelectItem>
                  {companyOptions.map((c: any) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Clear */}
            <Button
              type="button"
              variant="outline-general"
              className="col-span-2 h-10 w-full rounded-2xl lg:col-span-1 lg:w-auto"
              disabled={!canClear}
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
          Gagal memuat data realisasi finance:{' '}
          {safeText((error as any)?.response?.data?.message) ||
            safeText((error as any)?.message) ||
            'Unknown error'}
        </Card>
      )}

      {/* Content */}
      {loading ? (
        <FinanceRealizationSkeleton />
      ) : filtered.length === 0 ? (
        <Card className="flex items-center gap-2 rounded-3xl border border-black/10 bg-white px-4 py-6 text-sm font-semibold text-black/55 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-2xl bg-black/[0.06]">
            <ChevronDown className="h-4 w-4 text-black/50" />
          </span>
          Belum ada antrian realisasi.
        </Card>
      ) : (
        <>
          {/* Mobile ALWAYS cards */}
          <div className="grid gap-3 sm:grid-cols-2 lg:hidden">
            {filtered.map((it: any, idx: number) => (
              <FinanceRealizationCard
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
                  <FinanceRealizationCard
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
