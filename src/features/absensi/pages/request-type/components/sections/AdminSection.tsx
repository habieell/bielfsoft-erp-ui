// ui-hris/src/features/absensi/pages/request-type/components/sections/AdminSectionRequestType.tsx
'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useReducedMotion, motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  CalendarDays,
  ChevronDown,
  Clock4,
  LayoutGrid,
  LayoutList,
  Pencil,
  Plus,
  Search,
  Tag,
  Trash,
  X,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';

import {
  useGetAllRequestType,
  createRequestType,
  EditRequestType,
  deleteRequestType,
} from '@/api/attendance';

import RequestTypeSkeleton from '../RequestTypeSkeleton';
import ModalForm from '@/components/ui/modal-form';

import AddRequestTypeForm from './form/AddRequestType';
import EditRequestTypeForm from './form/EditRequestType';

import { CreateRequestType, UpdateRequestType } from '@/types/attendance';
import { useAlert } from '@/components/providers/alert-dialog-global';
import { usePermission } from '@/auth/permission/use-permission';
import { paths } from '@/routes/paths';
import { useDebounce } from '@/hooks/useDebounce';

/* ───────────────── types ───────────────── */

type ViewMode = 'table' | 'cards';
type KindFilter = 'ALL' | 'LEAVE' | 'PERMIT' | 'BUSINESS_TRIP';
type SortKey = 'name' | 'kind' | 'code';
type SortOrder = 'asc' | 'desc';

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

function safeText(v: any) {
  const s = (v ?? '').toString().trim();
  return s ? s : '—';
}

function kindLabel(kind?: string | null) {
  const k = upper(kind);
  if (k === 'LEAVE') return 'Cuti';
  if (k === 'PERMIT') return 'Izin';
  if (k === 'BUSINESS_TRIP') return 'Dinas';
  return safeText(kind);
}

function kindBadge(kind?: string | null) {
  const k = upper(kind);
  if (k === 'LEAVE') return { label: 'CUTI', variant: 'success' as const };
  if (k === 'PERMIT') return { label: 'IZIN', variant: 'pending' as const };
  if (k === 'BUSINESS_TRIP') return { label: 'DINAS', variant: 'outline' as const };
  return { label: k || 'UNKNOWN', variant: 'outline' as const };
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
        <div className="h-11 w-11 animate-pulse rounded-2xl bg-black/10" />
        <div className="min-w-0 flex-1">
          <div className="h-4 w-44 animate-pulse rounded bg-black/10" />
          <div className="mt-2 h-3 w-32 animate-pulse rounded bg-black/10" />
        </div>
        <div className="h-6 w-20 animate-pulse rounded-full bg-black/10" />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <div className="h-14 animate-pulse rounded-2xl bg-black/10" />
        <div className="h-14 animate-pulse rounded-2xl bg-black/10" />
        <div className="col-span-2 h-14 animate-pulse rounded-2xl bg-black/10" />
      </div>

      <div className="mt-4 flex justify-end gap-2">
        <div className="h-10 w-24 animate-pulse rounded-2xl bg-black/10" />
        <div className="h-10 w-24 animate-pulse rounded-2xl bg-black/10" />
      </div>
    </Card>
  );
}

/* ───────────────── cards ───────────────── */

function RequestTypeCard({
  item,
  onEdit,
  onDelete,
}: {
  item: any;
  onEdit: (item: any) => void;
  onDelete: (item: any) => void;
}) {
  const { label, variant } = kindBadge(item?.kind);

  const codeText = safeText(item?.code);
  const kindText = kindLabel(item?.kind);

  return (
    <Card className="group overflow-hidden rounded-3xl border border-black/10 bg-white p-0 shadow-[0_14px_40px_rgba(0,0,0,0.06)] transition hover:-translate-y-[1px] hover:shadow-[0_18px_55px_rgba(0,0,0,0.10)]">
      {/* Header */}
      <div className="border-b border-black/10 bg-black/[0.04] px-4 py-3">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-black text-white shadow-sm">
            <Tag className="h-5 w-5" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="truncate text-[14px] font-semibold text-black">
              {safeText(item?.name)}
            </div>

            {/* chips: wrap + truncate */}
            <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] font-medium text-black/45">
              <span className="inline-flex max-w-full items-center gap-1 rounded-full border border-black/10 bg-white px-2 py-0.5">
                <span className="font-semibold text-black/70">Kode:</span>
                <span className="max-w-[220px] truncate" title={codeText}>
                  {codeText}
                </span>
              </span>

              <span className="inline-flex max-w-full items-center gap-1 rounded-full border border-black/10 bg-white px-2 py-0.5">
                <span className="font-semibold text-black/70">Jenis:</span>
                <span className="max-w-[160px] truncate" title={kindText}>
                  {kindText}
                </span>
              </span>
            </div>
          </div>

          <div className="shrink-0">
            <Badge variant={variant as any} size="small">
              {label}
            </Badge>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="space-y-3 p-4">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <StatPill label="Max Days" value={safeText(item?.max_days)} />
          <StatPill label="Max Minutes" value={safeText(item?.max_minutes)} />
          <div className="sm:col-span-2">
            <StatPill
              label="Info"
              value={
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="h-4 w-4 text-black/50" />
                  <span className="leading-5">Konfigurasi tipe request</span>
                </span>
              }
            />
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
          <Button
            variant="outline-general"
            size="large"
            className="h-10 w-full rounded-2xl sm:w-auto"
            onClick={() => onEdit(item)}
          >
            <Pencil className="mr-2 h-4 w-4" />
            Edit
          </Button>

          <Button
            variant="outline-general"
            size="large"
            className="h-10 w-full rounded-2xl border-rose-200 text-rose-700 hover:bg-rose-50 sm:w-auto"
            onClick={() => onDelete(item)}
          >
            <Trash className="mr-2 h-4 w-4" />
            Delete
          </Button>
        </div>
      </div>
    </Card>
  );
}

/* ───────────────── component ───────────────── */

export default function AdminSectionRequestType() {
  const alert = useAlert();
  const { canCreate } = usePermission();

  const isMobile = useIsMobile(1024);
  const [view, setView] = useState<ViewMode>('table');
  const effectiveView: ViewMode = isMobile ? 'cards' : view;

  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 500);

  const [kind, setKind] = useState<KindFilter>('ALL');

  // ga perlu state kalau ga pernah diubah
  const sortKey: SortKey = 'name';
  const [order, setOrder] = useState<SortOrder>('desc');

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const [addFormData, setAddFormData] = useState<CreateRequestType | null>(null);
  const [editFormData, setEditFormData] = useState<UpdateRequestType | null>(null);

  const hook: any = useGetAllRequestType({
    page,
    perPage,
    search: debouncedSearch,
  });

  // ✅ FIX ESLINT: bikin requestType stabil (ga bikin [] baru tiap render)
  const rawRequestType = hook?.requestType;
  const requestType = useMemo<any[]>(() => {
    return Array.isArray(rawRequestType) ? rawRequestType : [];
  }, [rawRequestType]);

  const meta = hook?.meta;
  const requestTypeLoading = !!hook?.requestTypeLoading;
  const requestTypeError = hook?.requestTypeError;

  const refresh =
    hook?.refresh ||
    hook?.mutate ||
    hook?.requestTypeMutate ||
    hook?.requestTypeRefresh ||
    undefined;

  const prefersReduced = useReducedMotion();

  const stats = useMemo(() => {
    const total = requestType.length;
    const leave = requestType.filter((x) => upper(x?.kind) === 'LEAVE').length;
    const permit = requestType.filter((x) => upper(x?.kind) === 'PERMIT').length;
    const bt = requestType.filter((x) => upper(x?.kind) === 'BUSINESS_TRIP').length;
    return { total, leave, permit, bt };
  }, [requestType]);

  const filtered = useMemo(() => {
    let list = requestType;

    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter((it) => (it?.name ?? '').toString().toLowerCase().includes(q));
    }

    if (kind !== 'ALL') {
      list = list.filter((it) => upper(it?.kind) === kind);
    }

    list = [...list].sort((a, b) => {
      const av =
        sortKey === 'name'
          ? (a?.name ?? '').toString()
          : sortKey === 'kind'
            ? (a?.kind ?? '').toString()
            : (a?.code ?? '').toString();

      const bv =
        sortKey === 'name'
          ? (b?.name ?? '').toString()
          : sortKey === 'kind'
            ? (b?.kind ?? '').toString()
            : (b?.code ?? '').toString();

      const cmp = av.localeCompare(bv, 'id');
      return order === 'asc' ? cmp : -cmp;
    });

    return list;
  }, [requestType, search, kind, sortKey, order]);

  const canClear = !!search || kind !== 'ALL';

  const container = {
    hidden: { opacity: 0, y: prefersReduced ? 0 : 8 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: prefersReduced ? 0 : 0.25,
        when: 'beforeChildren',
        staggerChildren: prefersReduced ? 0 : 0.06,
      },
    },
  };

  const row = {
    hidden: { opacity: 0, y: prefersReduced ? 0 : 6 },
    visible: { opacity: 1, y: 0, transition: { duration: prefersReduced ? 0 : 0.2 } },
  };

  const handleAddSubmit = async () => {
    if (!addFormData?.name) {
      alert.error('Nama Tipe Request wajib diisi!');
      return;
    }

    alert.confirm('Yakin ingin menambahkan tipe request ini?', async () => {
      const res = await createRequestType({ ...addFormData });

      if (!res) return alert.error('Tidak ada response dari server.');
      if (res.success === false)
        return alert.error(res.message || 'Gagal menambahkan tipe request.');

      alert.success('Tipe request berhasil ditambahkan!');
      setAddFormData(null);
      setIsAddModalOpen(false);

      setPage(1);
      await refresh?.();
    });
  };

  const handleEditSubmit = async () => {
    if (!editFormData?.name) {
      alert.error('Nama tipe request jangan kosong!');
      return;
    }

    alert.confirm('Yakin ingin menyimpan perubahan tipe request ini?', async () => {
      const payload: Partial<UpdateRequestType> = {
        name: editFormData.name,
        kind: editFormData.kind,
        code: editFormData.code,
        max_days: editFormData.max_days,
        max_minutes: editFormData.max_minutes,
      };

      const res = await EditRequestType(editFormData.id!, payload);

      if (!res) return alert.error('Tidak ada response dari server.');
      if (res.success === false) return alert.error(res.message || 'Gagal mengedit tipe request.');

      alert.success('Tipe request berhasil diperbarui!');
      setEditFormData(null);
      setIsEditModalOpen(false);

      await refresh?.();
    });
  };

  const handleDelete = async (id: string, name: string) => {
    alert.confirm(`Yakin ingin menghapus "${name}"?`, async () => {
      const res = await deleteRequestType(id);

      if (!res) return alert.error('Tidak ada response dari server.');
      if (res.success === false)
        return alert.error(res.message || 'Terjadi kesalahan saat menghapus.');

      alert.success('Tipe request berhasil dihapus!');
      await refresh?.();
    });
  };

  if (requestTypeLoading && requestType.length === 0) {
    return <RequestTypeSkeleton />;
  }

  if (requestTypeError) {
    return (
      <Card className="rounded-3xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-700">
        Gagal memuat data request type.
      </Card>
    );
  }

  const backHref = (paths as any)?.absensi?.cuti?.root ?? '/absensi/cuti';

  return (
    <div className="space-y-5 pb-[calc(96px+env(safe-area-inset-bottom))]">
      {/* Header */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold tracking-tight text-black">Request Type</h2>
          <p className="text-sm font-medium text-black/50">
            Kelola jenis cuti (request type) — aturan, kode, dan batas maksimal.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline-general" className="h-10 rounded-2xl px-3">
            <Link href={backHref} className="inline-flex items-center gap-2">
              <ArrowLeft className="h-4 w-4" />
              Kembali ke Cuti
            </Link>
          </Button>

          {canCreate('REQUEST_TYPE') && (
            <Button
              variant="black"
              className="h-10 rounded-2xl px-3"
              onClick={() => setIsAddModalOpen(true)}
            >
              <Plus className="mr-2 h-4 w-4" />
              Tambah Type
            </Button>
          )}

          {/* Desktop toggle only */}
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

      {/* Mini stats */}
      <div className="grid gap-2 sm:grid-cols-4">
        <StatPill label="Total Type" value={stats.total} />
        <StatPill label="Cuti (LEAVE)" value={stats.leave} />
        <StatPill label="Izin (PERMIT)" value={stats.permit} />
        <StatPill label="Dinas (BUSINESS_TRIP)" value={stats.bt} />
      </div>

      {/* Filter bar */}
      <Card className="rounded-3xl border border-black/10 bg-white p-3 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex-1 space-y-1">
            <div className="text-sm font-semibold text-black/70">Cari</div>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-black/35" />
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Cari nama…"
                className="h-10 w-full rounded-2xl border border-black/10 pl-9 text-sm font-medium text-black/80 shadow-sm focus-visible:ring-2 focus-visible:ring-black/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 lg:flex lg:items-end lg:justify-end">
            <div className="space-y-1 lg:w-56">
              <div className="text-sm font-semibold text-black/70">Jenis</div>
              <Select
                value={kind}
                onValueChange={(v) => {
                  setKind(v as KindFilter);
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-10 w-full rounded-2xl border border-black/10 bg-white px-3 text-sm font-semibold text-black/70 shadow-sm">
                  <SelectValue placeholder="Semua jenis" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Semua jenis</SelectItem>
                  <SelectItem value="LEAVE">LEAVE (Cuti)</SelectItem>
                  <SelectItem value="PERMIT">PERMIT (Izin)</SelectItem>
                  <SelectItem value="BUSINESS_TRIP">BUSINESS_TRIP (Dinas)</SelectItem>
                </SelectContent>
              </Select>
            </div>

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

            <Button
              type="button"
              variant="outline-general"
              className="h-10 rounded-2xl lg:mt-[22px]"
              onClick={() => setOrder((o) => (o === 'asc' ? 'desc' : 'asc'))}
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
                setSearch('');
                setKind('ALL');
                setPage(1);
                refresh?.();
              }}
            >
              <X className="mr-2 h-4 w-4" />
              Clear
            </Button>
          </div>
        </div>
      </Card>

      {/* Content */}
      {requestTypeLoading && filtered.length === 0 ? (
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
          Belum ada request type.
        </Card>
      ) : effectiveView === 'cards' ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((item, idx) => {
            const k = String(item?.id ?? item?.code ?? item?.name ?? idx);
            return (
              <RequestTypeCard
                key={k}
                item={item}
                onEdit={(it) => {
                  setEditFormData({
                    id: it.id,
                    name: it.name,
                    kind: it.kind,
                    code: it.code,
                    max_days: it.max_days,
                    max_minutes: it.max_minutes,
                  });
                  setIsEditModalOpen(true);
                }}
                onDelete={(it) => handleDelete(it.id, it.name)}
              />
            );
          })}
        </div>
      ) : (
        <motion.div
          className="overflow-hidden rounded-3xl border border-black/10 bg-white shadow-[0_14px_40px_rgba(0,0,0,0.06)]"
          variants={container}
          initial="hidden"
          animate="visible"
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] border-separate border-spacing-0 text-sm">
              <thead>
                <tr className="bg-black text-xs font-semibold tracking-wide text-white uppercase">
                  <th className="border-b border-black/10 px-5 py-3 text-left">Name</th>
                  <th className="border-b border-black/10 px-5 py-3 text-left">Jenis</th>
                  <th className="border-b border-black/10 px-5 py-3 text-left">Kode</th>
                  <th className="border-b border-black/10 px-5 py-3 text-left">Max Days</th>
                  <th className="border-b border-black/10 px-5 py-3 text-left">Max Minutes</th>
                  <th className="border-b border-black/10 px-5 py-3 text-right">Aksi</th>
                </tr>
              </thead>

              <tbody>
                <AnimatePresence initial={false}>
                  {filtered.map((item, idx) => {
                    const badge = kindBadge(item?.kind);
                    const k = String(item?.id ?? item?.code ?? item?.name ?? idx);

                    return (
                      <motion.tr
                        key={k}
                        variants={row}
                        initial="hidden"
                        animate="visible"
                        exit={{ opacity: 0 }}
                        className="border-b border-black/5 last:border-0 hover:bg-black/[0.02]"
                      >
                        <td className="px-5 py-3 font-semibold text-black">
                          {safeText(item?.name)}
                        </td>
                        <td className="px-5 py-3">
                          <Badge variant={badge.variant as any} size="small">
                            {badge.label}
                          </Badge>
                        </td>
                        <td className="px-5 py-3 text-black/70">{safeText(item?.code)}</td>
                        <td className="px-5 py-3 text-black/70">{safeText(item?.max_days)}</td>
                        <td className="px-5 py-3 text-black/70">{safeText(item?.max_minutes)}</td>
                        <td className="px-5 py-3 text-right">
                          <div className="inline-flex items-center gap-2">
                            <Button
                              size="small"
                              variant="outline-general"
                              className="rounded-2xl px-4 text-xs"
                              onClick={() => {
                                setEditFormData({
                                  id: item.id,
                                  name: item.name,
                                  kind: item.kind,
                                  code: item.code,
                                  max_days: item.max_days,
                                  max_minutes: item.max_minutes,
                                });
                                setIsEditModalOpen(true);
                              }}
                            >
                              <Pencil className="mr-2 h-3.5 w-3.5" />
                              Edit
                            </Button>

                            <Button
                              size="small"
                              variant="outline-general"
                              className="rounded-2xl border-rose-200 px-4 text-xs text-rose-700 hover:bg-rose-50"
                              onClick={() => handleDelete(item.id, item.name)}
                            >
                              <Trash className="mr-2 h-3.5 w-3.5" />
                              Delete
                            </Button>
                          </div>
                        </td>
                      </motion.tr>
                    );
                  })}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        </motion.div>
      )}

      {/* Footer + Pagination */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-sm font-medium text-black/55">
          Menampilkan <span className="font-semibold text-black">{filtered.length}</span> item
        </div>

        {meta?.total_pages > 1 && (
          <div className="flex items-center gap-2">
            <Button
              size="small"
              variant="outline-general"
              className="rounded-2xl"
              disabled={page <= 1 || requestTypeLoading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Prev
            </Button>

            <span className="text-sm font-medium text-black/55">
              {requestTypeLoading ? 'Loading…' : `Page ${meta.page} / ${meta.total_pages}`}
            </span>

            <Button
              size="small"
              variant="outline-general"
              className="rounded-2xl"
              disabled={page >= meta.total_pages || requestTypeLoading}
              onClick={() => setPage((p) => Math.min(meta.total_pages, p + 1))}
            >
              Next
            </Button>
          </div>
        )}
      </div>

      {/* Modal Tambah */}
      <ModalForm
        open={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={handleAddSubmit}
        title="Tambah Tipe Request"
      >
        <AddRequestTypeForm
          formData={addFormData ?? undefined}
          onChange={(data) =>
            setAddFormData((prev) => (JSON.stringify(prev) !== JSON.stringify(data) ? data : prev))
          }
        />
      </ModalForm>

      {/* Modal Edit */}
      <ModalForm
        open={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSubmit={handleEditSubmit}
        title="Edit Tipe Request"
      >
        {editFormData && (
          <EditRequestTypeForm
            formData={editFormData}
            onChange={(data: UpdateRequestType) =>
              setEditFormData((prev) =>
                JSON.stringify(prev) !== JSON.stringify(data) ? data : prev
              )
            }
          />
        )}
      </ModalForm>
    </div>
  );
}
