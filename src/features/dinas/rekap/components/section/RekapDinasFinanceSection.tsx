// src/features/dinas/rekap/components/section/RekapDinasFinanceSection.tsx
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
  ChevronDown,
  ExternalLink,
  Hash,
} from 'lucide-react';
import { paths } from '@/routes/paths';
import { encodeId } from '@/utils/encode';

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

import type { BusinessTrip, BusinessTripStatus, PageMeta, SortOrder } from '@/types/dinas';
import { useRekapDinasFinance } from '../../hooks/useRekapDinasFinance';

/* ================= types ================= */

type ViewMode = 'table' | 'cards';

/* ================= helpers ================= */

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

function shortId(id?: string) {
  const s = safeText(id);
  if (!s) return '—';
  return s.length <= 14 ? s : `${s.slice(0, 8)}…${s.slice(-4)}`;
}

function getUserFromTrip(trip: BusinessTrip) {
  const t: any = trip as any;
  return (trip?.requester as any) || t?.user || t?.requester || null;
}

function fullName(u: any) {
  const fn = safeText(u?.first_name);
  const ln = safeText(u?.last_name);
  const full = `${fn} ${ln}`.trim();
  return full || safeText(u?.full_name) || safeText(u?.name) || safeText(u?.email) || '—';
}

function getNamaTrip(trip: BusinessTrip): string {
  return fullName(getUserFromTrip(trip));
}

function getNipTrip(trip: BusinessTrip): string {
  const u = getUserFromTrip(trip);
  return safeText(u?.nip) || '—';
}

function getAvatarTrip(trip: BusinessTrip): string | undefined {
  const u = getUserFromTrip(trip);
  return u?.photo_url || u?.avatar_url || u?.avatar || u?.profile_photo || undefined;
}

function badgeFor(statusRaw?: string | null) {
  const s = up(statusRaw || 'SUBMITTED');

  if (s.includes('REJECT')) return { variant: 'danger' as const, label: 'REJECTED' };
  if (s.includes('APPROV')) return { variant: 'success' as const, label: 'APPROVED' };
  if (s.includes('PAID')) return { variant: 'success' as const, label: 'PAID' };
  if (s.includes('REAL')) return { variant: 'outline' as const, label: 'REALIZED' };
  if (s.includes('PENDING')) return { variant: 'pending' as const, label: 'PENDING' };

  return { variant: 'pending' as const, label: s || 'SUBMITTED' };
}

function getTripType(trip: BusinessTrip) {
  const t: any = trip as any;
  return safeText(t?.type_info?.name || t?.type_info?.code || 'Dinas');
}

function getTripDestination(trip: BusinessTrip) {
  const t: any = trip as any;
  return safeText(trip?.trip_detail?.trip_destination ?? t?.destination ?? '—');
}

function getTripPeriod(trip: BusinessTrip) {
  const start = toID(trip?.start_date);
  const end = toID(trip?.end_date);
  return start && end ? `${start} – ${end}` : start || end || '—';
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

function ListSkeleton() {
  return (
    <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
      <div className="h-5 w-60 animate-pulse rounded bg-black/10" />
      <div className="mt-4 space-y-3">
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className="h-12 w-full animate-pulse rounded-2xl bg-black/[0.04]" />
        ))}
      </div>
    </Card>
  );
}

/* ================= cards view ================= */

function RekapTripCard({ trip, onDetail }: { trip: BusinessTrip; onDetail: (id: string) => void }) {
  const id = safeText((trip as any)?.id);

  const nama = getNamaTrip(trip);
  const nip = getNipTrip(trip);
  const avatar = getAvatarTrip(trip);

  const jenis = getTripType(trip);
  const tujuan = getTripDestination(trip);
  const periode = getTripPeriod(trip);

  const { variant, label } = badgeFor((trip as any)?.status as BusinessTripStatus);

  return (
    <Card
      className="group overflow-hidden rounded-3xl border border-black/10 bg-white p-0 shadow-[0_14px_40px_rgba(0,0,0,0.06)] transition hover:-translate-y-[1px] hover:shadow-[0_18px_55px_rgba(0,0,0,0.10)]"
      role="button"
      tabIndex={0}
      onClick={() => id && onDetail(id)}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && id) onDetail(id);
      }}
    >
      {/* header */}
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
                  <span className="mx-2 text-black/20">•</span>
                  <span className="font-semibold text-black/50">ID:</span>{' '}
                  <span className="tabular-nums">{shortId(id)}</span>
                </div>
              </div>

              <Badge variant={variant as any} size="small" className="shrink-0">
                {label}
              </Badge>
            </div>
          </div>
        </div>
      </div>

      {/* body */}
      <div className="space-y-3 p-4">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <StatChip icon={CalendarDays} label="Periode" value={periode} />
          <StatChip icon={ChevronDown} label="Jenis" value={jenis} />
          <div className="sm:col-span-2">
            <StatChip icon={MapPin} label="Tujuan" value={tujuan} />
          </div>
          <div className="sm:col-span-2">
            <StatChip icon={Hash} label="Request ID" value={shortId(id)} title={id} />
          </div>
        </div>

        <div className="flex justify-end">
          <Button
            size="large"
            variant="outline-general"
            className="h-10 rounded-2xl px-4"
            onClick={(e) => {
              e.stopPropagation();
              if (id) onDetail(id);
            }}
            disabled={!id}
          >
            Detail
            <ExternalLink className="ml-2 h-4 w-4" />
          </Button>
        </div>
      </div>
    </Card>
  );
}

/* ================= table view ================= */

function DesktopTable({
  rows,
  onDetail,
}: {
  rows: BusinessTrip[];
  onDetail: (id: string) => void;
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
                  Belum ada rekap dinas.
                </td>
              </tr>
            ) : (
              rows.map((trip, idx) => {
                const id = safeText((trip as any)?.id);

                const nama = getNamaTrip(trip);
                const nip = getNipTrip(trip);
                const avatar = getAvatarTrip(trip);

                const jenis = getTripType(trip);
                const tujuan = getTripDestination(trip);
                const periode = getTripPeriod(trip);

                const { variant, label } = badgeFor((trip as any)?.status as BusinessTripStatus);

                return (
                  <tr
                    key={id || idx}
                    className="cursor-pointer border-b border-black/5 last:border-0 hover:bg-black/[0.02]"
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
                          <div className="max-w-[260px] truncate text-sm font-semibold text-black">
                            {nama}
                          </div>
                          <div className="mt-0.5 text-xs font-medium text-black/45">
                            ID: <span className="tabular-nums">{shortId(id)}</span>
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

/* ================= component ================= */

export default function RekapDinasFinanceSection() {
  const router = useRouter();

  const [view, setView] = useState<ViewMode>('table');

  const [page, setPage] = useState(1);
  const perPage = 10;

  const [status, setStatus] = useState<string | undefined>(undefined);
  const [q, setQ] = useState('');

  const query = useMemo(() => {
    const order: SortOrder = 'DESC';
    const search = q?.trim() || undefined;

    // ✅ kompatibel: kalau hook expect per_page / perPage, kita kirim dua-duanya
    return {
      page,
      per_page: perPage,
      perPage,
      status,
      search,
      sort: 'created_at',
      order,
    } as any;
  }, [page, perPage, status, q]);

  const { data, loading, error, mutate, isValidating } = useRekapDinasFinance(query);

  const rows: BusinessTrip[] = useMemo(() => (data?.data || []) as BusinessTrip[], [data?.data]);
  const meta: PageMeta | undefined = data?.meta as any;

  const filtered = useMemo(() => {
    const s = safeText(q).toLowerCase();
    if (!s) return rows || [];
    return (rows || []).filter((trip) => {
      const id = safeText((trip as any)?.id).toLowerCase();
      const nama = getNamaTrip(trip).toLowerCase();
      const nip = getNipTrip(trip).toLowerCase();
      const tujuan = getTripDestination(trip).toLowerCase();
      const jenis = getTripType(trip).toLowerCase();
      const st = up((trip as any)?.status).toLowerCase();
      return (
        id.includes(s) ||
        nama.includes(s) ||
        nip.includes(s) ||
        tujuan.includes(s) ||
        jenis.includes(s) ||
        st.includes(s)
      );
    });
  }, [rows, q]);

  const goToDetail = (id: string) => router.push(`${paths.dinas.rekapDinas}/${encodeId(id)}`);

  const clearFilter = () => {
    setQ('');
    setStatus(undefined);
    setPage(1);
  };

  const onRefresh = () => {
    if (typeof mutate === 'function') mutate();
  };

  const totalPages = Number((meta as any)?.totalPages ?? (meta as any)?.total_pages ?? 1);
  const currentPage = Number((meta as any)?.page ?? (meta as any)?.current_page ?? page);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold tracking-tight text-black">
            Rekap Dinas (Finance)
          </h2>
          <p className="text-sm font-medium text-black/50">
            Riwayat dinas yang sudah diproses oleh Finance (read-only).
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
            <RefreshCw className={['mr-2 h-4 w-4', isValidating ? 'animate-spin' : ''].join(' ')} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Filter bar */}
      <Card className="rounded-3xl border border-black/10 bg-white p-3 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex-1 space-y-1">
            <div className="text-sm font-semibold text-black/70">Cari rekap dinas</div>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-black/35" />
              <Input
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setPage(1);
                }}
                placeholder="Cari ID / nama / NIP / tujuan / jenis / status…"
                className="h-10 w-full rounded-2xl border border-black/10 pl-9 text-sm font-medium text-black/80 shadow-sm focus-visible:ring-2 focus-visible:ring-black/20"
              />
            </div>
          </div>

          <div className="space-y-1 lg:w-[260px]">
            <div className="text-sm font-semibold text-black/70">Status</div>
            <Select
              value={status ?? 'ALL'}
              onValueChange={(val) => {
                const v = val === 'ALL' ? undefined : val;
                setStatus(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-10 w-full rounded-2xl border border-black/10 bg-white px-3 text-sm shadow-sm focus:ring-2 focus:ring-black/20">
                <SelectValue placeholder="Semua status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua status</SelectItem>
                <SelectItem value="SUBMITTED">Submitted</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="APPROVED">Approved</SelectItem>
                <SelectItem value="REJECTED">Rejected</SelectItem>
                <SelectItem value="PAID">Paid</SelectItem>
                <SelectItem value="REALIZED">Realized</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="lg:pt-[22px]">
            <Button
              type="button"
              variant="outline-general"
              className="h-10 w-full rounded-2xl lg:w-auto"
              disabled={!q && !status}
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
          {safeText((error as any)?.message) || 'Gagal memuat rekap dinas finance.'}
        </Card>
      ) : null}

      {/* Content */}
      {loading ? (
        <ListSkeleton />
      ) : filtered.length === 0 ? (
        <Card className="rounded-3xl border border-black/10 bg-white px-4 py-6 text-sm font-semibold text-black/55 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
          Belum ada rekap dinas.
        </Card>
      ) : (
        <>
          {/* Mobile ALWAYS cards */}
          <div className="grid gap-3 sm:grid-cols-2 lg:hidden">
            {filtered.map((trip, idx) => (
              <RekapTripCard
                key={safeText((trip as any)?.id) || idx}
                trip={trip}
                onDetail={goToDetail}
              />
            ))}
          </div>

          {/* Desktop toggle */}
          <div className="hidden lg:block">
            {view === 'cards' ? (
              <div className="grid gap-3 xl:grid-cols-3 2xl:grid-cols-4">
                {filtered.map((trip, idx) => (
                  <RekapTripCard
                    key={safeText((trip as any)?.id) || idx}
                    trip={trip}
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
              onClick={() => setPage(currentPage - 1)}
            >
              Prev
            </Button>
            <Button
              size="small"
              variant="outline-general"
              className="rounded-2xl"
              disabled={currentPage >= totalPages || loading}
              onClick={() => setPage(currentPage + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
