'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';

import type { ColumnDef } from '@tanstack/react-table';
import {
  AlertCircleIcon,
  Eye,
  LayoutGrid,
  MoreHorizontal,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Table as TableIcon,
  Trash2,
} from 'lucide-react';

import {
  deleteMeetingRoom,
  extractApiErrorMessage,
  useGetAllMeetingRooms,
} from '@/api/meeting-room';

import { MeetingRoomType } from '@/types/meeting-room';
import { GlobalPageMeta, GlobalSort, GlobalSortOrder } from '@/types/global';

import { DataTable } from '@/components/custom/table/data-table';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useAlert } from '@/components/providers/alert-dialog-global';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import DetailDialog from './components/dialogs/DetailDialog';
import RoomFormDialog from './components/forms/RoomFormDialog';
import { useMeetingRoomReference } from './hooks/useMeetingRoomReference';
import { DetailDialogState, FormDialogState, MeetingRoomRow } from './types';

type ViewMode = 'table' | 'card';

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

function resolveMeta(
  meta?: GlobalPageMeta & { has_next?: boolean; has_prev?: boolean },
  fallbackPage = 1
) {
  const m: any = meta || {};
  const page = m.page ?? m.current_page ?? fallbackPage ?? 1;
  const totalPages = m.totalPages ?? m.total_pages ?? m.last_page ?? 1;
  const total = m.total ?? 0;
  const perPage = m.perPage ?? m.per_page ?? 10;
  const hasNext = m.has_next ?? page < totalPages;
  const hasPrev = m.has_prev ?? page > 1;

  return { page, totalPages, total, perPage, hasNext, hasPrev };
}

function formatStatusLabel(status?: string | null) {
  if (!status) return '-';

  const map: Record<string, string> = {
    ACTIVE: 'Aktif',
    INACTIVE: 'Tidak Aktif',
  };

  return map[status] || status;
}

function StatusBadge({ value }: { value?: string | null }) {
  const base =
    'inline-flex items-center justify-center rounded-full border px-2.5 py-1 text-xs font-semibold whitespace-nowrap';

  const styles: Record<string, string> = {
    ACTIVE: 'border-emerald-200 bg-success text-emerald-700',
    INACTIVE: 'border-red-200 bg-danger text-red-700',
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

function ActionMenu({
  item,
  onOpenDetail,
  onOpenEdit,
  onDelete,
  loading,
}: {
  item: MeetingRoomRow;
  onOpenDetail: (item: MeetingRoomRow) => void;
  onOpenEdit: (item: MeetingRoomRow) => void;
  onDelete: (item: MeetingRoomRow) => void;
  loading?: boolean;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          className="h-9 w-9 rounded-xl p-0 hover:bg-black/5"
          disabled={loading}
        >
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="min-w-48! rounded-2xl">
        <DropdownMenuItem onClick={() => onOpenDetail(item)} className="flex items-center gap-2">
          <Eye className="h-4 w-4 shrink-0" />
          <span>Detail</span>
        </DropdownMenuItem>

        <DropdownMenuItem onClick={() => onOpenEdit(item)} className="flex items-center gap-2">
          <Pencil className="h-4 w-4 shrink-0" />
          <span>Edit</span>
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuItem
          onClick={() => onDelete(item)}
          className="flex items-center gap-2 text-red-600 hover:bg-red-50! hover:text-red-700! focus:bg-red-50! focus:text-red-700!"
        >
          <Trash2 className="h-4 w-4 shrink-0" />
          <span>Hapus</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function ModernCards({
  data,
  onOpenDetail,
  onOpenEdit,
  onDelete,
  actionLoadingId,
}: {
  data: MeetingRoomRow[];
  onOpenDetail: (item: MeetingRoomRow) => void;
  onOpenEdit: (item: MeetingRoomRow) => void;
  onDelete: (item: MeetingRoomRow) => void;
  actionLoadingId?: string | null;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {data.map((item) => (
        <Card
          key={item.id}
          className="overflow-hidden rounded-3xl border border-black/10 bg-white p-0 shadow-[0_14px_40px_rgba(0,0,0,0.06)] transition hover:-translate-y-px hover:shadow-[0_18px_55px_rgba(0,0,0,0.10)]"
        >
          <div className="border-b border-black/10 bg-black/3 px-4 py-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-black">{item.name}</div>
                <div className="text-xs font-medium text-black/45">{item.code}</div>
              </div>

              <div className="flex items-center gap-2">
                <StatusBadge value={item.status} />
                <ActionMenu
                  item={item}
                  onOpenDetail={onOpenDetail}
                  onOpenEdit={onOpenEdit}
                  onDelete={onDelete}
                  loading={actionLoadingId === item.id}
                />
              </div>
            </div>
          </div>

          <div className="space-y-3 p-4 text-center">
            <div className="grid grid-cols-2 gap-2">
              <InfoRow label="Perusahaan" value={item.company_name || '-'} />
              <InfoRow label="Kantor" value={item.office_name || '-'} />
              <InfoRow label="Lantai" value={item.floor || '-'} />
              <InfoRow label="Kapasitas" value={item.capacity ?? '-'} />
              <InfoRow
                label="Deskripsi"
                value={
                  <div className="text-center wrap-break-word whitespace-pre-wrap text-black/75">
                    {item.description || '-'}
                  </div>
                }
                full
              />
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

export default function RoomSection() {
  const alert = useAlert();
  const isMobile = useIsMobile(768);

  const [view, setView] = useState<ViewMode>('table');

  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(5);
  const [status, setStatus] = useState<string | undefined>(undefined);
  const [sort, setSort] = useState<GlobalSort | string>('created_at');
  const [order, setOrder] = useState<GlobalSortOrder>('DESC');
  const [search, setSearch] = useState('');
  const [companyId, setCompanyId] = useState('');
  const [officeId, setOfficeId] = useState('');
  const [rev, setRev] = useState(0);

  const [detailDialog, setDetailDialog] = useState<DetailDialogState>({
    open: false,
    item: null,
  });

  const [formDialog, setFormDialog] = useState<FormDialogState>({
    open: false,
    mode: 'create',
    item: null,
  });

  const [errorMessage, setErrorMessage] = useState('');
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [formCompanyId, setFormCompanyId] = useState('');

  const filterReference = useMeetingRoomReference(companyId || undefined);
  const formReference = useMeetingRoomReference(formCompanyId || undefined);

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
      office_id: officeId || undefined,
      status,
      _rev: rev,
    }),
    [page, perPage, sort, order, search, officeId, status, rev]
  );

  const { meetingRoomItems, meetingRoomMeta, meetingRoomLoading, meetingRoomError } =
    useGetAllMeetingRooms(queryParams);

  const openDetail = useCallback((item: MeetingRoomRow) => {
    setDetailDialog({ open: true, item });
  }, []);

  const openCreate = useCallback(() => {
    setFormCompanyId('');
    setFormDialog({ open: true, mode: 'create', item: null });
  }, []);

  const openEdit = useCallback((item: MeetingRoomRow) => {
    setFormCompanyId(item.company?.id || '');
    setFormDialog({ open: true, mode: 'edit', item });
  }, []);

  const handleDelete = useCallback(
    async (item: MeetingRoomRow) => {
      alert.confirm(`Yakin ingin menghapus ruang meeting "${item.name}"?`, async () => {
        setErrorMessage('');
        setActionLoadingId(item.id);

        try {
          const res = await deleteMeetingRoom(item.id);

          if (res?.success || res?.status === 200 || res?.code === 200) {
            alert.success('Ruang meeting berhasil dihapus.');
            setRev((x) => x + 1);
            return;
          }

          const message = res?.message || 'Terjadi kesalahan saat menghapus ruang meeting.';
          setErrorMessage(message);
          alert.error(message);
        } catch (error: any) {
          const message = extractApiErrorMessage(error);
          setErrorMessage(message);
          alert.error(message);
        } finally {
          setActionLoadingId(null);
        }
      });
    },
    [alert]
  );

  const tableData = useMemo<MeetingRoomRow[]>(
    () =>
      (meetingRoomItems || []).map((item: MeetingRoomType) => ({
        ...item,
        company_name: item.company?.name || '-',
        office_name: item.office?.name || '-',
        status_label: formatStatusLabel(item.status),
      })),
    [meetingRoomItems]
  );

  const columns = useMemo<ColumnDef<MeetingRoomRow>[]>(
    () => [
      {
        accessorKey: 'code',
        header: () => <div className="w-full text-center">Kode</div>,
        cell: ({ row }) => (
          <div className="text-center text-sm font-medium text-black">{row.original.code}</div>
        ),
      },
      {
        accessorKey: 'name',
        header: () => <div className="w-full text-center">Nama Ruang</div>,
        cell: ({ row }) => (
          <div className="text-center text-sm font-medium text-black">{row.original.name}</div>
        ),
      },
      {
        accessorKey: 'company_name',
        header: () => <div className="w-full text-center">Perusahaan</div>,
        cell: ({ row }) => (
          <div className="text-center text-sm font-medium text-black">
            {row.original.company_name}
          </div>
        ),
      },
      {
        accessorKey: 'office_name',
        header: () => <div className="w-full text-center">Kantor</div>,
        cell: ({ row }) => (
          <div className="text-center text-sm font-medium text-black">
            {row.original.office_name}
          </div>
        ),
      },
      {
        accessorKey: 'floor',
        header: () => <div className="w-full text-center">Lantai</div>,
        cell: ({ row }) => (
          <div className="text-center text-sm font-medium text-black">
            {row.original.floor || '-'}
          </div>
        ),
      },
      {
        accessorKey: 'capacity',
        header: () => <div className="w-full text-center">Kapasitas</div>,
        cell: ({ row }) => (
          <div className="text-center text-sm font-medium text-black">
            {row.original.capacity ?? '-'}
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
        id: 'aksi',
        header: () => <div className="w-full text-center">Aksi</div>,
        cell: ({ row }) => (
          <div className="flex justify-center">
            <ActionMenu
              item={row.original}
              onOpenDetail={openDetail}
              onOpenEdit={openEdit}
              onDelete={handleDelete}
              loading={actionLoadingId === row.original.id}
            />
          </div>
        ),
      },
    ],
    [openDetail, openEdit, handleDelete, actionLoadingId]
  );

  const meta = resolveMeta(meetingRoomMeta, page);
  const hasPrev = meta.hasPrev;
  const hasNext = meta.hasNext;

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

  const onChangeCompanyFilter = useCallback((value: string) => {
    const next = value === 'ALL' ? '' : value;
    setCompanyId(next);
    setOfficeId('');
    setPage(1);
  }, []);

  const onChangeOfficeFilter = useCallback((value: string) => {
    const next = value === 'ALL' ? '' : value;
    setOfficeId(next);
    setPage(1);
  }, []);

  return (
    <>
      <div className="space-y-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div className="space-y-1">
            <h2 className="text-2xl font-semibold tracking-tight text-black">Ruang Meeting</h2>
            <p className="text-sm font-medium text-black/50">Ringkasan dan daftar ruang meeting.</p>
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
              onClick={openCreate}
            >
              <Plus className="mr-2 h-4 w-4" />
              Tambah Ruang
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

        {errorMessage ? (
          <Alert variant="destructive">
            <AlertCircleIcon className="h-4 w-4" />
            <AlertTitle>Proses gagal</AlertTitle>
            <AlertDescription>{errorMessage}</AlertDescription>
          </Alert>
        ) : null}

        <Card className="rounded-3xl border border-black/10 bg-white p-3 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
          <div className="grid gap-2 md:grid-cols-[1fr_auto] md:items-center">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-black/40" />
              <Input
                placeholder="Cari ruang meeting..."
                value={search}
                onChange={(e) => onChangeSearch(e.target.value)}
                className="h-10 rounded-2xl border-black/10 pl-9"
              />
            </div>

            <div className="grid grid-cols-2 gap-2 md:grid-cols-[180px_180px_180px_200px_150px_48px]">
              <Select
                value={companyId || 'ALL'}
                onValueChange={onChangeCompanyFilter}
                disabled={filterReference.companyLoading}
              >
                <SelectTrigger className="h-10 rounded-2xl border-black/10">
                  <SelectValue placeholder="Semua perusahaan" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Semua perusahaan</SelectItem>
                  {filterReference.companyOptions.map((company) => (
                    <SelectItem key={company.id} value={company.id}>
                      {company.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={officeId || 'ALL'}
                onValueChange={onChangeOfficeFilter}
                disabled={filterReference.officeLoading}
              >
                <SelectTrigger className="h-10 rounded-2xl border-black/10">
                  <SelectValue placeholder="Semua kantor" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Semua kantor</SelectItem>
                  {filterReference.officeOptions.map((office) => (
                    <SelectItem key={office.id} value={office.id}>
                      {office.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={status ?? 'ALL'}
                onValueChange={(v) => onChangeStatus(v === 'ALL' ? undefined : v)}
              >
                <SelectTrigger className="h-10 rounded-2xl border-black/10">
                  <SelectValue placeholder="Semua status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Semua status</SelectItem>
                  <SelectItem value="ACTIVE">Aktif</SelectItem>
                  <SelectItem value="INACTIVE">Tidak Aktif</SelectItem>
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
                  <SelectItem value="name|ASC">Nama A-Z</SelectItem>
                  <SelectItem value="name|DESC">Nama Z-A</SelectItem>
                  <SelectItem value="code|ASC">Kode A-Z</SelectItem>
                  <SelectItem value="code|DESC">Kode Z-A</SelectItem>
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
                disabled={meetingRoomLoading}
              >
                <RefreshCw className={`h-4 w-4 ${meetingRoomLoading ? 'animate-spin' : ''}`} />
              </Button>
            </div>
          </div>
        </Card>

        {view === 'card' ? (
          meetingRoomLoading ? (
            <Card className="overflow-hidden rounded-3xl border border-black/10 bg-white p-0 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
              <div className="flex min-h-75 items-center justify-center px-6 py-10 text-center">
                <div className="space-y-2">
                  <div className="text-sm font-semibold text-black">
                    Memuat data ruang meeting...
                  </div>
                  <div className="text-xs font-medium text-black/45">Mohon tunggu sebentar.</div>
                </div>
              </div>
            </Card>
          ) : meetingRoomError ? (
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
                description="Belum ada ruang meeting yang sesuai dengan filter."
              />
            </Card>
          ) : (
            <ModernCards
              data={tableData}
              onOpenDetail={openDetail}
              onOpenEdit={openEdit}
              onDelete={handleDelete}
              actionLoadingId={actionLoadingId}
            />
          )
        ) : (
          <Card className="overflow-hidden rounded-3xl border border-black/10 bg-white p-0 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
            <div className="border-b border-black/10 p-4">
              <div className="text-sm font-semibold text-black">Daftar Ruang Meeting</div>
              <div className="mt-1 text-xs font-medium text-black/45">
                Menampilkan {tableData.length} data dari total {meta.total} ruang.
              </div>
            </div>

            {meetingRoomLoading ? (
              <div className="flex min-h-75 items-center justify-center px-6 py-10 text-center">
                <div className="space-y-2">
                  <div className="text-sm font-semibold text-black">
                    Memuat data ruang meeting...
                  </div>
                  <div className="text-xs font-medium text-black/45">Mohon tunggu sebentar.</div>
                </div>
              </div>
            ) : meetingRoomError ? (
              <EmptyState
                title="Terjadi kesalahan saat memuat data"
                description="Silakan coba refresh halaman atau ubah filter."
              />
            ) : tableData.length === 0 ? (
              <EmptyState
                title="Data tidak ditemukan"
                description="Belum ada ruang meeting yang sesuai dengan filter."
              />
            ) : (
              <div className="overflow-x-auto">
                <div className="min-w-220">
                  <DataTable columns={columns} data={tableData} filterField="name" />
                </div>
              </div>
            )}
          </Card>
        )}

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="mb-2 text-center text-xs font-medium text-black/45 md:mb-0 md:text-left">
            {meetingRoomLoading
              ? 'Memuat…'
              : `Halaman ${meta.page} dari ${meta.totalPages} • Total ${meta.total} data`}
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
            <Button
              variant="outline-general"
              className="h-10"
              disabled={meetingRoomLoading || !hasPrev}
              onClick={() => onChangePage(Math.max(1, meta.page - 1))}
            >
              Prev
            </Button>

            <Button
              variant="outline-general"
              className="h-10"
              disabled={meetingRoomLoading || !hasNext}
              onClick={() => onChangePage(meta.page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      </div>

      <DetailDialog
        state={detailDialog}
        onClose={() => setDetailDialog({ open: false, item: null })}
      />

      <RoomFormDialog
        open={formDialog.open}
        mode={formDialog.mode}
        item={formDialog.item}
        companyOptions={formReference.companyOptions}
        officeOptions={formReference.officeOptions}
        companyLoading={formReference.companyLoading}
        officeLoading={formReference.officeLoading}
        onCompanyChange={(value) => setFormCompanyId(value || '')}
        onClose={() =>
          setFormDialog({
            open: false,
            mode: 'create',
            item: null,
          })
        }
        onSuccess={() => {
          setRev((x) => x + 1);
          setPage(1);
        }}
      />
    </>
  );
}
