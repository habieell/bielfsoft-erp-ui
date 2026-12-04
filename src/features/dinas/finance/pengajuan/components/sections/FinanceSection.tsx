// ui-hris/src/features/dinas/finance/pengajuan/components/sections/FinanceSection.tsx
'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { format } from 'date-fns';
import { id as localeID } from 'date-fns/locale';
import {
  Search,
  X,
  LayoutList,
  LayoutGrid,
  ChevronDown,
  MapPin,
  CalendarDays,
  Building2,
} from 'lucide-react';

import { useDebounce } from '@/hooks/useDebounce';

import { encodeId } from '@/utils/encode';
import { paths } from '@/routes/paths';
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

import { useGetAllCompany } from '@/api/company';

import type {
  BusinessTrip,
  BusinessTripStatus,
  PageMeta,
  SortOrder,
  FinanceBusinessTripListQuery,
} from '@/types/dinas';

import FinancePengajuanSkeleton from '../FinancePengajuanSkeleton';
import { useFinancePengajuan } from '../../hooks/useFinancePengajuan';

/* ───────────────── helpers ───────────────── */

type ViewMode = 'table' | 'cards';
type FinanceMode = 'list' | 'request_me';

function useIsMobile(breakpointPx = 1024) {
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

function toID(dateStr?: string | null) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(+d)) return '';
  return format(d, 'dd MMM yyyy', { locale: localeID });
}

function getUserFromTrip(trip: BusinessTrip) {
  const t: any = trip as any;
  return (trip?.requester as any) || t?.user || t?.requester || null;
}

function getNamaTrip(trip: BusinessTrip): string {
  const u = getUserFromTrip(trip);
  const name = [u?.first_name, u?.last_name].filter(Boolean).join(' ').trim();
  return name || u?.full_name || u?.name || u?.email || '—';
}

function getNipTrip(trip: BusinessTrip): string {
  const u = getUserFromTrip(trip);
  return u?.nip || '—';
}

function getAvatarTrip(trip: BusinessTrip): string | undefined {
  const u = getUserFromTrip(trip);
  return u?.photo_url || u?.avatar_url || u?.avatar || u?.profile_photo || undefined;
}

function getStatusBadge(status?: string | null) {
  const v = (status || 'SUBMITTED').toUpperCase();
  if (v === 'APPROVED') return { variant: 'success' as const, label: 'APPROVED' };
  if (v === 'REJECTED') return { variant: 'danger' as const, label: 'REJECTED' };
  if (v === 'PENDING') return { variant: 'pending' as const, label: 'PENDING' };
  return { variant: 'pending' as const, label: 'SUBMITTED' };
}

function getTripType(trip: BusinessTrip) {
  const t: any = trip as any;
  return t?.type_info?.name || t?.type_info?.code || 'Dinas';
}

function getTripDestination(trip: BusinessTrip) {
  const t: any = trip as any;
  return trip?.trip_detail?.trip_destination ?? t?.destination ?? '—';
}

function getTripPeriod(trip: BusinessTrip) {
  const start = toID(trip?.start_date);
  const end = toID(trip?.end_date);
  return start && end ? `${start} – ${end}` : start || end || '—';
}

function safeText(v: any) {
  return String(v ?? '').trim();
}

/** fallback client-side: ambil company_id dari object trip (robust) */
function getTripCompanyId(trip: BusinessTrip): string {
  const t: any = trip as any;
  const u: any = getUserFromTrip(trip) as any;

  return (
    safeText(t?.company_id) ||
    safeText(t?.company?.id) ||
    safeText(t?.company_info?.id) ||
    safeText(u?.company?.id) ||
    safeText(u?.company_info?.id) ||
    safeText(u?.company_id) ||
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
          className="mt-0.5 min-w-0 truncate text-[13px] leading-tight font-semibold text-black tabular-nums"
          title={title ?? value}
        >
          {value}
        </div>
      </div>
    </div>
  );
}

/* ───────────────── cards view ───────────────── */

function FinanceTripCard({
  trip,
  onDetail,
}: {
  trip: BusinessTrip;
  onDetail: (id: string) => void;
}) {
  const id = safeText((trip as any)?.id);
  const nama = getNamaTrip(trip);
  const nip = getNipTrip(trip);
  const avatar = getAvatarTrip(trip);

  const jenis = getTripType(trip);
  const tujuan = getTripDestination(trip);
  const periode = getTripPeriod(trip);

  const { variant, label } = getStatusBadge((trip as any).status as BusinessTripStatus);

  return (
    <Card className="group overflow-hidden rounded-3xl border border-black/10 bg-white p-0 shadow-[0_14px_40px_rgba(0,0,0,0.06)] transition hover:-translate-y-[1px] hover:shadow-[0_18px_55px_rgba(0,0,0,0.10)]">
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
              </div>

              <Badge variant={variant} size="small" className="shrink-0">
                {label}
              </Badge>
            </div>

            <div className="mt-1 text-[11px] font-medium text-black/45">
              <span className="mr-1 font-semibold text-black/50">ID:</span>
              <span className="break-all" title={id}>
                {id || '—'}
              </span>
            </div>

            <div className="mt-0.5 text-[11px] font-medium text-black/45">
              <span className="mr-1 font-semibold text-black/50">NIP:</span>
              <span className="tabular-nums" title={nip}>
                {nip || '—'}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-3 p-4">
        <div className="grid grid-cols-2 gap-2">
          <StatChip icon={CalendarDays} label="Periode" value={periode} />
          <StatChip icon={ChevronDown} label="Jenis" value={jenis} />
          <div className="col-span-2">
            <StatChip icon={MapPin} label="Tujuan" value={tujuan} />
          </div>
        </div>

        <div className="flex justify-end">
          <Button
            size="large"
            variant="outline-general"
            className="h-10 rounded-2xl px-4"
            onClick={() => id && onDetail(id)}
            disabled={!id}
          >
            Detail
          </Button>
        </div>
      </div>
    </Card>
  );
}

/* ───────────────── table view ───────────────── */

function DesktopTable({
  rows,
  onDetail,
}: {
  rows: BusinessTrip[];
  onDetail: (id: string) => void;
}) {
  return (
    <Card className="overflow-hidden rounded-3xl border border-black/10 bg-white p-0 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1100px] border-separate border-spacing-0 text-sm">
          <thead>
            <tr className="bg-black text-xs font-semibold tracking-wide text-white uppercase">
              <th className="border-b border-black/10 px-5 py-3 text-left">Karyawan</th>
              <th className="border-b border-black/10 px-5 py-3 text-left">NIP</th>
              <th className="border-b border-black/10 px-5 py-3 text-left">Jenis</th>
              <th className="border-b border-black/10 px-5 py-3 text-left">Tujuan</th>
              <th className="border-b border-black/10 px-5 py-3 text-left">Periode</th>
              <th className="border-b border-black/10 px-5 py-3 text-left">Status</th>
              <th className="border-b border-black/10 px-5 py-3 text-right">Aksi</th>
            </tr>
          </thead>

          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-5 py-10 text-center text-sm font-semibold text-black/45"
                >
                  Belum ada pengajuan dinas.
                </td>
              </tr>
            ) : (
              rows.map((trip: BusinessTrip, idx: number) => {
                const id = safeText((trip as any).id);
                const nama = getNamaTrip(trip);
                const nip = getNipTrip(trip);
                const avatar = getAvatarTrip(trip);

                const jenis = getTripType(trip);
                const tujuan = getTripDestination(trip);
                const periode = getTripPeriod(trip);

                const { variant, label } = getStatusBadge(
                  (trip as any).status as BusinessTripStatus
                );

                return (
                  <tr
                    key={id || idx}
                    className="border-b border-black/5 last:border-0 hover:bg-black/[0.02]"
                    onClick={() => id && onDetail(id)}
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
                          <div className="max-w-[240px] truncate text-sm font-semibold text-black">
                            {nama}
                          </div>
                          <div className="mt-0.5 text-xs font-medium text-black/45">ID: {id}</div>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-3 text-sm font-medium text-black/70">{nip}</td>
                    <td className="px-5 py-3 text-sm font-medium text-black/70">{jenis}</td>
                    <td className="px-5 py-3 text-sm font-medium text-black/70">
                      <div className="max-w-[360px] truncate">{tujuan}</div>
                    </td>
                    <td className="px-5 py-3 text-sm font-medium text-black/70">{periode}</td>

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
                        onClick={() => id && onDetail(id)}
                        disabled={!id}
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

/* ───────────────── component ───────────────── */

type FinanceQueryExtended = FinanceBusinessTripListQuery & {
  company_id?: string;
};

export default function FinanceSection() {
  const router = useRouter();
  const isMobile = useIsMobile(1024);

  // input state (langsung update UI)
  const [qInput, setQInput] = useState('');
  // debounced value (buat query API)
  const q = useDebounce(qInput, 450);

  const [view, setView] = useState<ViewMode>('table');
  const effectiveView: ViewMode = isMobile ? 'cards' : view;

  const [page, setPage] = useState(1);
  const perPage = 10;

  const [status, setStatus] = useState<string | undefined>(undefined);

  // company filter
  const [companyId, setCompanyId] = useState<string | undefined>(undefined);

  const [mode] = useState<FinanceMode>('list');

  // master company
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

  const query: FinanceQueryExtended = useMemo(() => {
    const order: SortOrder = 'DESC';
    const search = q?.trim() || undefined;

    return {
      page,
      perPage,
      status,
      search,
      sort: 'created_at',
      order,
      onlyPending: false,
      company_id: companyId || undefined,
      ...(mode === 'request_me' ? { type: 'request_me' as const } : {}),
    };
  }, [page, perPage, status, q, mode, companyId]);

  const { data, loading, error } = useFinancePengajuan(query);

  const rows: BusinessTrip[] = useMemo(() => (data?.data || []) as BusinessTrip[], [data?.data]);
  const meta: PageMeta | undefined = data?.meta;

  // filtered pakai q yang debounced biar gak berat tiap ketik
  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();

    return rows.filter((trip: BusinessTrip) => {
      if (s) {
        const nama = getNamaTrip(trip).toLowerCase();
        const nip = getNipTrip(trip).toLowerCase();
        const tujuan = getTripDestination(trip).toLowerCase();
        const id = safeText((trip as any)?.id).toLowerCase();

        const okSearch =
          nama.includes(s) || nip.includes(s) || tujuan.includes(s) || id.includes(s);
        if (!okSearch) return false;
      }

      if (companyId) {
        const tripCompanyId = getTripCompanyId(trip);
        if (!tripCompanyId) return false;
        if (tripCompanyId !== companyId) return false;
      }

      return true;
    });
  }, [rows, q, companyId]);

  const goToDetail = (id: string) =>
    router.push(`${paths.dinas.pengajuanDinasFinance}/${encodeId(id)}`);

  const clearFilter = () => {
    setQInput('');
    setStatus(undefined);
    setCompanyId(undefined);
    setPage(1);
  };

  const canClear = !!qInput || !!status || !!companyId;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold tracking-tight text-black">
            Pengajuan Dinas (Finance)
          </h2>
          <p className="text-sm font-medium text-black/50">
            Ringkasan &amp; daftar pengajuan dinas untuk proses Finance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isMobile && (
            <div className="inline-flex h-10 overflow-hidden rounded-2xl border border-black/10 bg-white shadow-sm">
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
                <span className="hidden sm:inline">Table</span>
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
                <span className="hidden sm:inline">Cards</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Filter bar */}
      <Card className="rounded-3xl border border-black/10 bg-white p-3 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex-1 space-y-1">
            <div className="text-sm font-semibold text-black/70">Cari pengajuan</div>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-black/35" />
              <Input
                value={qInput}
                onChange={(e) => {
                  setQInput(e.target.value);
                  setPage(1);
                }}
                placeholder="Cari ID / nama / NIP / tujuan…"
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
                  <SelectItem value="SUBMITTED">Submitted</SelectItem>
                  <SelectItem value="PENDING">Pending</SelectItem>
                  <SelectItem value="APPROVED">Approved</SelectItem>
                  <SelectItem value="REJECTED">Rejected</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Perusahaan */}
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
              className="col-span-2 h-10 rounded-2xl lg:col-span-1 lg:mt-[22px]"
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
          Gagal memuat data dinas finance: {safeText((error as any)?.message) || 'Unknown error'}
        </Card>
      )}

      {/* Content */}
      {loading ? (
        <FinancePengajuanSkeleton />
      ) : filtered.length === 0 ? (
        <Card className="flex items-center gap-2 rounded-3xl border border-black/10 bg-white px-4 py-6 text-sm font-semibold text-black/55 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-2xl bg-black/[0.06]">
            <ChevronDown className="h-4 w-4 text-black/50" />
          </span>
          Belum ada pengajuan dinas.
        </Card>
      ) : effectiveView === 'cards' ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((trip: BusinessTrip, idx: number) => (
            <FinanceTripCard
              key={safeText((trip as any)?.id) || idx}
              trip={trip}
              onDetail={goToDetail}
            />
          ))}
        </div>
      ) : (
        <DesktopTable rows={filtered} onDetail={goToDetail} />
      )}

      {/* Pagination */}
      {meta && meta.totalPages > 1 && (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-sm font-medium text-black/55">
            Halaman <span className="font-semibold text-black">{meta.page}</span> dari{' '}
            <span className="font-semibold text-black">{meta.totalPages}</span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="small"
              variant="outline-general"
              className="rounded-2xl"
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
            >
              Prev
            </Button>
            <Button
              size="small"
              variant="outline-general"
              className="rounded-2xl"
              disabled={page >= meta.totalPages}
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
