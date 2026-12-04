'use client';

// react
import React, { useCallback, useEffect, useMemo, useState } from 'react';

// library
import type { ColumnDef } from '@tanstack/react-table';
import { Eye, LayoutGrid, Plus, RefreshCw, Search, Table as TableIcon } from 'lucide-react';

// api
import { useGetAttendanceCorrectionMe } from '@/api/attendance-correction';

// types
import { AttedanceCorrectionType } from '@/types/attendance-correction';
import { GlobalPageMeta, GlobalSort, GlobalSortOrder } from '@/types/global';

// components
import { DataTable } from '@/components/custom/table/data-table';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

// local
import AttachmentDialog from './components/dialogs/AttachmentDialog';
import DetailDialog from './components/dialogs/DetailDialog';
import CreateCorrectionDialog from './components/forms/CreateCorrectionDialog';
import {
  AttachmentDialogState,
  AttendanceCorrectionRow,
  CreateDialogState,
  DetailDialogState,
} from './types';

// ----------------------------------------------------------------------

type ViewMode = 'table' | 'card';

// ----------------------------------------------------------------------

function useIsMobile(breakpointPx = 768) {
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

function resolveMeta(meta?: GlobalPageMeta, fallbackPage = 1) {
  const m: any = meta || {};
  const page = m.page ?? m.current_page ?? fallbackPage ?? 1;
  const totalPages = m.totalPages ?? m.total_pages ?? m.last_page ?? 1;
  const total = m.total ?? 0;
  const perPage = m.perPage ?? m.per_page ?? 10;
  return { page, totalPages, total, perPage };
}

function formatDate(value?: string | null) {
  if (!value) return '-';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

function formatStatusLabel(status?: string | null) {
  if (!status) return '-';

  const map: Record<string, string> = {
    SUBMITTED: 'Diajukan',
    APPROVED: 'Disetujui',
    REJECTED: 'Ditolak',
  };

  return map[status] || status;
}

function formatCorrectionTypeLabel(type?: string | null) {
  if (!type) return '-';

  const map: Record<string, string> = {
    LATE: 'Koreksi Telat',
    ABSENT: 'Koreksi Tidak Absen',
  };

  return map[type] || type;
}

function StatusBadge({ value }: { value?: string | null }) {
  const base =
    'inline-flex items-center justify-center rounded-full border px-2.5 py-1 text-xs font-semibold whitespace-nowrap';

  const styles: Record<string, string> = {
    SUBMITTED: 'border-black/15 bg-white text-black',
    APPROVED: 'border-emerald-200 bg-success text-emerald-700',
    REJECTED: 'border-red-200 bg-danger text-red-700',
  };

  return (
    <span
      className={`${base} ${styles[value || ''] || 'border-black/10 bg-black/5 text-black/70'}`}
    >
      {formatStatusLabel(value)}
    </span>
  );
}

function EmptyState({ title, description }: { title: string; description?: string }) {
  return (
    <div className="flex min-h-70 items-center justify-center px-6 py-10 text-center">
      <div className="space-y-1">
        <div className="text-sm font-semibold text-black">{title}</div>
        {description ? (
          <div className="text-xs font-medium text-black/45">{description}</div>
        ) : null}
      </div>
    </div>
  );
}

function InfoRow({
  label,
  value,
  full = false,
}: {
  label: string;
  value: React.ReactNode;
  full?: boolean;
}) {
  return (
    <div
      className={[
        'flex flex-col gap-1 rounded-2xl border border-black/10 bg-white px-3 py-3 text-center',
        full ? 'col-span-2' : '',
      ].join(' ')}
    >
      <div className="text-[11px] font-semibold tracking-wide text-black/45 uppercase">{label}</div>
      <div className="text-sm leading-6 font-medium text-black">{value}</div>
    </div>
  );
}

function ModernCards({
  data,
  onOpenDetail,
  onOpenAttachment,
}: {
  data: AttendanceCorrectionRow[];
  onOpenDetail: (item: AttendanceCorrectionRow) => void;
  onOpenAttachment: (item: AttendanceCorrectionRow) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {data.map((item) => (
        <Card
          key={item.id}
          className="overflow-hidden rounded-3xl border border-black/10 bg-white p-0 shadow-[0_14px_40px_rgba(0,0,0,0.06)] transition hover:-translate-y-px hover:shadow-[0_18px_55px_rgba(0,0,0,0.10)]"
        >
          <div className="border-b border-black/10 bg-black/3 px-4 py-3">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-black">
                  {formatDate(item.correction_date)}
                </div>
              </div>

              <div className="flex items-center">
                <StatusBadge value={item.status} />
              </div>
            </div>
          </div>

          <div className="space-y-3 p-4 text-center">
            <InfoRow
              label="Jenis Koreksi"
              value={formatCorrectionTypeLabel(item.correction_type)}
              full
            />

            <InfoRow
              label="Catatan"
              value={
                <div className="text-center wrap-break-word whitespace-pre-wrap text-black/75">
                  {item.note || '-'}
                </div>
              }
              full
            />

            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant="outline-black"
                className="h-10 rounded-2xl text-sm"
                onClick={() => onOpenAttachment(item)}
              >
                Lihat File
              </Button>

              <Button
                type="button"
                variant="black"
                className="h-10 rounded-2xl text-sm"
                onClick={() => onOpenDetail(item)}
              >
                <Eye className="mr-2 h-4 w-4" />
                Detail
              </Button>
            </div>
          </div>
        </Card>
      ))}

      {data.length === 0 ? (
        <Card className="rounded-3xl border border-black/10 bg-white p-8 text-center text-sm font-medium text-black/60 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
          Tidak ada data untuk filter saat ini.
        </Card>
      ) : null}
    </div>
  );
}

// ----------------------------------------------------------------------

export default function EmployeeSection() {
  const isMobile = useIsMobile(768);

  const [view, setView] = useState<ViewMode>('table');

  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(5);
  const [status, setStatus] = useState<string | undefined>(undefined);
  const [sort, setSort] = useState<GlobalSort | string>('created_at');
  const [order, setOrder] = useState<GlobalSortOrder>('DESC');
  const [search, setSearch] = useState<string>('');
  const [rev, setRev] = useState(0);

  const [detailDialog, setDetailDialog] = useState<DetailDialogState>({
    open: false,
    item: null,
  });

  const [attachmentDialog, setAttachmentDialog] = useState<AttachmentDialogState>({
    open: false,
    item: null,
  });

  const [createDialog, setCreateDialog] = useState<CreateDialogState>({
    open: false,
  });

  useEffect(() => {
    setView(isMobile ? 'card' : 'table');
  }, [isMobile]);

  const queryParams = useMemo(
    () => ({
      page,
      per_page: perPage,
      sort,
      order,
      search: search || undefined,
      status,
      _rev: rev,
    }),
    [page, perPage, sort, order, search, status, rev]
  );

  const {
    attendanceCorrectionItems,
    attendanceCorrectionMeta,
    isLoadingAttendanceCorrection,
    isErrorAttendanceCorrection,
  } = useGetAttendanceCorrectionMe(queryParams);

  const openDetail = useCallback((item: AttendanceCorrectionRow) => {
    setDetailDialog({ open: true, item });
  }, []);

  const openAttachment = useCallback((item: AttendanceCorrectionRow) => {
    setAttachmentDialog({ open: true, item });
  }, []);

  const tableData = useMemo<AttendanceCorrectionRow[]>(
    () =>
      (attendanceCorrectionItems || []).map((item: AttedanceCorrectionType) => ({
        ...item,
        requester_name: `${item.user?.first_name || ''} ${item.user?.last_name || ''}`.trim(),
        correction_type_label: formatCorrectionTypeLabel(item.correction_type),
        status_label: formatStatusLabel(item.status),
      })),
    [attendanceCorrectionItems]
  );

  const columns = useMemo<ColumnDef<AttendanceCorrectionRow>[]>(
    () => [
      {
        accessorKey: 'correction_date',
        header: () => <div className="w-full text-center">Tanggal</div>,
        cell: ({ row }) => (
          <div className="text-center text-sm font-medium text-black">
            {formatDate(row.original.correction_date)}
          </div>
        ),
      },
      {
        accessorKey: 'correction_type_label',
        header: () => <div className="w-full text-center">Jenis Koreksi</div>,
        cell: ({ row }) => (
          <div className="text-center text-sm font-medium text-black">
            {row.original.correction_type_label}
          </div>
        ),
      },
      {
        accessorKey: 'note',
        header: () => <div className="w-full text-center">Catatan</div>,
        cell: ({ row }) => (
          <div className="max-w-85 min-w-60 text-sm leading-6 wrap-break-word whitespace-pre-wrap text-black/70">
            {row.original.note || '-'}
          </div>
        ),
      },
      {
        accessorKey: 'attachment',
        header: () => <div className="w-full text-center">Lampiran</div>,
        cell: ({ row }) => (
          <div className="flex justify-center">
            <Button
              type="button"
              variant="outline-black"
              className="h-8 min-w-37.5 rounded-xl px-3 text-xs"
              onClick={() => openAttachment(row.original)}
            >
              Lihat File
            </Button>
          </div>
        ),
      },
      {
        accessorKey: 'status',
        header: () => <div className="w-full text-center">Status</div>,
        cell: ({ row }) => (
          <div className="flex justify-center">
            <StatusBadge value={row.original.status} />
          </div>
        ),
      },
      {
        id: 'detail',
        header: () => <div className="w-full text-center">Aksi</div>,
        cell: ({ row }) => (
          <div className="flex justify-center">
            <Button
              type="button"
              variant="black"
              className="h-8 min-w-37.5 rounded-xl px-3 text-xs"
              onClick={() => openDetail(row.original)}
            >
              <Eye className="mr-2 h-4 w-4" />
              Detail
            </Button>
          </div>
        ),
      },
    ],
    [openAttachment, openDetail]
  );

  const meta = resolveMeta(attendanceCorrectionMeta, page);
  const hasPrev = meta.page > 1;
  const hasNext = meta.page < meta.totalPages;

  const onChangePage = useCallback((n: number) => setPage(n), []);

  const onChangePerPage = useCallback((n: number) => {
    setPerPage(n);
    setPage(1);
  }, []);

  const onChangeStatus = useCallback((s?: string) => {
    setStatus(s);
    setPage(1);
  }, []);

  const onChangeSort = useCallback((s: GlobalSort | string, o: GlobalSortOrder) => {
    setSort(s ?? 'created_at');
    setOrder((o ?? 'DESC') as GlobalSortOrder);
    setPage(1);
  }, []);

  const onChangeSearch = useCallback((q: string) => {
    setSearch(q);
    setPage(1);
  }, []);

  const onRefresh = useCallback(() => {
    setRev((x) => x + 1);
  }, []);

  return (
    <>
      <div className="space-y-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div className="space-y-1">
            <h2 className="text-2xl font-semibold tracking-tight text-black">
              Koreksi Absensi Saya
            </h2>
            <p className="text-sm font-medium text-black/50">
              Ringkasan dan daftar pengajuan koreksi absensi saya.
            </p>
          </div>

          <div className="grid w-full grid-cols-1 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:justify-end">
            {!isMobile ? (
              <div className="inline-flex h-9 overflow-hidden rounded-xl border border-black/10 bg-white shadow-sm">
                <button
                  type="button"
                  onClick={() => setView('card')}
                  aria-pressed={view === 'card'}
                  className={[
                    'inline-flex items-center gap-1.5 px-3 text-xs font-semibold transition sm:text-sm',
                    'focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:outline-none',
                    view === 'card' ? 'bg-black text-white' : 'text-black/70 hover:bg-black/3',
                  ].join(' ')}
                  title="Cards"
                >
                  <LayoutGrid className="h-4 w-4" />
                  <span>Cards</span>
                </button>

                <button
                  type="button"
                  onClick={() => setView('table')}
                  aria-pressed={view === 'table'}
                  className={[
                    'inline-flex items-center gap-1.5 border-l border-black/10 px-3 text-xs font-semibold transition sm:text-sm',
                    'focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:outline-none',
                    view === 'table' ? 'bg-black text-white' : 'text-black/70 hover:bg-black/3',
                  ].join(' ')}
                  title="Table"
                >
                  <TableIcon className="h-4 w-4" />
                  <span>Table</span>
                </button>
              </div>
            ) : null}

            <Button
              variant="black"
              className="h-9 rounded-xl px-3 text-xs sm:text-sm"
              onClick={() => setCreateDialog({ open: true })}
            >
              <Plus className="mr-2 h-4 w-4" />
              Ajukan Koreksi
            </Button>
          </div>
        </div>

        {isMobile ? (
          <div className="flex justify-center">
            <div className="inline-flex h-9 overflow-hidden rounded-xl border border-black/10 bg-white shadow-sm">
              <button
                type="button"
                onClick={() => setView('card')}
                aria-pressed={view === 'card'}
                className={[
                  'inline-flex items-center gap-1.5 px-3 text-xs font-semibold transition sm:text-sm',
                  'focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:outline-none',
                  view === 'card' ? 'bg-black text-white' : 'text-black/70 hover:bg-black/3',
                ].join(' ')}
                title="Cards"
              >
                <LayoutGrid className="h-4 w-4" />
                <span>Cards</span>
              </button>

              <button
                type="button"
                onClick={() => setView('table')}
                aria-pressed={view === 'table'}
                className={[
                  'inline-flex items-center gap-1.5 border-l border-black/10 px-3 text-xs font-semibold transition sm:text-sm',
                  'focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:outline-none',
                  view === 'table' ? 'bg-black text-white' : 'text-black/70 hover:bg-black/3',
                ].join(' ')}
                title="Table"
              >
                <TableIcon className="h-4 w-4" />
                <span>Table</span>
              </button>
            </div>
          </div>
        ) : null}

        <Card className="rounded-3xl border border-black/10 bg-white p-3 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
          <div className="grid gap-2 md:grid-cols-[1fr_auto] md:items-center">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-black/40" />
              <Input
                placeholder="Cari pengajuan koreksi..."
                value={search}
                onChange={(e) => onChangeSearch(e.target.value)}
                className="h-10 rounded-2xl border-black/10 pl-9"
              />
            </div>

            <div className="grid grid-cols-2 gap-2 md:grid-cols-[180px_200px_150px_48px]">
              <Select
                value={status ?? 'ALL'}
                onValueChange={(v) => onChangeStatus(v === 'ALL' ? undefined : v)}
              >
                <SelectTrigger className="h-10 rounded-2xl border-black/10">
                  <SelectValue placeholder="Semua status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Semua status</SelectItem>
                  <SelectItem value="SUBMITTED">Diajukan</SelectItem>
                  <SelectItem value="APPROVED">Disetujui</SelectItem>
                  <SelectItem value="REJECTED">Ditolak</SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={`${sort}|${order}`}
                onValueChange={(v) => {
                  const [nextSort, nextOrder] = v.split('|') as [
                    GlobalSort | string,
                    GlobalSortOrder,
                  ];
                  onChangeSort(nextSort, nextOrder);
                }}
              >
                <SelectTrigger className="h-10 rounded-2xl border-black/10">
                  <SelectValue placeholder="Urutkan data" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="created_at|DESC">Terbaru dibuat</SelectItem>
                  <SelectItem value="created_at|ASC">Terlama dibuat</SelectItem>
                  <SelectItem value="correction_date|DESC">Tanggal koreksi terbaru</SelectItem>
                  <SelectItem value="correction_date|ASC">Tanggal koreksi terlama</SelectItem>
                  <SelectItem value="updated_at|DESC">Terbaru diperbarui</SelectItem>
                  <SelectItem value="updated_at|ASC">Terlama diperbarui</SelectItem>
                  <SelectItem value="status|ASC">Status A-Z</SelectItem>
                  <SelectItem value="status|DESC">Status Z-A</SelectItem>
                </SelectContent>
              </Select>

              <Select value={String(perPage)} onValueChange={(v) => onChangePerPage(Number(v))}>
                <SelectTrigger className="h-10 rounded-2xl border-black/10">
                  <SelectValue placeholder="Per halaman" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="5">5 / halaman</SelectItem>
                  <SelectItem value="10">10 / halaman</SelectItem>
                  <SelectItem value="20">20 / halaman</SelectItem>
                </SelectContent>
              </Select>

              <Button
                variant="outline-black"
                className="h-10 rounded-2xl px-0"
                onClick={onRefresh}
                disabled={isLoadingAttendanceCorrection}
              >
                <RefreshCw
                  className={`h-4 w-4 ${isLoadingAttendanceCorrection ? 'animate-spin' : ''}`}
                />
              </Button>
            </div>
          </div>
        </Card>

        {view === 'card' ? (
          isLoadingAttendanceCorrection ? (
            <Card className="overflow-hidden rounded-3xl border border-black/10 bg-white p-0 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
              <div className="flex min-h-75 items-center justify-center px-6 py-10 text-center">
                <div className="space-y-2">
                  <div className="text-sm font-semibold text-black">
                    Memuat data koreksi absensi...
                  </div>
                  <div className="text-xs font-medium text-black/45">Mohon tunggu sebentar.</div>
                </div>
              </div>
            </Card>
          ) : isErrorAttendanceCorrection ? (
            <Card className="overflow-hidden rounded-3xl border border-black/10 bg-white p-0 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
              <EmptyState
                title="Terjadi kesalahan saat memuat data"
                description="Silakan coba refresh halaman atau ubah filter."
              />
            </Card>
          ) : tableData.length === 0 ? (
            <Card className="overflow-hidden rounded-3xl border border-black/10 bg-white p-0 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
              <EmptyState
                title="Data tidak ditemukan"
                description="Belum ada pengajuan koreksi absensi yang sesuai dengan filter."
              />
            </Card>
          ) : (
            <ModernCards
              data={tableData}
              onOpenDetail={openDetail}
              onOpenAttachment={openAttachment}
            />
          )
        ) : (
          <Card className="overflow-hidden rounded-3xl border border-black/10 bg-white p-0 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
            <div className="border-b border-black/10 p-4">
              <div className="text-sm font-semibold text-black">Daftar Pengajuan</div>
              <div className="mt-1 text-xs font-medium text-black/45">
                Menampilkan {tableData.length} data dari total {meta.total} pengajuan.
              </div>
            </div>

            {isLoadingAttendanceCorrection ? (
              <div className="flex min-h-75 items-center justify-center px-6 py-10 text-center">
                <div className="space-y-2">
                  <div className="text-sm font-semibold text-black">
                    Memuat data koreksi absensi...
                  </div>
                  <div className="text-xs font-medium text-black/45">Mohon tunggu sebentar.</div>
                </div>
              </div>
            ) : isErrorAttendanceCorrection ? (
              <EmptyState
                title="Terjadi kesalahan saat memuat data"
                description="Silakan coba refresh halaman atau ubah filter."
              />
            ) : tableData.length === 0 ? (
              <EmptyState
                title="Data tidak ditemukan"
                description="Belum ada pengajuan koreksi absensi yang sesuai dengan filter."
              />
            ) : (
              <div className="overflow-x-auto">
                <div className="min-w-195">
                  <DataTable columns={columns} data={tableData} filterField="requester_name" />
                </div>
              </div>
            )}
          </Card>
        )}

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="mb-2 text-center text-xs font-medium text-black/45 md:mb-0 md:text-left">
            {isLoadingAttendanceCorrection
              ? 'Memuat…'
              : `Halaman ${meta.page} dari ${meta.totalPages} • Total ${meta.total} data`}
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
            <Button
              variant="outline-general"
              className="h-10"
              disabled={isLoadingAttendanceCorrection || !hasPrev}
              onClick={() => onChangePage(Math.max(1, meta.page - 1))}
            >
              Prev
            </Button>

            <Button
              variant="outline-general"
              className="h-10"
              disabled={isLoadingAttendanceCorrection || !hasNext}
              onClick={() => onChangePage(meta.page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      </div>

      <AttachmentDialog
        state={attachmentDialog}
        onClose={() => setAttachmentDialog({ open: false, item: null })}
      />

      <DetailDialog
        state={detailDialog}
        onClose={() => setDetailDialog({ open: false, item: null })}
      />

      <CreateCorrectionDialog
        open={createDialog.open}
        onClose={() => setCreateDialog({ open: false })}
        onSuccess={() => {
          setRev((x) => x + 1);
          setPage(1);
        }}
      />
    </>
  );
}
