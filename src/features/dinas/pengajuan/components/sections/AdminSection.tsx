// ui-hris/src/features/dinas/pengajuan/components/sections/AdminSection.tsx
'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { format } from 'date-fns';
import { id as localeID } from 'date-fns/locale';
import {
  Search,
  X,
  LayoutList,
  LayoutGrid,
  ArrowRight,
  CalendarDays,
  MapPin,
  BriefcaseBusiness,
  User2,
  BadgeCheck,
  Ban,
  Clock4,
  ChevronDown,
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

import type { BusinessTrip, BusinessTripStatus, PageMeta } from '@/types/dinas';
import { usePengajuanDinasAdminList } from '../../hooks/usePengajuanDinasAdminList';

/* ───────────────── types ───────────────── */

type ViewMode = 'table' | 'cards';

/* ───────────────── responsive helper ───────────────── */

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

/* ───────────────── helpers ───────────────── */

function upper(v?: string | null) {
  return (v || '').toString().toUpperCase();
}

function toID(dateStr?: string | null) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(+d)) return '';
  return format(d, 'dd MMM yyyy', { locale: localeID });
}

function safeId(v: any) {
  const id = (v ?? '').toString();
  return id && id !== 'undefined' && id !== 'null' ? id : '';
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
  return u?.nip || u?.employee_id || u?.employeeId || '—';
}

function getAvatarTrip(trip: BusinessTrip): string | undefined {
  const u = getUserFromTrip(trip);
  return u?.photo_url || u?.avatar_url || u?.avatar || u?.profile_photo || undefined;
}

function getTripType(trip: BusinessTrip) {
  const t: any = trip as any;
  return t?.type_info?.name || t?.type_info?.code || t?.type?.name || t?.trip_type?.name || 'Dinas';
}

function getTripDestination(trip: BusinessTrip) {
  const t: any = trip as any;
  return trip?.trip_detail?.trip_destination ?? t?.destination ?? t?.trip_destination ?? '—';
}

function getTripPeriod(trip: BusinessTrip) {
  const start = toID((trip as any)?.start_date);
  const end = toID((trip as any)?.end_date);
  return start && end ? `${start} – ${end}` : start || end || '—';
}

function getStatusBadge(status?: string | null) {
  const v = upper(status || 'SUBMITTED');

  if (v === 'APPROVED') return { variant: 'success' as const, label: 'APPROVED', icon: BadgeCheck };
  if (v === 'REJECTED') return { variant: 'danger' as const, label: 'REJECTED', icon: Ban };

  if (v === 'PENDING') return { variant: 'pending' as const, label: 'PENDING', icon: Clock4 };
  if (v === 'SUBMITTED') return { variant: 'pending' as const, label: 'SUBMITTED', icon: Clock4 };

  return { variant: 'outline' as const, label: v || 'UNKNOWN', icon: Clock4 };
}

function resolveMeta(meta?: PageMeta, fallbackPage = 1) {
  const m: any = meta || {};
  const page = m.page ?? m.current_page ?? fallbackPage ?? 1;
  const totalPages = m.totalPages ?? m.total_pages ?? m.last_page ?? 1;
  const total = m.total ?? 0;
  const perPage = m.perPage ?? m.per_page ?? 10;
  return { page, totalPages, total, perPage };
}

/* ───────────────── atoms ───────────────── */

function StatPill({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-black/10 bg-white px-3 py-2 shadow-[0_10px_30px_rgba(0,0,0,0.04)]">
      <div className="text-[11px] font-semibold text-black/45">{label}</div>
      <div className="mt-0.5 text-[13px] font-semibold text-black">{value}</div>
    </div>
  );
}

function SkeletonCard() {
  return (
    <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
      <div className="flex items-center gap-3">
        <div className="h-11 w-11 animate-pulse rounded-full bg-black/10" />
        <div className="min-w-0 flex-1">
          <div className="h-4 w-40 animate-pulse rounded bg-black/10" />
          <div className="mt-2 h-3 w-28 animate-pulse rounded bg-black/10" />
        </div>
        <div className="h-6 w-24 animate-pulse rounded-full bg-black/10" />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <div className="h-14 animate-pulse rounded-2xl bg-black/10" />
        <div className="h-14 animate-pulse rounded-2xl bg-black/10" />
        <div className="col-span-2 h-14 animate-pulse rounded-2xl bg-black/10" />
      </div>
      <div className="mt-4 flex justify-end">
        <div className="h-10 w-28 animate-pulse rounded-2xl bg-black/10" />
      </div>
    </Card>
  );
}

/* ───────────────── cards view ───────────────── */

function TripCard({ trip, onDetail }: { trip: BusinessTrip; onDetail: (id: string) => void }) {
  const id = safeId((trip as any)?.id);
  const nama = getNamaTrip(trip);
  const nip = getNipTrip(trip);
  const avatar = getAvatarTrip(trip);

  const jenis = getTripType(trip);
  const tujuan = getTripDestination(trip);
  const periode = getTripPeriod(trip);

  const { variant, label, icon: Icon } = getStatusBadge((trip as any)?.status);

  return (
    <Card className="group overflow-hidden rounded-3xl border border-black/10 bg-white p-0 shadow-[0_14px_40px_rgba(0,0,0,0.06)] transition hover:-translate-y-[1px] hover:shadow-[0_18px_55px_rgba(0,0,0,0.10)]">
      <div className="flex items-center gap-3 border-b border-black/10 bg-black/[0.04] px-4 py-3">
        <div className="relative h-11 w-11 overflow-hidden rounded-full bg-black/10">
          <Image
            src={avatar || '/images/avatar.svg'}
            alt={nama}
            width={44}
            height={44}
            className="h-11 w-11 object-cover"
          />
        </div>

        <div className="min-w-0">
          <div className="truncate text-[14px] font-semibold text-black">{nama}</div>
          <div className="mt-0.5 flex items-center gap-2 text-[11px] font-medium text-black/45">
            <span className="inline-flex items-center gap-1">
              <User2 className="h-3.5 w-3.5" />
              {nip}
            </span>
          </div>
        </div>

        <div className="ml-auto">
          <Badge variant={variant as any} size="small">
            <Icon className="h-3.5 w-3.5" />
            {label}
          </Badge>
        </div>
      </div>

      <div className="space-y-3 p-4">
        <div className="grid grid-cols-2 gap-2">
          <StatPill
            label="Jenis Dinas"
            value={
              <span className="inline-flex items-center gap-1.5">
                <BriefcaseBusiness className="h-4 w-4 text-black/50" />
                <span className="truncate">{jenis}</span>
              </span>
            }
          />
          <StatPill label="Status" value={<span className="truncate">{label}</span>} />
          <div className="col-span-2">
            <StatPill
              label="Tujuan"
              value={
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-black/50" />
                  <span className="truncate">{tujuan}</span>
                </span>
              }
            />
          </div>
          <div className="col-span-2">
            <StatPill
              label="Periode"
              value={
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="h-4 w-4 text-black/50" />
                  <span className="leading-5">{periode}</span>
                </span>
              }
            />
          </div>
        </div>

        <div className="flex justify-end">
          {/* ✅ sesuai request: Button pakai outline-general */}
          <Button
            variant="outline-general"
            size="large"
            className="rounded-2xl"
            onClick={() => id && onDetail(id)}
            disabled={!id}
          >
            Detail
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      </div>
    </Card>
  );
}

/* ───────────────── table view (desktop) ───────────────── */

function DesktopTable({
  rows,
  loading,
  onDetail,
}: {
  rows: BusinessTrip[];
  loading: boolean;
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
            {loading && rows.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-5 py-10 text-center text-sm font-semibold text-black/45"
                >
                  Memuat data dinas…
                </td>
              </tr>
            ) : rows.length === 0 ? (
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
                const id = safeId((trip as any)?.id) || String(idx);
                const nama = getNamaTrip(trip);
                const nip = getNipTrip(trip);
                const avatar = getAvatarTrip(trip);

                const jenis = getTripType(trip);
                const tujuan = getTripDestination(trip);
                const periode = getTripPeriod(trip);

                const {
                  variant,
                  label,
                  icon: Icon,
                } = getStatusBadge((trip as any)?.status as BusinessTripStatus);

                return (
                  <tr
                    key={id}
                    className="cursor-pointer border-b border-black/5 last:border-0 hover:bg-black/[0.02]"
                    onClick={() => safeId((trip as any)?.id) && onDetail(safeId((trip as any)?.id))}
                  >
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <div className="relative h-9 w-9 overflow-hidden rounded-full bg-black/10">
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
                      <div className="max-w-[360px] truncate">{tujuan}</div>
                    </td>

                    <td className="px-5 py-3 text-sm font-medium text-black/70">{periode}</td>

                    <td className="px-5 py-3">
                      <Badge variant={variant as any} size="small">
                        <Icon className="h-3.5 w-3.5" />
                        {label}
                      </Badge>
                    </td>

                    <td className="px-5 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                      <Button
                        size="small"
                        variant="outline-general"
                        className="rounded-2xl px-4 text-xs"
                        onClick={() =>
                          safeId((trip as any)?.id) && onDetail(safeId((trip as any)?.id))
                        }
                        disabled={!safeId((trip as any)?.id)}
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

export default function AdminSection() {
  const router = useRouter();
  const isMobile = useIsMobile(1024);

  const [view, setView] = useState<ViewMode>('table');
  const effectiveView: ViewMode = isMobile ? 'cards' : view;

  const [q, setQ] = useState('');

  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [status, setStatus] = useState<string | undefined>(undefined);

  const { rows, meta, loading, error } = usePengajuanDinasAdminList({
    page,
    perPage,
    status,
    search: q?.trim() || undefined,
    onlyPending: false,
    sort: 'created_at',
    order: 'DESC',
  });

  const normalizedStatus = useMemo(() => upper(status ?? 'ALL') || 'ALL', [status]);

  const filtered = useMemo(() => {
    const list = Array.isArray(rows) ? rows : [];
    const s = q.trim().toLowerCase();

    const bySearch = !s
      ? list
      : list.filter((trip: BusinessTrip) => {
          const nama = getNamaTrip(trip).toLowerCase();
          const nip = getNipTrip(trip).toLowerCase();
          const tujuan = getTripDestination(trip).toLowerCase();
          return nama.includes(s) || nip.includes(s) || tujuan.includes(s);
        });

    if (normalizedStatus === 'ALL') return bySearch;
    return bySearch.filter((t: any) => upper(t?.status) === normalizedStatus);
  }, [rows, q, normalizedStatus]);

  const goToDetail = (id: string) => router.push(`${paths.dinas.pengajuanDinas}/${encodeId(id)}`);

  const canClear = !!q || (status && status !== 'ALL');
  const metaSafe = resolveMeta(meta as any, page);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-2xl font-semibold tracking-tight text-black">
              List Pengajuan Dinas
            </h2>
          </div>

          <p className="text-sm font-medium text-black/50">
            Ringkasan &amp; daftar pengajuan dinas yang perlu direview Admin / HR.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Desktop toggle ONLY */}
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
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setPage(1);
                }}
                placeholder="Cari nama / NIP / tujuan…"
                className="h-10 w-full rounded-2xl border border-black/10 pr-10 pl-9 text-sm font-medium text-black/80 shadow-sm focus-visible:ring-2 focus-visible:ring-black/20"
              />
              {q ? (
                <button
                  type="button"
                  onClick={() => {
                    setQ('');
                    setPage(1);
                  }}
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded-xl p-2 text-black/50 hover:bg-black/[0.04]"
                  aria-label="Clear search"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : null}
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

            {/* Per page */}
            <div className="space-y-1 lg:w-44">
              <div className="text-sm font-semibold text-black/70">Per halaman</div>
              <Select
                value={String(perPage)}
                onValueChange={(val) => {
                  setPerPage(Number(val) || 10);
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-10 w-full rounded-2xl border border-black/10 bg-white px-3 text-sm font-semibold text-black/70 shadow-sm">
                  <SelectValue placeholder="10 / halaman" />
                </SelectTrigger>
                <SelectContent>
                  {[5, 10, 20, 50].map((n) => (
                    <SelectItem key={n} value={String(n)}>
                      {n} / halaman
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Clear */}
            <Button
              type="button"
              variant="outline-general"
              className="h-10 rounded-2xl lg:mt-[22px]"
              disabled={!canClear}
              onClick={() => {
                setQ('');
                setStatus(undefined);
                setPage(1);
              }}
            >
              <X className="mr-2 h-4 w-4" />
              Clear
            </Button>
          </div>
        </div>
      </Card>

      {/* Error state */}
      {error && !loading && (
        <Card className="rounded-3xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-700">
          Gagal memuat data dinas. Silakan coba lagi.
        </Card>
      )}

      {/* Content */}
      {loading && filtered.length === 0 ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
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
            <TripCard key={safeId((trip as any)?.id) || idx} trip={trip} onDetail={goToDetail} />
          ))}
        </div>
      ) : (
        <DesktopTable rows={filtered} loading={loading} onDetail={goToDetail} />
      )}

      {/* Pagination */}
      {metaSafe.totalPages > 1 && (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-sm font-medium text-black/55">
            Halaman <span className="font-semibold text-black">{metaSafe.page}</span> dari{' '}
            <span className="font-semibold text-black">{metaSafe.totalPages}</span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="small"
              variant="outline-general"
              className="rounded-2xl"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Prev
            </Button>
            <Button
              size="small"
              variant="outline-general"
              className="rounded-2xl"
              disabled={page >= metaSafe.totalPages || loading}
              onClick={() => setPage((p) => Math.min(metaSafe.totalPages, p + 1))}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
