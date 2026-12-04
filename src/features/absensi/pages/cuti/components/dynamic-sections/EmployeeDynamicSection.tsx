// ui-hris/src/features/absensi/pages/cuti/components/dynamic-sections/EmployeeDynamicSection.tsx
'use client';

import React, { useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  CalendarDays,
  Paperclip,
  ExternalLink,
  Loader2,
  FileArchive,
  Clock3,
  User2,
  StickyNote,
  ShieldCheck,
  Download,
} from 'lucide-react';

import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { HRIS_CDN_BASE } from '@/config-global';
import { useGetOneLeave } from '@/api/attendance';
import { encodeId } from '@/utils/encode';
import LeaveDetailPreview from '@/components/print-out/attendance/leave/LeaveDetailPreview';
import { PDFDownloadLink } from '@react-pdf/renderer';
import LeavePdfFinal from '@/components/print-out/attendance/leave/LeavePdfFinal';

/* ================= Helpers ================= */

function pad2(n: number) {
  return String(n).padStart(2, '0');
}

function parseAnyDate(v?: any): Date | null {
  if (!v) return null;
  if (v instanceof Date && !Number.isNaN(v.getTime())) return v;

  const s = String(v).trim();
  if (!s) return null;

  // YYYY-MM-DD
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) {
    const dt = new Date(+m[1], +m[2] - 1, +m[3]);
    return Number.isNaN(dt.getTime()) ? null : dt;
  }

  // YYYY-MM-DD HH:mm:ss OR YYYY-MM-DDTHH:mm:ss
  m = s.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/);
  if (m) {
    const dt = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0));
    return Number.isNaN(dt.getTime()) ? null : dt;
  }

  const dt = new Date(s);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

function toYMD(v?: any): string | null {
  const d = parseAnyDate(v);
  if (!d) return null;
  const dt = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`;
}

function formatDateIDLong(v?: any) {
  const d = parseAnyDate(v);
  if (!d) return '—';
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function calcDaysInclusive(start?: any, end?: any): number | null {
  const a = parseAnyDate(start);
  const b = parseAnyDate(end);
  if (!a || !b) return null;

  const aa = new Date(a.getFullYear(), a.getMonth(), a.getDate()).getTime();
  const bb = new Date(b.getFullYear(), b.getMonth(), b.getDate()).getTime();

  const diff = Math.floor((bb - aa) / 86400000) + 1;
  if (!Number.isFinite(diff) || diff <= 0) return null;
  return diff;
}

function extractLeaveDates(leave: any): string[] {
  const pools: any[] = [];

  const arrCandidates = [
    leave?.dates,
    leave?.date_list,
    leave?.dateList,
    leave?.selected_dates,
    leave?.selectedDates,
    leave?.leave_dates,
    leave?.leaveDates,
    leave?.multiple_dates,
    leave?.multipleDates,
    leave?.request_dates,
    leave?.requestDates,
    leave?.detail_dates,
    leave?.detailDates,
    leave?.details,
    leave?.detail,
    leave?.items,
    leave?.lines,
    leave?.leave_items,
    leave?.leaveItems,
  ];

  for (const a of arrCandidates) {
    if (Array.isArray(a)) pools.push(...a);
  }

  const out: string[] = [];
  for (const it of pools) {
    let raw: any = it;

    if (it && typeof it === 'object' && !Array.isArray(it)) {
      raw =
        it.date ??
        it.day ??
        it.leave_date ??
        it.leaveDate ??
        it.tanggal ??
        it.value ??
        it.start_date ??
        it.startDate ??
        it.from_date ??
        it.fromDate;
    }

    const ymd = toYMD(raw);
    if (ymd) out.push(ymd);
  }

  const uniq = Array.from(new Set(out));
  uniq.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  return uniq;
}

function getStartEnd(leave: any) {
  const start =
    leave?.start_date ??
    leave?.startDate ??
    leave?.from_date ??
    leave?.fromDate ??
    leave?.date_from ??
    leave?.dateFrom ??
    leave?.start ??
    leave?.start_at ??
    leave?.startAt ??
    leave?.tanggal_mulai;

  const end =
    leave?.end_date ??
    leave?.endDate ??
    leave?.to_date ??
    leave?.toDate ??
    leave?.date_to ??
    leave?.dateTo ??
    leave?.end ??
    leave?.end_at ??
    leave?.endAt ??
    leave?.tanggal_selesai ??
    start;

  return { start, end };
}

function buildPeriodLabel(leave: any): string {
  const dates = extractLeaveDates(leave);

  if (dates.length > 0) {
    const ds = dates
      .map((ymd) => {
        const d = parseAnyDate(ymd);
        if (!d) return null;
        const dt = new Date(d.getFullYear(), d.getMonth(), d.getDate());
        return { ymd, dt, day: dt.getDate(), month: dt.getMonth(), year: dt.getFullYear() };
      })
      .filter(Boolean) as Array<{
      ymd: string;
      dt: Date;
      day: number;
      month: number;
      year: number;
    }>;

    if (ds.length === 0) return '—';

    ds.sort((a, b) => a.dt.getTime() - b.dt.getTime());
    const first = ds[0];
    const last = ds[ds.length - 1];

    const sameMonth = ds.every((x) => x.month === first.month && x.year === first.year);
    if (sameMonth && ds.length <= 12) {
      const monthName = first.dt.toLocaleDateString('id-ID', { month: 'long' });
      const days = ds.map((x) => x.day).join(', ');
      return `${days} ${monthName} ${first.year}`;
    }

    if (ds.length <= 6) return ds.map((x) => formatDateIDLong(x.ymd)).join(', ');
    return `${formatDateIDLong(first.ymd)} – ${formatDateIDLong(last.ymd)}`;
  }

  const { start, end } = getStartEnd(leave);
  const s = formatDateIDLong(start);
  const e = formatDateIDLong(end);

  if (s === '—' && e === '—') return '—';
  if (s !== '—' && (e === '—' || s === e)) return s;
  return `${s} – ${e}`;
}

function computeDurationDays(leave: any): number | null {
  const dates = extractLeaveDates(leave);
  if (dates.length > 0) return dates.length;

  const direct =
    leave?.days ??
    leave?.total_days ??
    leave?.totalDays ??
    leave?.total_day ??
    leave?.totalDay ??
    leave?.duration ??
    leave?.leave_days ??
    leave?.leaveDays ??
    leave?.jumlah_hari ??
    null;

  if (direct != null && !Number.isNaN(+direct) && +direct > 0) return +direct;

  const { start, end } = getStartEnd(leave);
  return calcDaysInclusive(start, end);
}

function buildAttachmentUrl(raw?: string | null): string | null {
  if (!raw) return null;

  let s = String(raw).trim();
  if (!s) return null;

  const base = String(HRIS_CDN_BASE || '')
    .trim()
    .replace(/\/+$/, '');
  if (!base) return null;

  const bucket = base.split('/').filter(Boolean).pop() || '';

  if (/^https?:\/\//i.test(s)) {
    try {
      const u = new URL(s);
      let p = u.pathname.replace(/\/{2,}/g, '/');
      if (bucket) p = p.replace(new RegExp(`^/${bucket}/${bucket}/`), `/${bucket}/`);
      u.pathname = p;
      return u.toString();
    } catch {
      s = s.replace(/\/{2,}/g, '/');
      if (bucket) s = s.replace(new RegExp(`/${bucket}/${bucket}/`), `/${bucket}/`);
      return s;
    }
  }

  let path = s.replace(/^\/+/, '').replace(/\/{2,}/g, '/');
  if (bucket) path = path.replace(new RegExp(`^${bucket}/+`), '');

  return `${base}/${path}`;
}

function upper(v?: string | null) {
  return (v || '').toString().toUpperCase();
}

function statusToBadgeVariant(v?: string) {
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

function StatusBadge({ value }: { value?: string }) {
  const label = upper(value) || '—';
  return (
    <Badge variant={statusToBadgeVariant(value) as any} size="small">
      <span className="inline-block h-1.5 w-1.5 rounded-full bg-current opacity-100" />
      {label}
    </Badge>
  );
}

function FieldRow({
  icon,
  label,
  value,
  nowrapValue = false,
  stackOnMobile = false,
}: {
  icon?: React.ReactNode;
  label: string;
  value: React.ReactNode;
  nowrapValue?: boolean;
  stackOnMobile?: boolean;
}) {
  return (
    <div
      className={[
        'min-w-0',
        stackOnMobile
          ? 'flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-3'
          : 'flex items-start justify-between gap-3',
      ].join(' ')}
    >
      <div className="inline-flex min-w-0 items-center gap-2 text-[12px] font-semibold text-black/55">
        {icon ? <span className="shrink-0 text-black/40">{icon}</span> : null}
        <span className="min-w-0">{label}</span>
      </div>

      <div
        className={[
          'min-w-0 text-right text-[13px] font-semibold text-black',
          stackOnMobile ? 'text-left sm:text-right' : '',
          nowrapValue ? 'whitespace-nowrap' : 'break-words',
        ].join(' ')}
      >
        {value}
      </div>
    </div>
  );
}

/* ================= Approval helpers (FIX OWNER/SUPERVISOR/DIRECTOR) ================= */

type CanonicalLevel = 'SUPERVISOR' | 'MANAGER' | 'DIRECTOR' | 'OWNER' | 'HR';

function normalizeLevel(v: any): CanonicalLevel | null {
  const raw = upper(v)
    .replace(/[\s_-]+/g, '')
    .trim();

  if (!raw) return null;

  // HR / HC
  if (raw === 'HC' || raw.includes('HUMANCAPITAL') || raw.includes('HR')) return 'HR';

  // OWNER / CEO / Direktur Utama
  if (
    raw.includes('OWNER') ||
    raw.includes('CEO') ||
    raw.includes('DIREKTURUTAMA') ||
    raw.includes('PRESIDENT')
  )
    return 'OWNER';

  // DIRECTOR
  if (raw.includes('DIRECTOR') || raw.includes('DIREKTUR')) return 'DIRECTOR';

  // MANAGER
  if (raw.includes('MANAGER') || raw.includes('MGR')) return 'MANAGER';

  // SUPERVISOR
  if (raw.includes('SUPERVISOR') || raw.includes('SPV')) return 'SUPERVISOR';

  return null;
}

function approvalLabel(v?: string) {
  const s = upper(v);
  if (s === 'APPROVE' || s === 'APPROVED') return 'APPROVED';
  if (s === 'REJECT' || s === 'REJECTED') return 'REJECTED';
  if (s === 'PENDING') return 'PENDING';
  if (s === 'SUBMITTED') return 'SUBMITTED';
  return s || '—';
}

function toApproverName(a: any) {
  const ap = a?.approver || a?.approved_by || a?.user || a?.employee || a;
  const fn = ap?.first_name || ap?.firstName || '';
  const ln = ap?.last_name || ap?.lastName || '';
  const full = `${fn} ${ln}`.trim();
  return full || ap?.full_name || ap?.name || ap?.nip || ap?.id || '—';
}

function toWhenISO(a: any): string | null {
  const candidates = [
    a?.action_at,
    a?.actionAt,
    a?.action_time,
    a?.actionTime,
    a?.acted_at,
    a?.actedAt,
    a?.processed_at,
    a?.processedAt,
    a?.decided_at,
    a?.decidedAt,
    a?.approved_at,
    a?.approvedAt,
    a?.approved_time,
    a?.approvedTime,
    a?.updated_at,
    a?.updatedAt,
    a?.created_at,
    a?.createdAt,
  ].filter(Boolean);

  const first = candidates[0] ?? null;
  if (!first) return null;

  const d = parseAnyDate(first);
  if (!d) return null;

  return String(first);
}

function statusScore(st: string) {
  // decisive first
  if (st === 'APPROVED') return 4;
  if (st === 'REJECTED') return 3;
  if (st === 'PENDING') return 2;
  if (st === 'SUBMITTED') return 1;
  return 0;
}

function pickBestApproval(items: any[]) {
  if (!items.length) return null;

  const scored = items
    .map((x) => {
      const st = approvalLabel(x?.status);
      const tsRaw = toWhenISO(x);
      const ts = tsRaw ? (parseAnyDate(tsRaw)?.getTime() ?? 0) : 0;
      return { x, score: statusScore(st), ts };
    })
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return b.ts - a.ts; // latest
    });

  return scored[0]?.x ?? items[0];
}

function resolveApprovals(leave: any) {
  const list: any[] = Array.isArray(leave?.approvals) ? leave.approvals : [];

  const bucket: Record<CanonicalLevel, any[]> = {
    SUPERVISOR: [],
    MANAGER: [],
    DIRECTOR: [],
    OWNER: [],
    HR: [],
  };

  for (const a of list) {
    const lvRaw = a?.approver_level ?? a?.level ?? a?.role ?? a?.approval_level ?? a?.approvalLevel;
    const lv = normalizeLevel(lvRaw);
    if (lv) bucket[lv].push(a);
  }

  const make = (role: CanonicalLevel, title: string) => {
    const best = pickBestApproval(bucket[role]);
    if (!best) return null;
    return {
      role,
      title,
      status: approvalLabel(best?.status),
      by: toApproverName(best),
      whenIso: toWhenISO(best),
    };
  };

  const steps = [
    make('SUPERVISOR', 'Atasan (Supervisor)'),
    make('MANAGER', 'Atasan (Manager)'),
    make('DIRECTOR', 'Atasan (Director)'),
    make('OWNER', 'Atasan (Owner)'),
    make('HR', 'Human Capital (HR)'),
  ].filter(Boolean) as Array<{
    role: CanonicalLevel;
    title: string;
    status: string;
    by: string;
    whenIso: string | null;
  }>;

  return steps;
}

/* ================= Mobile detail cards ================= */

function ApprovalBox({
  title,
  data,
}: {
  title: string;
  data: { status: string; by: string; whenIso: string | null } | null;
}) {
  const status = data?.status || '—';
  const by = data?.by || '—';
  const when = data?.whenIso ? formatDateIDLong(data.whenIso) : '—';

  return (
    <div className="rounded-2xl border border-black/10 bg-black/[0.02] p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="text-[12px] font-semibold text-black/60">{title}</div>
        <div className="shrink-0">
          <StatusBadge value={status} />
        </div>
      </div>

      <div className="mt-2 space-y-2">
        <FieldRow label="Disetujui oleh" value={by} />
        <FieldRow label="Tanggal" value={<span className="whitespace-nowrap">{when}</span>} />
      </div>
    </div>
  );
}

function MobileDetailCards({ leave, period }: { leave: any; period: string }) {
  const steps = resolveApprovals(leave);

  const typeName =
    leave?.type?.name ||
    leave?.type_name ||
    leave?.typeName ||
    leave?.leave_type?.name ||
    leave?.leaveTypeName ||
    '—';

  const note = leave?.note || leave?.reason || leave?.description || '—';

  const dur = computeDurationDays(leave);
  const durLabel = dur != null ? (dur === 1 ? '1 hari' : `${dur} hari`) : '—';

  return (
    <div className="space-y-3">
      <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
        <div className="mb-3 flex min-w-0 items-center justify-between gap-2">
          <div className="inline-flex min-w-0 items-center gap-2 text-sm font-semibold text-black">
            <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-2xl bg-black/[0.06]">
              <ShieldCheck className="h-4 w-4 text-black/70" />
            </span>
            <span className="truncate">Ringkasan</span>
          </div>

          <div className="shrink-0">
            <StatusBadge value={leave?.status} />
          </div>
        </div>

        <div className="space-y-2">
          <FieldRow
            icon={<CalendarDays className="h-4 w-4" />}
            label="Periode"
            value={<span className="break-words">{period}</span>}
            stackOnMobile
          />
          <FieldRow icon={<User2 className="h-4 w-4" />} label="Jenis" value={typeName} />
          <FieldRow
            icon={<Clock3 className="h-4 w-4" />}
            label="Durasi"
            value={durLabel}
            nowrapValue
          />
        </div>
      </Card>

      <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
        <div className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-black">
          <span className="inline-flex size-8 items-center justify-center rounded-2xl bg-black/[0.06]">
            <ShieldCheck className="h-4 w-4 text-black/70" />
          </span>
          Status Persetujuan
        </div>

        <div className="space-y-3">
          {steps.length ? (
            steps.map((s) => (
              <ApprovalBox
                key={s.role}
                title={s.title}
                data={{ status: s.status, by: s.by, whenIso: s.whenIso }}
              />
            ))
          ) : (
            <div className="rounded-2xl border border-black/10 bg-black/[0.02] p-3 text-[12px] font-semibold text-black/60">
              Tidak ada data approvals dari backend.
            </div>
          )}
        </div>
      </Card>

      <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
        <div className="mb-2 inline-flex items-center gap-2 text-sm font-semibold text-black">
          <span className="inline-flex size-8 items-center justify-center rounded-2xl bg-black/[0.06]">
            <StickyNote className="h-4 w-4 text-black/70" />
          </span>
          Keterangan
        </div>

        <div
          className={[
            'w-full min-w-0 overflow-hidden',
            'rounded-2xl border border-black/10 bg-black/[0.02] p-3',
            'text-[13px] font-medium text-black/80',
            '[overflow-wrap:anywhere] break-words whitespace-pre-wrap',
          ].join(' ')}
        >
          {note}
        </div>
      </Card>
    </div>
  );
}

/* ================= Component ================= */

type Props = { leaveId: string };

export default function EmployeeDynamicSection({ leaveId }: Props) {
  const router = useRouter();
  const params = useParams() as { id?: string };

  const rawId = (leaveId ?? params?.id ?? '').toString().trim();
  const id = rawId && rawId !== 'undefined' && rawId !== 'null' ? rawId : '';

  const {
    leaveOne: data,
    userByEmployee: requester,
    leaveOneLoading: loading,
    leaveOneError,
  } = useGetOneLeave(id);

  const headerPeriod = useMemo(() => {
    if (!data) return '—';
    return buildPeriodLabel(data);
  }, [data]);

  if (!id) {
    return (
      <div className="space-y-4">
        <div className="text-sm text-gray-500">Parameter ID tidak valid.</div>
        <Button variant="outline-general" onClick={() => router.push('/absensi/cuti')}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Kembali
        </Button>
      </div>
    );
  }

  if (loading) {
    return (
      <Card className="rounded-3xl border border-black/10 bg-white p-6 text-sm text-black/60 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
        <div className="flex items-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin" />
          Memuat detail cuti…
        </div>
      </Card>
    );
  }

  if (leaveOneError || !data || !requester) {
    return (
      <div className="space-y-4">
        <Card className="rounded-3xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-700">
          Data tidak ditemukan.
        </Card>
        <Button variant="outline-general" onClick={router.back}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Kembali
        </Button>
      </div>
    );
  }

  const attachments: any[] = Array.isArray((data as any).attachments)
    ? (data as any).attachments
    : [];

  return (
    <div className="space-y-4 pb-24">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-2xl font-semibold tracking-tight text-black">Detail Pengajuan Cuti</h2>

        <Button variant="outline-general" onClick={() => router.push('/absensi/cuti')}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Kembali
        </Button>
      </div>

      <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-2 text-sm font-medium text-black/70">
            <CalendarDays className="h-5 w-5 text-black/40" />
            <span className="text-black/50">Periode</span>
            <span className="font-semibold whitespace-nowrap text-black">{headerPeriod}</span>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
            {/* ✅ FIX: ini cuti, jangan permit */}
            <Button asChild variant="black" className="hidden sm:inline-flex">
              <a href={`/leave/${encodeId(id)}`} target="_blank" rel="noopener noreferrer">
                <FileArchive className="mr-2 h-4 w-4" />
                Lihat Berkas
              </a>
            </Button>

            {requester && (
              <PDFDownloadLink
                document={<LeavePdfFinal user={requester} leave={data} />}
                fileName={`cuti-${requester.nip}-${requester.first_name}${
                  requester.last_name ? '-' + requester.last_name : ''
                }.pdf`}
              >
                {({ loading }) => (
                  <Button
                    variant="outline-general"
                    disabled={loading}
                    className="h-10 w-full sm:w-auto"
                  >
                    <Download className="mr-2 h-4 w-4" />
                    {loading ? 'Menyiapkan…' : 'Download PDF'}
                  </Button>
                )}
              </PDFDownloadLink>
            )}
          </div>
        </div>
      </Card>

      {attachments.length > 0 ? (
        <Card className="space-y-3 rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)] sm:p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-black">
            <Paperclip className="h-4 w-4" />
            Lampiran Cuti
          </div>

          <div className="space-y-2">
            {attachments.map((att: any, idx: number) => {
              const url = buildAttachmentUrl(att.full_url || att.url || att.path || att.filename);

              return (
                <div
                  key={att.id ?? idx}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-black/10 bg-black/[0.02] px-3 py-2"
                >
                  <div className="min-w-0">
                    <div className="truncate text-[13px] font-semibold text-black">
                      {att.filename || att.original_name || `Lampiran ${idx + 1}`}
                    </div>
                    <div className="mt-0.5 text-[11px] font-medium text-black/45">
                      {att.mimetype || att.mime_type || 'File'}
                      {typeof att.size === 'number'
                        ? ` • ${(att.size / 1024).toFixed(1)} KB`
                        : null}
                    </div>
                  </div>

                  {url ? (
                    <Button
                      asChild
                      size="small"
                      variant="outline-general"
                      className="shrink-0 rounded-full px-3 text-xs"
                    >
                      <a href={url} target="_blank" rel="noopener noreferrer">
                        Lihat
                        <ExternalLink className="ml-1 h-3.5 w-3.5" />
                      </a>
                    </Button>
                  ) : null}
                </div>
              );
            })}
          </div>
        </Card>
      ) : null}

      <div className="md:hidden">
        <MobileDetailCards leave={data} period={headerPeriod} />
      </div>

      <Card className="hidden rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)] md:block">
        <div className="mb-2 text-sm font-semibold text-black">Form Cuti (untuk cetak)</div>
        <LeaveDetailPreview user={requester} leave={data} />
      </Card>
    </div>
  );
}
