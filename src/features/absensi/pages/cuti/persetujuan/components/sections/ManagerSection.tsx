// src/features/absensi/pages/cuti/persetujuan/components/sections/ManagerSection.tsx
'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Clock4, Info, LayoutGrid, Table as TableIcon, ChevronDown } from 'lucide-react';

import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

import type { Leave } from '@/types/leave';
import { leaveTypeLabel, type LeaveTypeCode } from '@/types/leave';
import type { LeaveListResponse } from '@/api/leave';
import { paths } from '@/routes/paths';

type Props = {
  rows: Leave[];
  meta?: LeaveListResponse['meta'];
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
function upper(v?: string | null) {
  return (v || '').toString().toUpperCase();
}

function toDateSafe(v: any): Date | null {
  if (!v) return null;
  if (v instanceof Date && Number.isFinite(+v)) return v;

  // common shapes: { date: '2026-02-12' } etc
  const maybe =
    v?.date ??
    v?.day ??
    v?.leave_date ??
    v?.leaveDate ??
    v?.selected_date ??
    v?.selectedDate ??
    v?.start_date ??
    v?.startDate ??
    v?.value ??
    v;

  if (!maybe) return null;

  const d = new Date(String(maybe));
  if (Number.isNaN(d.getTime())) return null;
  return d;
}

function ymdKey(d: Date) {
  const yy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

function uniqSortDates(list: Date[]) {
  const map = new Map<string, Date>();
  list.forEach((d) => map.set(ymdKey(d), d));
  return Array.from(map.values()).sort((a, b) => +a - +b);
}

function fmtShort(d: Date) {
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yy = d.getFullYear();
  return `${dd}/${mm}/${yy}`;
}

function fmtLong(d: Date) {
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
}

function formatDateList(dates: Date[], mode: 'short' | 'long', max = 3) {
  if (!dates.length) return '—';

  const fmt = mode === 'short' ? fmtShort : fmtLong;

  if (dates.length <= max) return dates.map(fmt).join(', ');

  const head = dates.slice(0, max).map(fmt).join(', ');
  const rest = dates.length - max;
  return `${head} +${rest}`;
}

/**
 * Ambil tanggal-tanggal yang dipilih (multi-date) dari berbagai kemungkinan field API.
 * Fallback ke start_date/end_date kalau memang array tanggal tidak ada.
 */
function resolveSelectedDates(row: any): Date[] {
  const candidates: any[] =
    row?.dates ??
    row?.selected_dates ??
    row?.selectedDates ??
    row?.leave_dates ??
    row?.leaveDates ??
    row?.period_dates ??
    row?.periodDates ??
    row?.date_list ??
    row?.dateList ??
    row?.days_detail ??
    row?.day_details ??
    row?.details ??
    [];

  const arr = Array.isArray(candidates) ? candidates : [];

  const parsed = arr.map(toDateSafe).filter(Boolean) as Date[];
  const uniq = uniqSortDates(parsed);

  if (uniq.length) return uniq;

  // fallback ke range
  const s = toDateSafe(row?.start_date ?? row?.startDate);
  const e = toDateSafe(row?.end_date ?? row?.endDate);

  if (!s && !e) return [];
  if (s && e) return uniqSortDates([s, e]);
  return uniqSortDates([(s || e)!]);
}

function requesterName(row: Leave): string {
  const r: any = (row as any).requester ?? (row as any).user ?? {};
  const byParts = [r.first_name, r.last_name].filter(Boolean).join(' ').trim();
  return byParts || r.full_name || r.name || r.email || r.nip || 'Karyawan';
}

function requesterSub(row: Leave): string {
  const r: any = (row as any).requester ?? (row as any).user ?? {};
  return r.nip || r.id || r.email || '—';
}

function requesterInitial(row: Leave): string {
  const name = requesterName(row);
  return name.trim().charAt(0).toUpperCase() || 'K';
}

function jenisCutiLabel(row: Leave): string {
  const anyRow: any = row as any;

  const direct =
    anyRow.type_name ?? anyRow.typeName ?? anyRow.type?.name ?? anyRow.leave_type?.name;
  if (typeof direct === 'string' && direct.trim().length > 0) return direct;

  const code: any =
    anyRow.type_code ?? anyRow.typeCode ?? anyRow.type?.code ?? anyRow.leave_type?.code;
  if (code) return leaveTypeLabel(code as LeaveTypeCode);

  const kind = upper(anyRow.kind);
  if (kind === 'SICK') return 'Cuti Sakit';
  if (kind === 'OTHER') return 'Cuti Khusus';
  return 'Cuti';
}

function submittedAtLabel(row: Leave) {
  const anyRow: any = row as any;
  const d = toDateSafe(anyRow.created_at ?? anyRow.createdAt);
  return d ? fmtShort(d) : '—';
}

/* ===================== Approval rules ===================== */
function getApprovalByLevel(row: any, level: 'MANAGER' | 'HR') {
  const approvals: any[] = Array.isArray(row?.approvals) ? row.approvals : [];
  return (
    approvals.find(
      (a) =>
        upper(a?.approver_level) === level || upper(a?.level) === level || upper(a?.role) === level
    ) || null
  );
}

function getApprovalStatus(row: any, level: 'MANAGER' | 'HR') {
  const a = getApprovalByLevel(row, level);
  return upper(a?.status);
}

function isApprovalVisibleStatusByLeaveStatus(s?: string | null) {
  const v = upper(s);
  return v === 'SUBMITTED' || v === 'PENDING';
}

function isManagerNeedAction(row: any) {
  const managerStatus = getApprovalStatus(row, 'MANAGER');
  if (!managerStatus) return isApprovalVisibleStatusByLeaveStatus(row?.status);
  return ['SUBMITTED', 'PENDING', 'PENDING_APPROVAL'].includes(managerStatus);
}

function managerDisplayStatus(row: any) {
  // tampilkan status approval manager biar konsisten sama filter
  const ms = getApprovalStatus(row, 'MANAGER');
  return ms || upper(row?.status) || '—';
}

/* ===================== UI bits ===================== */
function statusToPill(v?: string | null) {
  const s = upper(v);
  const map: Record<string, string> = {
    SUBMITTED: 'bg-blue-50 text-blue-700 ring-blue-100',
    PENDING: 'bg-amber-50 text-amber-700 ring-amber-100',
    APPROVED: 'bg-emerald-50 text-emerald-700 ring-emerald-100',
    REJECTED: 'bg-rose-50 text-rose-700 ring-rose-100',
    DONE: 'bg-emerald-50 text-emerald-700 ring-emerald-100',
    CANCELLED: 'bg-gray-100 text-gray-700 ring-gray-200',
  };
  return map[s] ?? 'bg-gray-50 text-gray-700 ring-gray-200';
}

function StatusChip({ value }: { value?: string | null }) {
  const label = upper(value) || '—';
  const cls = statusToPill(value);
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ring-1 ${cls}`}
    >
      <span className="inline-block h-1.5 w-1.5 rounded-full bg-current opacity-100" />
      {label}
    </span>
  );
}

function Chip({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 rounded-2xl border border-black/10 bg-white px-3 py-2 shadow-[0_10px_30px_rgba(0,0,0,0.04)]">
      <div className="text-[11px] font-semibold text-black/45">{label}</div>
      <div className="min-w-0 text-[13px] font-semibold [overflow-wrap:anywhere] break-words text-black">
        {value}
      </div>
    </div>
  );
}

/* ===================== Cards ===================== */
function PremiumCards({ rows }: { rows: Leave[] }) {
  const router = useRouter();

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {rows.map((row) => {
        const dates = resolveSelectedDates(row);
        const periodeLong = formatDateList(dates, 'long', 3);
        const statusLabel = managerDisplayStatus(row);

        return (
          <Card
            key={(row as any).id}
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
                <StatusChip value={statusLabel} />
              </div>
            </div>

            <div className="space-y-3 p-4">
              <div className="grid grid-cols-2 gap-2">
                <Chip label="Diajukan" value={submittedAtLabel(row)} />
                <Chip label="Periode" value={periodeLong} />
                <div className="col-span-2">
                  <Chip label="Jenis Cuti" value={jenisCutiLabel(row)} />
                </div>
              </div>

              {(row as any).note ? (
                <div className="min-w-0 rounded-2xl border border-black/10 bg-black/[0.03] p-3 text-[12px] font-medium text-black/75">
                  <div className="mb-1 text-[11px] font-semibold text-black/45">Catatan</div>
                  <div className="min-w-0 overflow-hidden [overflow-wrap:anywhere] break-words whitespace-pre-wrap">
                    {(row as any).note}
                  </div>
                </div>
              ) : null}

              <div className="flex justify-end">
                <Button
                  variant="black"
                  size="large"
                  onClick={() =>
                    router.push(`/absensi/cuti/persetujuan/${encodeURIComponent((row as any).id)}`)
                  }
                >
                  Detail
                </Button>
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}

/* ===================== Table ===================== */
function PremiumTable({
  rows,
  meta,
  page,
  perPage,
  onChangePage,
}: {
  rows: Leave[];
  meta?: LeaveListResponse['meta'];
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
              <th className="border-b border-black/10 px-4 py-3 text-left">Diajukan</th>
              <th className="border-b border-black/10 px-4 py-3 text-left">Karyawan</th>
              <th className="border-b border-black/10 px-4 py-3 text-left">Jenis Cuti</th>
              <th className="border-b border-black/10 px-4 py-3 text-left">Periode</th>
              <th className="border-b border-black/10 px-4 py-3 text-left">Status</th>
              <th className="border-b border-black/10 px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>

          <tbody>
            {rows.map((row, idx) => {
              const index = (curPage - 1) * per + (idx + 1);
              const dates = resolveSelectedDates(row);
              const periodeShort = formatDateList(dates, 'short', 3);
              const statusLabel = managerDisplayStatus(row);

              return (
                <tr
                  key={(row as any).id}
                  className="border-b border-black/5 last:border-0 hover:bg-black/[0.02]"
                  onClick={() =>
                    router.push(`/absensi/cuti/persetujuan/${encodeURIComponent((row as any).id)}`)
                  }
                >
                  <td className="px-4 py-3 text-xs font-semibold text-black/45">{index}</td>
                  <td className="px-4 py-3 font-medium text-black/75">{submittedAtLabel(row)}</td>

                  <td className="px-4 py-3">
                    <div className="font-semibold text-black">{requesterName(row)}</div>
                    <div className="text-xs font-medium text-black/45">{requesterSub(row)}</div>
                  </td>

                  <td className="px-4 py-3 font-medium text-black/75">{jenisCutiLabel(row)}</td>

                  <td className="px-4 py-3 font-medium text-black/75">
                    <span className="block max-w-[420px] truncate" title={periodeShort}>
                      {periodeShort}
                    </span>
                  </td>

                  <td className="px-4 py-3">
                    <StatusChip value={statusLabel} />
                  </td>

                  <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                    <div className="flex justify-end">
                      <Button
                        variant="outline-general"
                        size="large"
                        onClick={() =>
                          router.push(
                            `/absensi/cuti/persetujuan/${encodeURIComponent((row as any).id)}`
                          )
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
  onRefresh,
}: Props) {
  const router = useRouter();
  const isMobile = useIsMobile(768);

  const [view, setView] = useState<'table' | 'cards'>('table');
  const effectiveView: 'table' | 'cards' = isMobile ? 'cards' : view;

  const headerTitle = useMemo(() => 'Persetujuan Cuti Bawahan', []);

  const normalizedStatus = useMemo(() => {
    const v = upper(status ?? 'ALL');
    return v || 'ALL';
  }, [status]);

  const displayRows = useMemo(() => {
    const list = Array.isArray(rows) ? rows : [];

    if (normalizedStatus === 'ALL') {
      return list.filter((r: any) => isManagerNeedAction(r));
    }

    return list.filter((r: any) => getApprovalStatus(r, 'MANAGER') === normalizedStatus);
  }, [rows, normalizedStatus]);

  const total = displayRows.length;

  const handleChangeStatus = (next?: string) => {
    onChangePage(1);
    onChangeStatus(next);
    onRefresh?.();
  };

  const handleChangePerPage = (n: number) => {
    onChangePage(1);
    onChangePerPage(n);
    onRefresh?.();
  };

  const handleToggleSort = () => {
    onChangePage(1);
    onChangeSort(sort, order === 'asc' ? 'desc' : 'asc');
    onRefresh?.();
  };

  if (error) {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <Card className="rounded-3xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800">
          {(error as Error)?.message || 'Terjadi kesalahan saat memuat data cuti.'}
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
            Pengajuan cuti yang membutuhkan persetujuanmu sebagai atasan.
          </p>
        </div>

        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center sm:justify-end">
          <Button
            variant="outline-general"
            className="h-10 w-full sm:w-auto"
            onClick={() => router.push(paths.absensi.cuti.root)}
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
            <span className="truncate">Pengajuan cuti :</span>
            <span className="font-medium text-black">{total}</span>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:justify-end">
            <div className="relative">
              <select
                value={normalizedStatus}
                onChange={(e) =>
                  handleChangeStatus(e.target.value === 'ALL' ? undefined : e.target.value)
                }
                className="h-10 w-full appearance-none rounded-2xl border border-black/10 bg-white px-3 pr-9 text-xs font-semibold text-black/70 shadow-sm outline-none focus:ring-2 focus:ring-black/20"
              >
                <option value="ALL">Semua status</option>
                <option value="SUBMITTED">Submitted</option>
                <option value="PENDING">Pending</option>
              </select>
              <ChevronDown className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-black/40" />
            </div>

            <div className="relative">
              <select
                value={perPage}
                onChange={(e) => handleChangePerPage(Number(e.target.value) || 10)}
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
              onClick={handleToggleSort}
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
      ) : displayRows.length === 0 ? (
        <Card className="flex items-center gap-2 rounded-3xl border border-black/10 bg-white px-4 py-6 text-sm font-semibold text-black/55 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
          <Info className="h-4 w-4 text-black/35" />
          Belum ada pengajuan cuti yang perlu disetujui.
        </Card>
      ) : effectiveView === 'table' ? (
        <PremiumTable
          rows={displayRows}
          meta={meta}
          page={page}
          perPage={perPage}
          onChangePage={onChangePage}
        />
      ) : (
        <PremiumCards rows={displayRows} />
      )}
    </div>
  );
}
