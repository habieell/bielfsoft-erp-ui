// ui-hris/src/features/absensi/pages/izin/persetujuan/components/sections/ManagerSection.tsx

'use client';

import React, { useMemo, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Clock4, Info, LayoutGrid, Table as TableIcon, ChevronDown } from 'lucide-react';

import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { Izin, PaginatedMeta } from '@/types/izin';
import { extractTimeHHmm } from '@/utils/datetime';
import { paths } from '@/routes/paths';

type Props = {
  rows: Izin[];
  meta?: PaginatedMeta;
  loading: boolean;
  error: any;
  page: number;
  perPage: number;
  status?: string;
  sort: string;
  order: 'asc' | 'desc';
  onChangePage: (n: number) => void;
  onChangePerPage: (n: number) => void;
  onChangeStatus: (s?: string) => void;
  onChangeSort: (s: string, o: 'asc' | 'desc') => void;
  onRefresh: () => void;
};

/* ===================== Responsive helper ===================== */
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

/* ===================== Helpers ===================== */
function toIDDate(iso?: string | null) {
  if (!iso) return '—';
  const d = new Date(iso);
  const dd = `${d.getDate()}`.padStart(2, '0');
  const mm = `${d.getMonth() + 1}`.padStart(2, '0');
  const yy = d.getFullYear();
  return `${dd}/${mm}/${yy}`;
}

function formatDateIDLong(iso?: string | null) {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
}

function upper(v?: string | null) {
  return (v || '').toString().toUpperCase();
}

function statusToBadgeVariant(v?: string | null) {
  const s = upper(v);
  switch (s) {
    case 'APPROVED':
    case 'DONE':
      return 'green';
    case 'PENDING':
      return 'orange';
    case 'SUBMITTED':
      return 'blue';
    case 'REJECTED':
      return 'red';
    case 'CANCELLED':
      return 'grey-400';
    default:
      return 'outline';
  }
}

function StatusChip({ value }: { value?: string | null }) {
  const label = upper(value) || '—';
  return (
    <Badge variant={statusToBadgeVariant(value) as any} size="small">
      <span className="inline-block h-1.5 w-1.5 rounded-full bg-current opacity-100" />
      {label}
    </Badge>
  );
}

/* ---------- Jenis izin label (fallback kalau type_name kosong) ---------- */
type PermitJenis = 'tidak_masuk' | 'telat' | 'pulang_awal' | 'meninggalkan_jam_kerja';

function norm(v?: string | null) {
  return (v || '').toUpperCase().replace(/\s+/g, '_').trim();
}

const GENERIC_CODES = ['PERMIT', 'IZIN', 'REQUEST', 'LEAVE', 'PERMIT_REQUEST'];

function pickFromToken(t: string): PermitJenis | null {
  if (!t) return null;

  if (t.includes('TELAT') || t.includes('LATE') || t.includes('TERLAMBAT')) return 'telat';
  if (t.includes('PULANG') || t.includes('EARLY')) return 'pulang_awal';
  if (t.includes('MENINGGALKAN') || t.includes('DURING_WORK')) return 'meninggalkan_jam_kerja';
  if (
    t.includes('TIDAK_MASUK') ||
    t.includes('TIDAKMASUK') ||
    t.includes('ABSENT') ||
    t.includes('PERSONAL_LEAVE')
  )
    return 'tidak_masuk';

  return null;
}

function inferPermitType(row: Izin): PermitJenis {
  const nameRaw =
    (row as any).type_name ??
    (row as any).typeName ??
    (row as any).type?.name ??
    (row as any).permit_type?.name;

  const codeRaw =
    row.type_code ??
    (row as any).typeCode ??
    (row as any).type?.code ??
    (row as any).permit_type?.code ??
    (row as any).category_code ??
    (row as any).category?.code ??
    (row as any).kind ??
    (row as any).permit_kind;

  const name = norm(nameRaw);
  const code = norm(codeRaw);

  if (code && !GENERIC_CODES.includes(code)) {
    const p = pickFromToken(code);
    if (p) return p;
  }

  if (name && !GENERIC_CODES.includes(name)) {
    const p = pickFromToken(name);
    if (p) return p;
  }

  const start =
    (row as any).start_time ??
    (row as any).startTime ??
    (row as any).start_time_local ??
    (row as any).start ??
    null;

  const end =
    (row as any).end_time ??
    (row as any).endTime ??
    (row as any).end_time_local ??
    (row as any).end ??
    null;

  if (!start && !end) return 'tidak_masuk';
  if (start && !end) return 'telat';
  if (!start && end) return 'pulang_awal';
  return 'meninggalkan_jam_kerja';
}

function jenisLabel(row: Izin): string {
  const direct = (row as any).type_name ?? (row as any).typeName;
  if (direct && typeof direct === 'string' && direct.trim().length > 0) return direct;

  const kind = inferPermitType(row);
  switch (kind) {
    case 'telat':
      return 'Datang Terlambat';
    case 'pulang_awal':
      return 'Pulang Cepat';
    case 'meninggalkan_jam_kerja':
      return 'Meninggalkan Jam Kerja';
    case 'tidak_masuk':
    default:
      return 'Tidak Masuk';
  }
}

function requesterName(row: Izin): string {
  const r: any = row.requester ?? {};
  const byParts = [r.first_name, r.last_name].filter(Boolean).join(' ').trim();
  return byParts || r.full_name || r.name || r.email || r.nip || 'Karyawan';
}

function requesterSub(row: Izin): string {
  const r: any = row.requester ?? {};
  return r.nip || r.id || r.email || '—';
}

function requesterInitial(row: Izin): string {
  const name = requesterName(row);
  return name.trim().charAt(0).toUpperCase() || 'K';
}

function buildPeriodLong(row: Izin) {
  const start = formatDateIDLong(row.start_date);
  const end = formatDateIDLong(row.end_date || row.start_date);
  return start === end ? start : `${start} – ${end}`;
}

function buildPeriodShort(row: Izin) {
  const start = toIDDate(row.start_date);
  const end = toIDDate(row.end_date);
  return start === end ? start : `${start} s/d ${end}`;
}

function buildJam(row: Izin) {
  const jamStart = extractTimeHHmm((row as any).start_time ?? (row as any).startTime ?? '');
  const jamEnd = extractTimeHHmm((row as any).end_time ?? (row as any).endTime ?? '');

  if (!jamStart && !jamEnd) return '—';
  if (jamStart && jamEnd) return `${jamStart} – ${jamEnd}`;
  return jamStart || jamEnd || '—';
}

/* ===================== UI atoms ===================== */
function Chip({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-2xl border border-black/10 bg-white px-3 py-2 shadow-[0_10px_30px_rgba(0,0,0,0.04)]">
      <div className="text-[11px] font-semibold text-black/45">{label}</div>
      <div className="min-w-0 text-[13px] font-semibold [overflow-wrap:anywhere] break-words text-black">
        {value}
      </div>
    </div>
  );
}

/* ===================== Cards (premium) ===================== */
function PremiumCards({ rows }: { rows: Izin[] }) {
  const router = useRouter();

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {rows.map((row) => (
        <Card
          key={row.id}
          className="group overflow-hidden rounded-3xl border border-black/10 bg-white p-0 shadow-[0_14px_40px_rgba(0,0,0,0.06)] transition hover:-translate-y-[1px] hover:shadow-[0_18px_55px_rgba(0,0,0,0.10)]"
        >
          <div className="flex items-center gap-3 border-b border-black/10 bg-black/[0.04] px-4 py-3">
            <div className="flex size-10 items-center justify-center rounded-full bg-black text-sm font-semibold text-white">
              {requesterInitial(row)}
            </div>

            <div className="min-w-0">
              <div className="truncate text-[14px] font-semibold text-black">
                {requesterName(row)}
              </div>
              <div className="truncate text-[11px] font-medium text-black/40">
                {requesterSub(row)}
              </div>
            </div>

            <div className="ml-auto">
              <StatusChip value={row.status} />
            </div>
          </div>

          <div className="space-y-3 p-4">
            <div className="grid grid-cols-2 gap-2">
              <Chip label="Tanggal" value={buildPeriodLong(row)} />
              <Chip label="Jam" value={buildJam(row)} />
              <div className="col-span-2">
                <Chip label="Jenis" value={jenisLabel(row)} />
              </div>
            </div>

            <div className="flex justify-end">
              <Button
                variant="black"
                size="large"
                onClick={() =>
                  router.push(`/absensi/izin/persetujuan/${encodeURIComponent(row.id)}`)
                }
              >
                Detail
              </Button>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}

/* ===================== Table (premium) ===================== */
function PremiumTable({
  rows,
  meta,
  page,
  perPage,
  onChangePage,
}: {
  rows: Izin[];
  meta?: PaginatedMeta;
  page: number;
  perPage: number;
  onChangePage: (n: number) => void;
}) {
  const router = useRouter();
  const total = meta?.total ?? rows.length ?? 0;
  const curPage = meta?.page ?? page;
  const per = meta?.per_page ?? perPage;

  return (
    <Card className="overflow-hidden rounded-3xl border border-black/10 bg-white p-0 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
      <div className="overflow-x-auto">
        <table className="min-w-full border-separate border-spacing-0 text-sm">
          <thead>
            <tr className="bg-black text-xs font-semibold text-white uppercase">
              <th className="border-b border-black/10 px-4 py-3 text-left">No</th>
              <th className="border-b border-black/10 px-4 py-3 text-left">Nama</th>
              <th className="border-b border-black/10 px-4 py-3 text-left">Jenis</th>
              <th className="border-b border-black/10 px-4 py-3 text-left">Tanggal</th>
              <th className="border-b border-black/10 px-4 py-3 text-left">Jam</th>
              <th className="border-b border-black/10 px-4 py-3 text-left">Status</th>
              <th className="border-b border-black/10 px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>

          <tbody>
            {rows.map((row, idx) => {
              const index = (curPage - 1) * per + (idx + 1);

              return (
                <tr
                  key={row.id}
                  className="border-b border-black/5 last:border-0 hover:bg-black/[0.02]"
                >
                  <td className="px-4 py-3 text-xs font-semibold text-black/45">{index}</td>

                  <td className="px-4 py-3">
                    <div className="font-semibold text-black">{requesterName(row)}</div>
                    <div className="text-xs font-medium text-black/45">{requesterSub(row)}</div>
                  </td>

                  <td className="px-4 py-3 font-medium text-black/75">{jenisLabel(row)}</td>
                  <td className="px-4 py-3 font-medium text-black/75">{buildPeriodShort(row)}</td>
                  <td className="px-4 py-3 font-medium text-black/75">{buildJam(row)}</td>

                  <td className="px-4 py-3">
                    <StatusChip value={row.status} />
                  </td>

                  <td className="px-4 py-3">
                    <div className="flex justify-end">
                      <Button
                        variant="outline-general"
                        size="large"
                        onClick={() =>
                          router.push(`/absensi/izin/persetujuan/${encodeURIComponent(row.id)}`)
                        }
                      >
                        Detail
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between border-t border-black/10 px-4 py-3 text-xs font-medium text-black/55">
        <span>
          Halaman {curPage} • Total {total} data
        </span>
        <div className="flex gap-2">
          <Button
            variant="outline-general"
            size="large"
            disabled={!meta?.has_prev}
            onClick={() => onChangePage(curPage - 1)}
          >
            Sebelumnya
          </Button>
          <Button
            variant="outline-general"
            size="large"
            disabled={!meta?.has_next}
            onClick={() => onChangePage(curPage + 1)}
          >
            Berikutnya
          </Button>
        </div>
      </div>
    </Card>
  );
}

/* ===================== Main ===================== */
export default function ManagerSection({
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
}: Props) {
  const router = useRouter();
  const isMobile = useIsMobile(768);

  const [view, setView] = useState<'table' | 'cards'>('table');
  const effectiveView: 'table' | 'cards' = isMobile ? 'cards' : view;

  const total = meta?.total ?? rows.length ?? 0;
  const headerTitle = useMemo(() => 'Persetujuan Izin Bawahan', []);

  if (error) {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <Card className="rounded-3xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800">
          {(error as Error)?.message || 'Terjadi kesalahan saat memuat data izin.'}
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-full space-y-4">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-black">{headerTitle}</h1>
          <p className="text-sm font-medium text-black/50">
            Pengajuan izin yang membutuhkan persetujuanmu sebagai atasan.
          </p>
        </div>

        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center sm:justify-end">
          <Button
            variant="outline-general"
            className="h-10 w-full sm:w-auto"
            onClick={() => router.push(paths.absensi.izin.root)}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Kembali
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
                <TableIcon className="h-4 w-4" />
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

      {/* Filter bar */}
      <Card className="rounded-3xl border border-black/10 bg-white p-3 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-black/70">
            <Clock4 className="h-4 w-4 text-black" />
            <span className="truncate">Pengajuan izin :</span>
            <span className="font-medium text-black">{total}</span>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:justify-end">
            <div className="relative">
              <select
                value={status ?? 'ALL'}
                onChange={(e) =>
                  onChangeStatus(e.target.value === 'ALL' ? undefined : e.target.value)
                }
                className="h-10 w-full appearance-none rounded-2xl border border-black/10 bg-white px-3 pr-9 text-xs font-semibold text-black/70 shadow-sm outline-none focus:ring-2 focus:ring-black/20"
              >
                <option value="ALL">Semua status</option>
                <option value="SUBMITTED">Submitted</option>
                <option value="PENDING">Pending</option>
                <option value="APPROVED">Approved</option>
                <option value="REJECTED">Rejected</option>
              </select>
              <ChevronDown className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-black/40" />
            </div>

            <div className="relative">
              <select
                value={perPage}
                onChange={(e) => onChangePerPage(Number(e.target.value) || 10)}
                className="h-10 w-full appearance-none rounded-2xl border border-black/10 bg-white px-3 pr-9 text-xs font-semibold text-black/70 shadow-sm outline-none focus:ring-2 focus:ring-black/20"
              >
                {[5, 10, 20].map((n) => (
                  <option key={n} value={n}>
                    {n} / halaman
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-black/40" />
            </div>

            <Button
              type="button"
              variant="outline-general"
              className="col-span-2 h-10 sm:col-auto sm:w-auto"
              onClick={() => onChangeSort(sort, order === 'asc' ? 'desc' : 'asc')}
              title="Ubah urutan"
            >
              <Clock4 className="mr-2 h-4 w-4" />
              Urut: {order === 'asc' ? 'Asc' : 'Desc'}
            </Button>
          </div>
        </div>
      </Card>

      {/* List */}
      {loading ? (
        <Card className="rounded-3xl border border-black/10 bg-white py-16 text-center text-sm font-semibold text-black/50 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
          Loading data persetujuan…
        </Card>
      ) : rows.length === 0 ? (
        <Card className="flex items-center gap-2 rounded-3xl border border-black/10 bg-white px-4 py-6 text-sm font-semibold text-black/55 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
          <Info className="h-4 w-4 text-black/35" />
          Belum ada pengajuan izin yang perlu disetujui.
        </Card>
      ) : effectiveView === 'table' ? (
        <PremiumTable
          rows={rows}
          meta={meta}
          page={page}
          perPage={perPage}
          onChangePage={onChangePage}
        />
      ) : (
        <PremiumCards rows={rows} />
      )}
    </div>
  );
}
