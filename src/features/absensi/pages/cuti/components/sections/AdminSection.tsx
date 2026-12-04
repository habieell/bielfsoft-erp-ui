'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { format } from 'date-fns';
import { id as localeID } from 'date-fns/locale';
import {
  Search,
  X,
  View,
  LayoutList,
  LayoutGrid,
  ArrowRight,
  CalendarDays,
  User2,
  BadgeCheck,
  Ban,
  Clock4,
  ChevronDown,
} from 'lucide-react';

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

import type { Leave } from '@/types/leave';
import type { LeaveListResponse } from '@/api/leave';
import { resolveLeaveTypeGeneric } from '@/types/leave';
import { paths } from '@/routes/paths';
import { encodeId } from '@/utils/encode';

/* ───────────────── types props ───────────────── */

type AdminSectionProps = {
  rows: Leave[];
  meta?: LeaveListResponse['meta'];
  loading: boolean;
  error: any;
  page: number;
  perPage: number;
  status?: string;
  sort: string;
  order: 'asc' | 'desc';
  onChangePage: (p: number) => void;
  onChangePerPage: (n: number) => void;
  onChangeStatus: (s?: string) => void;
  onChangeSort: (s: string, o: 'asc' | 'desc') => void;
  onRefresh: () => void;
};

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

function safeId(v: any) {
  const id = (v ?? '').toString();
  return id && id !== 'undefined' && id !== 'null' ? id : '';
}

function fmtDDMMYYYY(dateStr?: string | null) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  return format(d, 'dd/MM/yyyy', { locale: localeID });
}

function getRequester(info: any) {
  return info?.requester || info?.user || info?.employee || info;
}

function getNama(info: any): string {
  const u = getRequester(info) ?? {};
  const name =
    [u.first_name, u.last_name].filter(Boolean).join(' ').trim() ||
    u.full_name ||
    u.name ||
    u.email ||
    '';
  return name || '—';
}

function getNip(info: any): string {
  const u = getRequester(info) ?? {};
  return u.nip || '—';
}

function getAvatar(info: any): string | undefined {
  const u = getRequester(info) ?? {};
  return u.photo_url || u.avatar_url || u.avatar || u.profile_photo || undefined;
}

function getStatusBadge(status?: string | null) {
  const v = upper(status || 'SUBMITTED');

  if (v === 'APPROVED') return { variant: 'success' as const, label: 'APPROVED', icon: BadgeCheck };
  if (v === 'REJECTED') return { variant: 'danger' as const, label: 'REJECTED', icon: Ban };
  if (v === 'PENDING') return { variant: 'pending' as const, label: 'PENDING', icon: Clock4 };
  if (v === 'SUBMITTED') return { variant: 'blue' as const, label: 'SUBMITTED', icon: Clock4 };

  return { variant: 'outline' as const, label: v || 'UNKNOWN', icon: Clock4 };
}

/**
 * ✅ Resolver tanggal cuti selang-seling (multi-date).
 */
function resolveLeaveDates(raw: any): string[] {
  const pick =
    raw?.dates ??
    raw?.date_list ??
    raw?.dateList ??
    raw?.selected_dates ??
    raw?.selectedDates ??
    raw?.leave_dates ??
    raw?.leaveDates ??
    raw?.period_dates ??
    raw?.periodDates ??
    raw?.detail_dates ??
    raw?.detailDates ??
    null;

  let arr: any[] = [];
  if (Array.isArray(pick)) arr = pick;
  else if (typeof pick === 'string') {
    const s = pick.trim();
    if (s.startsWith('[') && s.endsWith(']')) {
      try {
        const parsed = JSON.parse(s);
        if (Array.isArray(parsed)) arr = parsed;
      } catch {
        // ignore
      }
    }
  }

  const extracted = arr
    .map((x) => {
      if (!x) return null;
      if (typeof x === 'string') return x;
      if (typeof x === 'object') {
        return (
          x.date ||
          x.leave_date ||
          x.leaveDate ||
          x.start_date ||
          x.startDate ||
          x.value ||
          x.day ||
          null
        );
      }
      return null;
    })
    .filter(Boolean) as string[];

  const normKey = (s: string) => {
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) return s.trim();
    const yy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yy}-${mm}-${dd}`;
  };

  const map = new Map<string, string>();
  for (const s of extracted) map.set(normKey(s), s);

  return Array.from(map.values()).sort((a, b) => {
    const da = new Date(a).getTime();
    const db = new Date(b).getTime();
    if (!Number.isFinite(da) || !Number.isFinite(db)) return String(a).localeCompare(String(b));
    return da - db;
  });
}

function buildPeriodeLabel(leave: any): string {
  const dates = resolveLeaveDates(leave);
  if (dates.length > 0) return dates.map((d) => fmtDDMMYYYY(d)).join(', ') || '—';

  const start = leave?.start_date ?? null;
  const end = leave?.end_date ?? null;
  if (start && end) {
    const a = fmtDDMMYYYY(start);
    const b = fmtDDMMYYYY(end);
    return a === b ? a : `${a} – ${b}`;
  }
  if (start) return fmtDDMMYYYY(start);
  if (end) return fmtDDMMYYYY(end);
  return '—';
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

function LeaveCard({ leave, onDetail }: { leave: any; onDetail: (id: string) => void }) {
  const id = safeId(leave?.id);
  const nama = getNama(leave);
  const nip = getNip(leave);
  const avatar = getAvatar(leave);

  const periode = buildPeriodeLabel(leave);
  const jenis = resolveLeaveTypeGeneric(leave);

  const { variant, label, icon: Icon } = getStatusBadge(leave?.status);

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
          <StatPill label="Jenis Cuti" value={jenis} />
          <StatPill label="Status" value={<span className="truncate">{label}</span>} />

          {/* ✅ FIX: Periode list tanggal (bukan range) */}
          <div className="col-span-2">
            <StatPill
              label="Periode"
              value={
                <span className="inline-flex items-start gap-1.5">
                  <CalendarDays className="mt-[2px] h-4 w-4 shrink-0 text-black/50" />
                  <span className="leading-5 [overflow-wrap:anywhere]">{periode}</span>
                </span>
              }
            />
          </div>
        </div>

        {leave?.note ? (
          <div className="rounded-2xl border border-black/10 bg-black/[0.03] p-3 text-[12px] font-medium text-black/75">
            <div className="mb-1 text-[11px] font-semibold text-black/45">Catatan</div>
            <div className="line-clamp-3 whitespace-pre-wrap">{leave.note}</div>
          </div>
        ) : null}

        <div className="flex justify-end">
          <Button
            variant="black"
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
  rows: any[];
  loading: boolean;
  onDetail: (id: string) => void;
}) {
  return (
    <Card className="overflow-hidden rounded-3xl border border-black/10 bg-white p-0 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[980px] border-separate border-spacing-0 text-sm">
          <thead>
            <tr className="bg-black text-xs font-semibold tracking-wide text-white uppercase">
              <th className="border-b border-black/10 px-5 py-3 text-left">Karyawan</th>
              <th className="border-b border-black/10 px-5 py-3 text-left">NIP</th>
              <th className="border-b border-black/10 px-5 py-3 text-left">Jenis Cuti</th>
              <th className="border-b border-black/10 px-5 py-3 text-left">Periode</th>
              <th className="border-b border-black/10 px-5 py-3 text-left">Status</th>
              <th className="border-b border-black/10 px-5 py-3 text-right">Aksi</th>
            </tr>
          </thead>

          <tbody>
            {loading && rows.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-5 py-10 text-center text-sm font-semibold text-black/45"
                >
                  Memuat data cuti…
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-5 py-10 text-center text-sm font-semibold text-black/45"
                >
                  Belum ada pengajuan cuti.
                </td>
              </tr>
            ) : (
              rows.map((leave: any, idx: number) => {
                const id = safeId(leave?.id) || String(idx);
                const nama = getNama(leave);
                const nip = getNip(leave);
                const avatar = getAvatar(leave);

                const periode = buildPeriodeLabel(leave);
                const jenis = resolveLeaveTypeGeneric(leave);
                const { variant, label, icon: Icon } = getStatusBadge(leave?.status);

                return (
                  <tr
                    key={id}
                    className="border-b border-black/5 last:border-0 hover:bg-black/[0.02]"
                    onClick={() => safeId(leave?.id) && onDetail(safeId(leave?.id))}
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
                          <div className="max-w-[240px] truncate text-sm font-semibold text-black">
                            {nama}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-3 text-sm font-medium text-black/70">{nip}</td>
                    <td className="px-5 py-3 text-sm font-medium text-black/70">{jenis}</td>
                    <td className="px-5 py-3 text-sm font-medium text-black/70">
                      <span className="[overflow-wrap:anywhere]">{periode}</span>
                    </td>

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
                        onClick={() => safeId(leave?.id) && onDetail(safeId(leave?.id))}
                        disabled={!safeId(leave?.id)}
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

export default function AdminSection({
  rows,
  meta,
  loading,
  error,
  page,
  perPage,
  status,
  sort,
  order,
  onChangePage,
  onChangePerPage,
  onChangeStatus,
  onChangeSort,
  onRefresh,
}: AdminSectionProps) {
  const router = useRouter();
  const isMobile = useIsMobile(1024);

  const [view, setView] = useState<ViewMode>('table');
  const effectiveView: ViewMode = isMobile ? 'cards' : view;

  const [q, setQ] = useState('');
  const normalizedStatus = useMemo(() => upper(status ?? 'ALL') || 'ALL', [status]);

  const filtered = useMemo(() => {
    const list = Array.isArray(rows) ? rows : [];
    const s = q.trim().toLowerCase();

    const bySearch = !s
      ? list
      : list.filter((item: any) => {
          const nama = getNama(item).toLowerCase();
          const nip = getNip(item).toLowerCase();
          return nama.includes(s) || nip.includes(s);
        });

    if (normalizedStatus === 'ALL') return bySearch;
    return bySearch.filter((item: any) => upper(item?.status) === normalizedStatus);
  }, [rows, q, normalizedStatus]);

  const goToDetail = (id: string) => {
    if (!id) return;
    const encoded = encodeId(id);
    router.push(`${paths.absensi.cuti.root}/${encoded}`);
  };

  const canClear = !!q || (status && status !== 'ALL');
  const totalPages = meta?.total_pages ?? 1;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold tracking-tight text-black">List Cuti Karyawan</h2>
          <p className="text-sm font-medium text-black/50">
            Ringkasan &amp; daftar pengajuan cuti yang perlu direview Admin / HR.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="black" className="h-10 rounded-2xl px-3">
            <Link href={paths.absensi.requestType} className="inline-flex items-center gap-2">
              <View className="h-4 w-4" />
              Jenis Cuti
            </Link>
          </Button>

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
            <div className="text-sm font-semibold text-black/70">Cari karyawan</div>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-black/35" />
              <Input
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  onChangePage(1);
                }}
                placeholder="Cari nama / NIP…"
                className="h-10 w-full rounded-2xl border border-black/10 pl-9 text-sm font-medium text-black/80 shadow-sm focus-visible:ring-2 focus-visible:ring-black/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 lg:flex lg:items-end lg:justify-end">
            <div className="space-y-1 lg:w-56">
              <div className="text-sm font-semibold text-black/70">Status</div>
              <Select
                value={status ?? 'ALL'}
                onValueChange={(val) => {
                  const v = val === 'ALL' ? undefined : val;
                  onChangeStatus(v);
                  onChangePage(1);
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

            <div className="space-y-1 lg:w-44">
              <div className="text-sm font-semibold text-black/70">Per halaman</div>
              <Select
                value={String(perPage)}
                onValueChange={(val) => {
                  onChangePerPage(Number(val) || 10);
                  onChangePage(1);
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

            <Button
              type="button"
              variant="outline-general"
              className="h-10 rounded-2xl lg:mt-[22px]"
              onClick={() => {
                onChangePage(1);
                onChangeSort(sort, order === 'asc' ? 'desc' : 'asc');
                onRefresh?.();
              }}
              title="Ubah urutan"
            >
              <Clock4 className="mr-2 h-4 w-4" />
              Urut: {order === 'asc' ? 'Asc' : 'Desc'}
            </Button>

            <Button
              type="button"
              variant="outline-general"
              className="h-10 rounded-2xl lg:mt-[22px]"
              disabled={!canClear}
              onClick={() => {
                setQ('');
                onChangeStatus(undefined);
                onChangePage(1);
                onRefresh?.();
              }}
            >
              <X className="mr-2 h-4 w-4" />
              Clear
            </Button>
          </div>
        </div>
      </Card>

      {error && !loading && (
        <Card className="rounded-3xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-700">
          Gagal memuat data cuti. Silakan coba lagi.
        </Card>
      )}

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
          Belum ada pengajuan cuti.
        </Card>
      ) : effectiveView === 'cards' ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((leave: any, idx: number) => (
            <LeaveCard key={safeId(leave?.id) || idx} leave={leave} onDetail={goToDetail} />
          ))}
        </div>
      ) : (
        <DesktopTable rows={filtered} loading={loading} onDetail={goToDetail} />
      )}

      {meta && totalPages > 1 && (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-sm font-medium text-black/55">
            Halaman <span className="font-semibold text-black">{meta.page}</span> dari{' '}
            <span className="font-semibold text-black">{meta.total_pages}</span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="small"
              variant="outline-general"
              className="rounded-2xl"
              disabled={page <= 1 || loading}
              onClick={() => onChangePage(page - 1)}
            >
              Prev
            </Button>
            <Button
              size="small"
              variant="outline-general"
              className="rounded-2xl"
              disabled={page >= meta.total_pages || loading}
              onClick={() => onChangePage(page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
