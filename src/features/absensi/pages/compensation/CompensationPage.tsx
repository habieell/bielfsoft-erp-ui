// ui-hris/src/features/absensi/pages/compensation/CompensationPage.tsx
'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Search,
  X,
  LayoutList,
  LayoutGrid,
  ArrowRight,
  CalendarDays,
  Building2,
  Users2,
  Clock4,
  Plus,
  SlidersHorizontal,
} from 'lucide-react';

import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';

import PaginationFooter from '@/components/ui/pagination-footer';

import { paths } from '@/routes/paths';
import { useGetAllOffice } from '@/api/company';
import { useGetAllCompensationEvents } from '@/api/compensation';

import type { CompensationEvent } from '@/types/compensation';

import CompensationSkeleton from './components/CompensationSkeleton';
import CompensationDetailModal from './components/modals/CompensationDetailModal';
import EditCompensationModal from './components/modals/EditCompensationModal';

type ViewMode = 'table' | 'cards';
type Order = 'asc' | 'desc';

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

function safeId(v: any) {
  const id = (v ?? '').toString();
  return id && id !== 'undefined' && id !== 'null' ? id : '';
}

function totalPagesFromMeta(meta: any) {
  const n =
    Number(meta?.total_pages ?? meta?.totalPages ?? meta?.last_page ?? meta?.lastPage ?? 1) || 1;
  return n < 1 ? 1 : n;
}

function totalFromMeta(meta: any) {
  const n = Number(meta?.total ?? meta?.count ?? meta?.records ?? 0) || 0;
  return n < 0 ? 0 : n;
}

function Pill({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-black/10 bg-white px-3 py-2 shadow-[0_10px_30px_rgba(0,0,0,0.04)]">
      <div className="text-[11px] font-semibold text-black/45">{label}</div>
      <div className="mt-0.5 text-[13px] font-semibold text-black">{value}</div>
    </div>
  );
}

function EventCard({
  ev,
  onDetail,
  onEdit,
}: {
  ev: CompensationEvent;
  onDetail: (id: string) => void;
  onEdit: (id: string) => void;
}) {
  const id = safeId(ev?.id);
  const name = (ev?.name || '—').toString();
  const officeName = (ev?.office?.name || ev?.office_id || '—').toString();

  const datesCount = Array.isArray(ev?.dates) ? ev.dates.length : 0;
  const membersCount =
    typeof (ev as any)?.member_count === 'number'
      ? (ev as any).member_count
      : Array.isArray((ev as any)?.members)
        ? (ev as any).members.length
        : 0;

  return (
    <Card className="group overflow-hidden rounded-3xl border border-black/10 bg-white p-0 shadow-[0_14px_40px_rgba(0,0,0,0.06)] transition hover:-translate-y-[1px] hover:shadow-[0_18px_55px_rgba(0,0,0,0.10)]">
      <div className="flex items-start gap-3 border-b border-black/10 bg-black/[0.04] px-4 py-3">
        <div className="min-w-0 flex-1">
          <div className="truncate text-[14px] font-semibold text-black">{name}</div>
          <div className="mt-1 flex items-center gap-2 text-[12px] font-medium text-black/55">
            <Building2 className="h-4 w-4 text-black/45" />
            <span className="truncate">{officeName}</span>
          </div>
          <div className="mt-1 truncate font-mono text-[11px] text-black/40">{id || '—'}</div>
        </div>

        <Badge className="shrink-0 rounded-full border border-black/10 bg-white px-3 py-1 text-[11px] font-semibold text-black/70">
          {membersCount} anggota
        </Badge>
      </div>

      <div className="space-y-3 p-4">
        <div className="grid grid-cols-2 gap-2">
          <Pill
            label="Tanggal Event"
            value={
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="h-4 w-4 text-black/45" />
                {datesCount}
              </span>
            }
          />
          <Pill
            label="Anggota"
            value={
              <span className="inline-flex items-center gap-1.5">
                <Users2 className="h-4 w-4 text-black/45" />
                {membersCount}
              </span>
            }
          />
        </div>

        {(ev as any)?.description ? (
          <div className="rounded-2xl border border-black/10 bg-black/[0.03] p-3 text-[12px] font-medium text-black/75">
            <div className="mb-1 text-[11px] font-semibold text-black/45">Deskripsi</div>
            <div className="line-clamp-3 whitespace-pre-wrap">
              {String((ev as any).description)}
            </div>
          </div>
        ) : null}

        <div className="flex flex-col gap-2 sm:flex-row">
          <Button
            variant="outline-general"
            size="large"
            className="w-full rounded-2xl"
            onClick={() => id && onEdit(id)}
            disabled={!id}
          >
            Edit
          </Button>
          <Button
            variant="black"
            size="large"
            className="w-full rounded-2xl"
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

function DesktopTable({
  rows,
  loading,
  onDetail,
  onEdit,
}: {
  rows: CompensationEvent[];
  loading: boolean;
  onDetail: (id: string) => void;
  onEdit: (id: string) => void;
}) {
  return (
    <Card className="overflow-hidden rounded-3xl border border-black/10 bg-white p-0 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[980px] border-separate border-spacing-0 text-sm">
          <thead>
            <tr className="bg-black text-xs font-semibold tracking-wide text-white uppercase">
              <th className="border-b border-black/10 px-5 py-3 text-left">Event</th>
              <th className="border-b border-black/10 px-5 py-3 text-left">Office</th>
              <th className="border-b border-black/10 px-5 py-3 text-left">Tanggal</th>
              <th className="border-b border-black/10 px-5 py-3 text-left">Anggota</th>
              <th className="border-b border-black/10 px-5 py-3 text-right">Aksi</th>
            </tr>
          </thead>

          <tbody>
            {loading && rows.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-5 py-10 text-center text-sm font-semibold text-black/45"
                >
                  Memuat data compensation…
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-5 py-10 text-center text-sm font-semibold text-black/45"
                >
                  Belum ada compensation event.
                </td>
              </tr>
            ) : (
              rows.map((ev) => {
                const id = safeId(ev?.id);
                const name = (ev?.name || '—').toString();
                const officeName = (ev?.office?.name || ev?.office_id || '—').toString();

                const datesCount = Array.isArray(ev?.dates) ? ev.dates.length : 0;
                const membersCount =
                  typeof (ev as any)?.member_count === 'number'
                    ? (ev as any).member_count
                    : Array.isArray((ev as any)?.members)
                      ? (ev as any).members.length
                      : 0;

                return (
                  <tr
                    key={id || name}
                    className="cursor-pointer border-b border-black/5 last:border-0 hover:bg-black/[0.02]"
                    onClick={() => id && onDetail(id)}
                  >
                    <td className="px-5 py-3">
                      <div className="min-w-0">
                        <div className="max-w-[420px] truncate text-sm font-semibold text-black">
                          {name}
                        </div>
                        <div className="mt-1 truncate font-mono text-xs text-black/45">{id}</div>
                      </div>
                    </td>

                    <td className="px-5 py-3 text-sm font-medium text-black/70">{officeName}</td>

                    <td className="px-5 py-3">
                      <Badge className="rounded-full border border-black/10 bg-black/[0.03] px-3 py-1 text-black/70">
                        {datesCount} tanggal
                      </Badge>
                    </td>

                    <td className="px-5 py-3">
                      <Badge className="rounded-full border border-black/10 bg-black/[0.03] px-3 py-1 text-black/70">
                        {membersCount} anggota
                      </Badge>
                    </td>

                    <td className="px-5 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-2">
                        <Button
                          size="small"
                          variant="outline-general"
                          className="rounded-2xl px-4 text-xs"
                          onClick={() => id && onEdit(id)}
                          disabled={!id}
                        >
                          Edit
                        </Button>
                        <Button
                          size="small"
                          variant="outline-general"
                          className="rounded-2xl px-4 text-xs"
                          onClick={() => id && onDetail(id)}
                          disabled={!id}
                        >
                          Detail
                        </Button>
                      </div>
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

export default function CompensationPage() {
  const router = useRouter();
  const isMobile = useIsMobile(1024);

  // view: desktop can toggle, mobile forced cards
  const [view, setView] = useState<ViewMode>('table');
  const effectiveView: ViewMode = isMobile ? 'cards' : view;

  // filters
  const [q, setQ] = useState('');
  const [officeId, setOfficeId] = useState<string>('ALL');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const [sort, setSort] = useState<string>('created_at');
  const [order, setOrder] = useState<Order>('desc');

  const [page, setPage] = useState<number>(1);
  const [perPage, setPerPage] = useState<number>(10);

  // mobile filter collapse
  const [filtersOpen, setFiltersOpen] = useState(false);
  useEffect(() => {
    // desktop: always show. mobile: collapsed by default.
    setFiltersOpen(!isMobile);
  }, [isMobile]);

  // modals
  const [detailId, setDetailId] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);

  // office options
  const { office: offices, officeLoading: officesLoading } = useGetAllOffice(
    undefined as any,
    undefined as any,
    undefined as any
  );

  const officeOptions = useMemo(() => {
    const rows = Array.isArray(offices) ? offices : [];
    return rows.map((o: any) => ({
      id: String(o.id),
      name: String(o.name ?? '—'),
      type: o.office_type ? String(o.office_type) : '',
    }));
  }, [offices]);

  // data
  const {
    compensationEvents,
    meta,
    compensationEventsLoading,
    compensationEventsError,
    refreshCompensationEvents,
  } = useGetAllCompensationEvents({
    page,
    perPage,
    search: q.trim(),
    office_id: officeId !== 'ALL' ? officeId : undefined,
    from: from || undefined,
    to: to || undefined,
    sort,
    order,
  });

  const rows: CompensationEvent[] = useMemo(
    () => (Array.isArray(compensationEvents) ? compensationEvents : []),
    [compensationEvents]
  );

  const totalPages = useMemo(() => totalPagesFromMeta(meta), [meta]);
  const total = useMemo(() => totalFromMeta(meta), [meta]);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [totalPages]);

  const canClear = !!q || officeId !== 'ALL' || !!from || !!to;

  const goAdd = () => router.push(paths.absensi.compensation.add);

  const clearAll = () => {
    setQ('');
    setOfficeId('ALL');
    setFrom('');
    setTo('');
    setSort('created_at');
    setOrder('desc');
    setPage(1);
    refreshCompensationEvents();
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <h2 className="text-xl font-semibold tracking-tight text-black sm:text-2xl">
            Compensation Events
          </h2>
          <p className="text-sm font-medium text-black/50">
            Buat, lihat detail, dan edit event kompensasi.
          </p>
        </div>

        <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center sm:justify-end lg:w-auto">
          <Button
            variant="black"
            size="large"
            className="w-full rounded-2xl sm:w-auto"
            onClick={goAdd}
          >
            <Plus className="mr-2 h-4 w-4" />
            Tambah Event
          </Button>

          {!isMobile && (
            <div className="inline-flex h-10 w-full overflow-hidden rounded-2xl border border-black/10 bg-white shadow-sm sm:w-auto">
              <button
                type="button"
                onClick={() => setView('table')}
                aria-pressed={view === 'table'}
                className={[
                  'inline-flex flex-1 items-center justify-center gap-1.5 px-3 text-sm font-semibold transition sm:flex-none',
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
                  'inline-flex flex-1 items-center justify-center gap-1.5 border-l border-black/10 px-3 text-sm font-semibold transition sm:flex-none',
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

      {/* Filter bar (responsive) */}
      <Card className="rounded-3xl border border-black/10 bg-white p-3 shadow-[0_14px_40px_rgba(0,0,0,0.06)] sm:p-4">
        {/* Top row: search + actions (mobile-friendly) */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex-1 space-y-1">
            <div className="text-sm font-semibold text-black/70">Search</div>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-black/35" />
              <Input
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setPage(1);
                }}
                placeholder="Cari nama event…"
                className="h-10 w-full rounded-2xl border border-black/10 pl-9 text-sm font-medium text-black/80 shadow-sm focus-visible:ring-2 focus-visible:ring-black/20"
              />
            </div>
          </div>

          <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center sm:justify-end lg:w-auto">
            {isMobile && (
              <Button
                type="button"
                variant="outline-general"
                className="h-10 w-full rounded-2xl sm:w-auto"
                onClick={() => setFiltersOpen((v) => !v)}
              >
                <SlidersHorizontal className="mr-2 h-4 w-4" />
                {filtersOpen ? 'Tutup Filter' : 'Filter'}
              </Button>
            )}

            <Button
              type="button"
              variant="outline-general"
              className="h-10 w-full rounded-2xl sm:w-auto"
              disabled={!canClear}
              onClick={clearAll}
            >
              <X className="mr-2 h-4 w-4" />
              Clear
            </Button>
          </div>
        </div>

        {/* Advanced filters */}
        {filtersOpen && (
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-12 lg:items-end">
            {/* Office */}
            <div className="space-y-1 lg:col-span-4">
              <div className="text-sm font-semibold text-black/70">Office</div>
              <Select
                value={officeId}
                onValueChange={(v) => {
                  setOfficeId(v);
                  setPage(1);
                }}
                disabled={officesLoading}
              >
                <SelectTrigger className="h-10 w-full rounded-2xl border border-black/10 bg-white px-3 text-sm font-semibold text-black/70 shadow-sm">
                  <SelectValue placeholder={officesLoading ? 'Memuat…' : 'Semua office'} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Semua office</SelectItem>
                  {officeOptions.map((o) => (
                    <SelectItem key={o.id} value={o.id}>
                      <span className="font-medium">{o.name}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* From */}
            <div className="space-y-1 lg:col-span-3">
              <div className="text-sm font-semibold text-black/70">From</div>
              <Input
                type="date"
                value={from}
                onChange={(e) => {
                  setFrom(e.target.value);
                  setPage(1);
                }}
                className="h-10 w-full rounded-2xl border border-black/10 text-sm font-semibold text-black/70 shadow-sm"
              />
            </div>

            {/* To */}
            <div className="space-y-1 lg:col-span-3">
              <div className="text-sm font-semibold text-black/70">To</div>
              <Input
                type="date"
                value={to}
                onChange={(e) => {
                  setTo(e.target.value);
                  setPage(1);
                }}
                className="h-10 w-full rounded-2xl border border-black/10 text-sm font-semibold text-black/70 shadow-sm"
              />
            </div>

            {/* Sort toggle */}
            <div className="lg:col-span-2">
              <Button
                type="button"
                variant="outline-general"
                className="h-10 w-full rounded-2xl"
                onClick={() => {
                  setOrder((o) => (o === 'asc' ? 'desc' : 'asc'));
                  setSort('created_at');
                  setPage(1);
                }}
                title="Ubah urutan"
              >
                <Clock4 className="mr-2 h-4 w-4" />
                Urut: {order === 'asc' ? 'Asc' : 'Desc'}
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Error */}
      {compensationEventsError && !compensationEventsLoading ? (
        <Card className="rounded-3xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-700">
          Gagal memuat data compensation. Silakan coba lagi.
        </Card>
      ) : null}

      {/* Content */}
      {compensationEventsLoading ? (
        <CompensationSkeleton />
      ) : rows.length === 0 ? (
        <Card className="rounded-3xl border border-black/10 bg-white p-6 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
          <div className="text-base font-semibold text-black">Belum ada data</div>
          <div className="mt-1 text-sm font-medium text-black/50">
            Coba ubah filter atau buat event baru.
          </div>
          <div className="mt-4">
            <Button
              variant="black"
              size="large"
              className="w-full rounded-2xl sm:w-auto"
              onClick={goAdd}
            >
              <Plus className="mr-2 h-4 w-4" />
              Tambah Event
            </Button>
          </div>
        </Card>
      ) : effectiveView === 'cards' ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((ev) => (
            <EventCard
              key={safeId(ev?.id) || (ev as any)?.name}
              ev={ev}
              onDetail={(id) => setDetailId(id)}
              onEdit={(id) => setEditId(id)}
            />
          ))}
        </div>
      ) : (
        <DesktopTable
          rows={rows}
          loading={compensationEventsLoading}
          onDetail={(id) => setDetailId(id)}
          onEdit={(id) => setEditId(id)}
        />
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <PaginationFooter
          page={page}
          perPage={perPage}
          total={total}
          totalPages={totalPages}
          disabled={compensationEventsLoading}
          onPageChange={(p) => setPage(p)}
          onPerPageChange={(pp) => {
            setPerPage(pp);
            setPage(1);
          }}
        />
      )}

      {/* Modals */}
      <CompensationDetailModal
        open={!!detailId}
        id={detailId}
        onOpenChange={(v) => {
          if (!v) setDetailId(null);
        }}
        onEdit={(id) => {
          setDetailId(null);
          setEditId(id);
        }}
        onDeleted={async () => {
          await refreshCompensationEvents();
        }}
      />

      <EditCompensationModal
        open={!!editId}
        id={editId}
        onOpenChange={(v) => {
          if (!v) setEditId(null);
        }}
        onSaved={async () => {
          await refreshCompensationEvents();
        }}
      />
    </div>
  );
}
