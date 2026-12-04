// src/features/absensi/pages/cuti/components/dynamic-sections/AdminDynamicSection.tsx
'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  CalendarDays,
  Loader2,
  Paperclip,
  ExternalLink,
  ShieldCheck,
  User2,
  Clock3,
  StickyNote,
  BadgeCheck,
  CheckCircle2,
  XCircle,
  Download,
  FileArchive,
} from 'lucide-react';

import { HRIS_CDN_BASE } from '@/config-global';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { useAlert } from '@/components/providers/alert-dialog-global';
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
} from '@/components/ui/alert-dialog';

import { encodeId } from '@/utils/encode';
import { getLeave, approveLeave, rejectLeave } from '@/api/leave';
import { getUserById } from '@/api/employee';
import type { Leave } from '@/types/leave';

import { PDFDownloadLink } from '@react-pdf/renderer';
import LeavePdfFinal from '@/components/print-out/attendance/leave/LeavePdfFinal';
import { useGetOneLeave } from '@/api/attendance';
import LeaveDetailPreview from '@/components/print-out/attendance/leave/LeaveDetailPreview';

/* ================= Helpers ================= */

function buildAttachmentUrl(raw?: string | null): string | null {
  if (!raw) return null;

  let s = String(raw).trim();
  if (!s) return null;

  const base = String(HRIS_CDN_BASE || '')
    .trim()
    .replace(/\/+$/, '');
  if (!base) return null;

  const bucket = base.split('/').filter(Boolean).pop() || '';

  // ABSOLUTE URL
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

  // RELATIVE PATH
  let path = s.replace(/^\/+/, '').replace(/\/{2,}/g, '/');
  if (bucket) path = path.replace(new RegExp(`^${bucket}/+`), '');

  return `${base}/${path}`;
}

function upper(v?: string | null) {
  return (v || '').toString().toUpperCase();
}

function normRole(v?: any) {
  return upper(String(v ?? '')).replace(/[^A-Z0-9]/g, '');
}

function pad2(n: number) {
  return String(n).padStart(2, '0');
}

/** SAFE parse:
 * - "YYYY-MM-DD" => local date (no timezone shift)
 * - ISO datetime => Date(iso)
 */
function parseISOAny(iso?: string | null): Date | null {
  if (!iso) return null;
  const s = String(iso).trim();
  if (!s) return null;

  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) {
    const y = Number(m[1]);
    const mm = Number(m[2]);
    const d = Number(m[3]);
    const dt = new Date(y, mm - 1, d);
    return Number.isNaN(dt.getTime()) ? null : dt;
  }

  const dt = new Date(s);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

function toYMD(iso?: string | null): string | null {
  const d = parseISOAny(iso);
  if (!d) return null;
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function formatDateIDLong(iso?: string | null) {
  const d = parseISOAny(iso);
  if (!d) return '—';
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
}

function expandRangeYMD(startIso: string, endIso: string): string[] {
  const s = parseISOAny(startIso);
  const e = parseISOAny(endIso);
  if (!s || !e) return [];

  const a = new Date(s.getFullYear(), s.getMonth(), s.getDate());
  const b = new Date(e.getFullYear(), e.getMonth(), e.getDate());

  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return [];
  if (a.getTime() > b.getTime()) return [];

  const out: string[] = [];
  const cur = new Date(a);
  while (cur.getTime() <= b.getTime()) {
    out.push(`${cur.getFullYear()}-${pad2(cur.getMonth() + 1)}-${pad2(cur.getDate())}`);
    cur.setDate(cur.getDate() + 1);
  }
  return out;
}

/** Ambil semua tanggal cuti dari field multi-dates (selang-seling) */
function extractLeaveDates(leave: any): string[] {
  if (!leave) return [];

  const rawArr =
    (Array.isArray(leave?.leave_dates) && leave.leave_dates) ||
    (Array.isArray(leave?.leaveDates) && leave.leaveDates) ||
    (Array.isArray(leave?.selected_dates) && leave.selected_dates) ||
    (Array.isArray(leave?.selectedDates) && leave.selectedDates) ||
    (Array.isArray(leave?.dates) && leave.dates) ||
    (Array.isArray(leave?.date_list) && leave.date_list) ||
    (Array.isArray(leave?.dateList) && leave.dateList) ||
    (Array.isArray(leave?.detail_dates) && leave.detail_dates) ||
    (Array.isArray(leave?.detailDates) && leave.detailDates) ||
    (Array.isArray(leave?.leave_date_details) && leave.leave_date_details) ||
    (Array.isArray(leave?.leaveDateDetails) && leave.leaveDateDetails) ||
    [];

  const out: string[] = [];

  for (const item of rawArr) {
    if (typeof item === 'string') {
      const ymd = toYMD(item);
      if (ymd) out.push(ymd);
      continue;
    }

    if (item && typeof item === 'object') {
      const dStr = item.date ?? item.leave_date ?? item.leaveDate ?? item.value ?? item.day ?? null;

      if (typeof dStr === 'string') {
        const ymd = toYMD(dStr);
        if (ymd) out.push(ymd);
        continue;
      }

      const rs = item.start_date ?? item.startDate ?? null;
      const re = item.end_date ?? item.endDate ?? null;
      if (typeof rs === 'string' && typeof re === 'string') {
        out.push(...expandRangeYMD(rs, re));
      }
    }
  }

  return Array.from(new Set(out)).sort();
}

function formatDatesCompactLong(dates: string[]) {
  if (!dates.length) return '—';

  const groups = new Map<string, { year: number; month: number; days: number[] }>();

  for (const ymd of dates) {
    const m = ymd.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) continue;

    const year = Number(m[1]);
    const month = Number(m[2]);
    const day = Number(m[3]);

    const key = `${year}-${pad2(month)}`;
    const g = groups.get(key) ?? { year, month, days: [] };
    g.days.push(day);
    groups.set(key, g);
  }

  const parts = Array.from(groups.values())
    .sort((a, b) => (a.year !== b.year ? a.year - b.year : a.month - b.month))
    .map((g) => {
      const monthName = new Date(g.year, g.month - 1, 1).toLocaleDateString('id-ID', {
        month: 'long',
      });
      const dayList = Array.from(new Set(g.days))
        .sort((x, y) => x - y)
        .map(String)
        .join(', ');
      return `${dayList} ${monthName} ${g.year}`;
    });

  return parts.join(' • ');
}

function calcDaysInclusive(start?: string | null, end?: string | null): number | null {
  const s = parseISOAny(start);
  const e = parseISOAny(end);
  if (!s || !e) return null;

  const ss = new Date(s.getFullYear(), s.getMonth(), s.getDate()).getTime();
  const ee = new Date(e.getFullYear(), e.getMonth(), e.getDate()).getTime();
  if (Number.isNaN(ss) || Number.isNaN(ee)) return null;

  const diff = Math.floor((ee - ss) / 86400000) + 1;
  if (!Number.isFinite(diff) || diff <= 0) return null;
  return diff;
}

function totalLeaveDays(leave: any): number | null {
  const dates = extractLeaveDates(leave);
  if (dates.length) return dates.length;

  const d =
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

  if (d != null && !Number.isNaN(+d) && +d > 0) return +d;

  const computed = calcDaysInclusive(
    leave?.start_date ?? leave?.startDate,
    leave?.end_date ?? leave?.endDate
  );
  return computed ?? null;
}

function daysLabel(leave: any): string {
  const n = totalLeaveDays(leave);
  if (n == null) return '—';
  return n === 1 ? '1 hari' : `${n} hari`;
}

function leavePeriodLong(leave: any): string {
  const dates = extractLeaveDates(leave);
  if (dates.length) return formatDatesCompactLong(dates);

  const startIso = leave?.start_date ?? leave?.startDate;
  const endIso = leave?.end_date ?? leave?.endDate ?? startIso;

  const a = formatDateIDLong(startIso);
  const b = formatDateIDLong(endIso);
  if (a === '—') return '—';
  return a === b ? a : `${a} – ${b}`;
}

/* ---------- Status pill (Badge) ---------- */

function statusVariant(v?: string | null): any {
  const s = upper(v);
  if (s === 'APPROVED' || s === 'DONE' || s === 'APPROVE') return 'success';
  if (s === 'PENDING' || s === 'PENDING_APPROVAL') return 'pending';
  if (s === 'SUBMITTED') return 'blue';
  if (s === 'REJECTED' || s === 'REJECT') return 'danger';
  if (s === 'CANCELLED' || s === 'CANCELED') return 'grey';
  return 'outline';
}

function StatusPill({ value }: { value?: string | null }) {
  const v = upper(value) || '—';
  return (
    <Badge
      variant={statusVariant(v)}
      size="small"
      className="gap-2 px-3 py-1 text-[11px] font-semibold"
    >
      <span className="inline-block h-1.5 w-1.5 rounded-full bg-current opacity-80" />
      {v}
    </Badge>
  );
}

/* ---------- Approvals (FIX: handle OWNER/DIRECTOR/SUPERVISOR) ---------- */

function approvalLabel(v?: string) {
  const s = upper(v);
  if (s === 'APPROVE' || s === 'APPROVED') return 'APPROVED';
  if (s === 'REJECT' || s === 'REJECTED') return 'REJECTED';
  if (s === 'PENDING' || s === 'PENDING_APPROVAL') return 'PENDING';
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

function toWhenISO(a: any) {
  return (
    a?.decided_at ||
    a?.decidedAt ||
    a?.approved_at ||
    a?.approvedAt ||
    a?.updated_at ||
    a?.updatedAt ||
    a?.created_at ||
    a?.createdAt ||
    a?.action_at ||
    a?.actionAt ||
    null
  );
}

function approvalLevelRaw(a: any): string {
  return (
    a?.approver_level ??
    a?.approverLevel ??
    a?.level ??
    a?.role ??
    a?.approval_level ??
    a?.approvalLevel ??
    a?.role_name ??
    a?.roleName ??
    ''
  );
}

function approvalSeq(a: any): number | null {
  const v =
    a?.sequence ??
    a?.seq ??
    a?.order ??
    a?.step ??
    a?.approval_order ??
    a?.approvalOrder ??
    a?.level_order ??
    a?.levelOrder ??
    null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

const HR_LEVELS = new Set(
  [
    'HR',
    'HC',
    'HUMANCAPITAL',
    'HUMAN_CAPITAL',
    'HCM',
    'HRD',
    'HUMANRESOURCES',
    'HUMANRESOURCE',
  ].map(normRole)
);

const BOSS_LEVELS = new Set(
  [
    'MANAGER',
    'SUPERVISOR',
    'SPV',
    'LEADER',
    'HEAD',
    'DIRECTOR',
    'DIREKTUR',
    'DIREKTURUTAMA',
    'PRESIDENTDIRECTOR',
    'CEO',
    'BOD',
    'OWNER',
  ].map(normRole)
);

function bossTitleFromLevel(norm: string) {
  if (!norm) return 'Atasan';
  if (norm.includes('OWNER')) return 'Atasan (Owner)';
  if (norm.includes('PRESIDENTDIRECTOR') || norm.includes('DIREKTURUTAMA'))
    return 'Atasan (Direktur Utama)';
  if (norm.includes('DIRECTOR') || norm.includes('DIREKTUR')) return 'Atasan (Director)';
  if (norm === 'SUPERVISOR' || norm === 'SPV') return 'Atasan (Supervisor)';
  if (norm === 'MANAGER') return 'Atasan (Manager)';
  if (norm === 'HEAD') return 'Atasan (Head)';
  if (norm === 'LEADER') return 'Atasan (Leader)';
  return 'Atasan';
}

function resolveApprovals(leave: any) {
  const list: any[] = Array.isArray(leave?.approvals) ? leave.approvals : [];

  const enriched = list
    .map((x) => {
      const lvlRaw = approvalLevelRaw(x);
      const lvlNorm = normRole(lvlRaw);
      const seq = approvalSeq(x);
      return { x, lvlRaw, lvlNorm, seq };
    })
    .filter((v) => v.lvlNorm.length > 0);

  const hrCand = enriched
    .filter((v) => HR_LEVELS.has(v.lvlNorm))
    .sort((a, b) => (a.seq ?? 9999) - (b.seq ?? 9999))[0];

  const bossCand = enriched
    .filter((v) => BOSS_LEVELS.has(v.lvlNorm) && !HR_LEVELS.has(v.lvlNorm))
    .sort((a, b) => (a.seq ?? 9999) - (b.seq ?? 9999))[0];

  const boss = bossCand
    ? {
        status: approvalLabel(bossCand.x?.status),
        by: toApproverName(bossCand.x),
        whenIso: toWhenISO(bossCand.x),
        levelNorm: bossCand.lvlNorm,
        levelRaw: bossCand.lvlRaw || bossCand.lvlNorm,
      }
    : null;

  const hr = hrCand
    ? {
        status: approvalLabel(hrCand.x?.status),
        by: toApproverName(hrCand.x),
        whenIso: toWhenISO(hrCand.x),
        levelNorm: hrCand.lvlNorm,
        levelRaw: hrCand.lvlRaw || hrCand.lvlNorm,
      }
    : null;

  return {
    bossTitle: boss ? bossTitleFromLevel(boss.levelNorm) : 'Atasan',
    boss,
    hr,
  };
}

/* ---------- UI atoms ---------- */

function FieldRow({
  icon,
  label,
  value,
  nowrapValue = false,
}: {
  icon?: React.ReactNode;
  label: string;
  value: React.ReactNode;
  nowrapValue?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="inline-flex items-center gap-2 text-[12px] font-semibold text-black/55">
        {icon ? <span className="text-black/40">{icon}</span> : null}
        {label}
      </div>

      <div
        className={[
          'min-w-0 text-right text-[13px] font-semibold text-black',
          nowrapValue ? 'whitespace-nowrap' : 'break-words',
        ].join(' ')}
      >
        {value}
      </div>
    </div>
  );
}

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
        <StatusPill value={status} />
      </div>

      <div className="mt-2 space-y-2">
        <FieldRow label="Disetujui oleh" value={by} />
        <FieldRow label="Tanggal" value={<span className="whitespace-nowrap">{when}</span>} />
      </div>
    </div>
  );
}

function MobileDetailCards({
  leave,
  requester,
  period,
}: {
  leave: any;
  requester: any;
  period: string;
}) {
  const typeName =
    leave?.type?.name ||
    leave?.type_name ||
    leave?.typeName ||
    leave?.leave_type?.name ||
    leave?.leaveTypeName ||
    '—';

  const note = leave?.note || leave?.reason || leave?.description || '—';

  const requesterName =
    `${requester?.first_name ?? ''} ${requester?.last_name ?? ''}`.trim() ||
    requester?.full_name ||
    requester?.name ||
    requester?.nip ||
    requester?.id ||
    '—';

  const requesterNip = requester?.nip ?? requester?.employee_id ?? requester?.id ?? '—';

  const approvalsResolved = resolveApprovals(leave);

  return (
    <div className="space-y-3">
      <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
        <div className="mb-3 flex items-center justify-between">
          <div className="inline-flex items-center gap-2 text-sm font-semibold text-black">
            <span className="inline-flex size-8 items-center justify-center rounded-2xl bg-black">
              <BadgeCheck className="h-4 w-4 text-white" />
            </span>
            Ringkasan
          </div>
          <StatusPill value={leave?.status} />
        </div>

        <div className="space-y-2">
          <FieldRow
            icon={<CalendarDays className="h-4 w-4" />}
            label="Periode"
            value={<span className="break-words">{period}</span>}
          />
          <FieldRow icon={<User2 className="h-4 w-4" />} label="Jenis" value={typeName} />
          <FieldRow
            icon={<Clock3 className="h-4 w-4" />}
            label="Durasi"
            value={daysLabel(leave)}
            nowrapValue
          />
        </div>
      </Card>

      <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
        <div className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-black">
          <span className="inline-flex size-8 items-center justify-center rounded-2xl bg-black">
            <User2 className="h-4 w-4 text-white" />
          </span>
          Info Karyawan
        </div>

        <div className="space-y-2">
          <FieldRow icon={<User2 className="h-4 w-4" />} label="Nama" value={requesterName} />
          <FieldRow label="NIP" value={requesterNip} nowrapValue />
        </div>
      </Card>

      <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
        <div className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-black">
          <span className="inline-flex size-8 items-center justify-center rounded-2xl bg-black">
            <ShieldCheck className="h-4 w-4 text-white" />
          </span>
          Status Persetujuan
        </div>

        <div className="grid gap-3">
          <ApprovalBox title={approvalsResolved.bossTitle} data={approvalsResolved.boss} />
          <ApprovalBox title="Human Capital (HR)" data={approvalsResolved.hr} />
        </div>
      </Card>

      <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
        <div className="mb-2 inline-flex items-center gap-2 text-sm font-semibold text-black">
          <span className="inline-flex size-8 items-center justify-center rounded-2xl bg-black">
            <StickyNote className="h-4 w-4 text-white" />
          </span>
          Keterangan
        </div>
        <div className="rounded-2xl border border-black/10 bg-black/[0.02] p-3 text-[13px] font-medium whitespace-pre-wrap text-black/80">
          {note}
        </div>
      </Card>
    </div>
  );
}

/* ========= Print profile ========= */

/* ================= Component ================= */

type Props = { leaveId: string };

export default function AdminDynamicSection({ leaveId }: Props) {
  const router = useRouter();
  const params = useParams() as { id?: string };
  const alert = useAlert();

  const rawId = (leaveId ?? params?.id ?? '').toString().trim();
  const id = rawId && rawId !== 'undefined' && rawId !== 'null' ? rawId : '';

  // Attendance hook (buat PDF + userByEmployee)
  const { leaveOne, userByEmployee, leaveOneError } = useGetOneLeave(id);

  // Leave API (buat action approve/reject)
  const [data, setData] = useState<Leave | null>(null);
  const [requesterFull, setRequesterFull] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState<'APPROVE' | 'REJECT' | null>(null);
  const [note, setNote] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [approveOpen, setApproveOpen] = useState(false);
  const [approveNote, setApproveNote] = useState('');

  useEffect(() => {
    setMessage(null);
    setActionError(null);
    setNote('');
    setApproveOpen(false);
    setApproveNote('');
  }, [id]);

  useEffect(() => {
    let alive = true;

    if (!id) {
      setErr('Invalid leave ID');
      setLoading(false);
      return;
    }

    (async () => {
      try {
        setLoading(true);
        setErr(null);

        const leave = await getLeave(id);
        if (!alive) return;
        setData(leave);

        const rid = (leave as any)?.requester?.id || (leave as any)?.user?.id;
        if (rid) {
          try {
            const full = await getUserById(rid);
            if (alive) setRequesterFull(full);
          } catch {
            // ignore
          }
        }
      } catch (e) {
        if (!alive) return;
        setErr((e as Error)?.message || 'Gagal memuat detail cuti');
      } finally {
        if (alive) setLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, [id]);

  // viewLeave: prioritaskan leaveOne (biasanya sudah bawa struktur multi-dates terbaru),
  // fallback ke data dari getLeave
  const viewLeave = useMemo(() => (leaveOne as any) ?? (data as any), [leaveOne, data]);

  const requester = useMemo(
    () =>
      (requesterFull ?? (viewLeave as any)?.requester ?? (viewLeave as any)?.user ?? null) as any,
    [requesterFull, viewLeave]
  );

  const requesterName = useMemo(() => {
    const r = requester ?? {};
    return (
      `${r.first_name ?? ''} ${r.last_name ?? ''}`.trim() ||
      r.full_name ||
      r.name ||
      r.email ||
      r.nip ||
      '—'
    );
  }, [requester]);

  // ✅ periode pakai multi-dates selang-seling
  const periodLabel = useMemo(() => leavePeriodLong(viewLeave), [viewLeave]);
  const headerPeriod = useMemo(() => leavePeriodLong(viewLeave), [viewLeave]);

  const reloadDetail = async () => {
    if (!id) return;
    const fresh = await getLeave(String(id));
    setData(fresh);
  };

  const canAct = useMemo(() => {
    const st = ((data as any)?.status || (viewLeave as any)?.status || '').toString().toUpperCase();
    return st === 'SUBMITTED' || st === 'PENDING' || st === 'PENDING_APPROVAL';
  }, [data, viewLeave]);

  const doApprove = async () => {
    if (!id || !canAct || submitting) return;

    try {
      setSubmitting('APPROVE');
      setActionError(null);
      setMessage(null);

      await approveLeave(String(id) as any, (approveNote || undefined) as any);

      alert.success('Pengajuan cuti berhasil disetujui.');
      setApproveOpen(false);
      setApproveNote('');
      await reloadDetail();
      setMessage('Pengajuan cuti berhasil disetujui.');
    } catch (e: any) {
      const msg =
        e?.response?.data?.message ||
        e?.message ||
        'Gagal menyetujui cuti. Coba lagi beberapa saat.';
      alert.error(msg);
      setActionError(msg);
    } finally {
      setSubmitting(null);
    }
  };

  const doReject = async () => {
    if (!id || !canAct || submitting) return;

    try {
      setSubmitting('REJECT');
      setActionError(null);
      setMessage(null);

      await rejectLeave(String(id), note || undefined);

      alert.success('Pengajuan cuti berhasil ditolak.');
      await reloadDetail();
      setMessage('Pengajuan cuti berhasil ditolak.');
    } catch (e: any) {
      const msg =
        e?.response?.data?.message || e?.message || 'Gagal menolak cuti. Coba lagi beberapa saat.';
      alert.error(msg);
      setActionError(msg);
    } finally {
      setSubmitting(null);
    }
  };

  if (!id) {
    return (
      <div className="space-y-4">
        <div className="text-sm font-semibold text-black/60">Parameter ID tidak valid.</div>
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
        <div className="flex items-center gap-2 font-semibold">
          <Loader2 className="h-4 w-4 animate-spin" />
          Memuat detail pengajuan…
        </div>
      </Card>
    );
  }

  if (err || !viewLeave) {
    return (
      <div className="space-y-4">
        <Card className="rounded-3xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-700">
          {err || 'Data tidak ditemukan.'}
        </Card>
        <Button variant="outline-general" onClick={() => router.push('/absensi/cuti')}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Kembali
        </Button>
      </div>
    );
  }

  if (leaveOneError || !leaveOne || !userByEmployee) {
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

  const attachments: any[] = Array.isArray((viewLeave as any).attachments)
    ? (viewLeave as any).attachments
    : [];

  return (
    <>
      <div className="space-y-4 pb-24 md:pb-6" data-hide-on-print-root>
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="space-y-1">
            <Button
              variant="outline-general"
              size="small"
              className="-ml-1 w-fit"
              onClick={() => router.push('/absensi/cuti')}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Kembali
            </Button>

            <h2 className="text-2xl font-semibold tracking-tight text-black md:text-3xl">
              Detail Cuti
            </h2>

            <p className="text-sm font-medium text-black/50">
              {requesterName} • {periodLabel}
            </p>

            {/* MOBILE: Download */}
            {userByEmployee && leaveOne && !leaveOneError && (
              <div className="mt-3 md:hidden">
                <PDFDownloadLink
                  document={<LeavePdfFinal user={userByEmployee} leave={leaveOne} />}
                  fileName={`cuti-${userByEmployee.nip}-${userByEmployee.first_name}${
                    userByEmployee.last_name ? '-' + userByEmployee.last_name : ''
                  }.pdf`}
                >
                  {({ loading }) => (
                    <Button variant="outline-general" disabled={loading} className="h-10 w-full">
                      <Download className="mr-2 h-4 w-4" />
                      {loading ? 'Menyiapkan…' : 'Download PDF'}
                    </Button>
                  )}
                </PDFDownloadLink>
              </div>
            )}
          </div>

          {/* Desktop actions */}
          <div className="hidden items-center justify-end gap-2 md:flex">
            {/* ✅ FIX: jangan /permit, ini cuti */}
            <Button asChild variant="black" className="h-10">
              <a href={`/leave/${encodeId(id)}`} target="_blank" rel="noopener noreferrer">
                <FileArchive className="mr-2 h-4 w-4" />
                Lihat Berkas
              </a>
            </Button>

            {userByEmployee && leaveOne && !leaveOneError && (
              <PDFDownloadLink
                document={<LeavePdfFinal user={userByEmployee} leave={leaveOne} />}
                fileName={`cuti-${userByEmployee.nip}-${userByEmployee.first_name}${
                  userByEmployee.last_name ? '-' + userByEmployee.last_name : ''
                }.pdf`}
              >
                {({ loading }) => (
                  <Button variant="outline-general" disabled={loading} className="h-10">
                    <Download className="mr-2 h-4 w-4" />
                    {loading ? 'Menyiapkan…' : 'Download PDF'}
                  </Button>
                )}
              </PDFDownloadLink>
            )}
          </div>
        </div>

        {/* Desktop Summary */}
        <Card className="hidden rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)] md:block md:p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-base font-semibold text-black md:text-lg">{requesterName}</div>
              <div className="mt-1 flex items-center gap-2 text-sm font-medium text-black/60">
                <CalendarDays className="h-4 w-4 text-black/40" />
                <span className="truncate">{periodLabel}</span>
              </div>
            </div>
            <StatusPill value={(viewLeave as any)?.status} />
          </div>
        </Card>

        {/* Approval */}
        <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)] md:p-5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-black">Approval</p>
              <p className="text-xs font-medium text-black/50">
                Tentukan status pengajuan cuti ini. Aksi tidak dapat dibatalkan setelah dikirim.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {/* APPROVE modal */}
              <AlertDialog open={approveOpen} onOpenChange={setApproveOpen}>
                <AlertDialogTrigger asChild>
                  <Button
                    type="button"
                    size="small"
                    disabled={!canAct || submitting === 'APPROVE'}
                    className="gap-1.5 rounded-full px-4 text-sm shadow-sm"
                    onClick={() => setApproveOpen(true)}
                  >
                    {submitting === 'APPROVE' ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4" />
                    )}
                    Setujui
                  </Button>
                </AlertDialogTrigger>

                <AlertDialogContent className="max-w-xl rounded-2xl border border-slate-100 bg-white px-6 py-5 shadow-xl">
                  <AlertDialogHeader>
                    <AlertDialogTitle className="text-base font-semibold text-slate-900 sm:text-lg">
                      Setujui pengajuan cuti?
                    </AlertDialogTitle>
                    <AlertDialogDescription className="text-sm leading-relaxed text-slate-600">
                      Pengajuan akan diberi status <span className="font-semibold">APPROVED</span>.
                      Catatan persetujuan opsional tapi disarankan untuk dokumentasi.
                    </AlertDialogDescription>
                  </AlertDialogHeader>

                  <div className="mt-3 space-y-1">
                    <div className="text-xs font-medium text-slate-700">
                      Catatan persetujuan{' '}
                      <span className="font-normal text-slate-400">(opsional)</span>
                    </div>
                    <Textarea
                      rows={4}
                      value={approveNote}
                      onChange={(e) => setApproveNote(e.target.value)}
                      placeholder="Contoh: Disetujui, pastikan serah terima pekerjaan sebelum cuti."
                      className="resize-none text-sm"
                    />
                  </div>

                  <AlertDialogFooter className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
                    <AlertDialogCancel asChild>
                      <Button
                        type="button"
                        variant="outline-general"
                        size="small"
                        className="rounded-full px-4 text-sm"
                        disabled={submitting === 'APPROVE'}
                      >
                        Batal
                      </Button>
                    </AlertDialogCancel>

                    <AlertDialogAction asChild>
                      <Button
                        type="button"
                        size="small"
                        disabled={submitting === 'APPROVE'}
                        className="inline-flex items-center gap-1.5 rounded-full bg-black text-white hover:bg-black/90"
                        onClick={doApprove}
                      >
                        {submitting === 'APPROVE' ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <CheckCircle2 className="h-4 w-4" />
                        )}
                        Ya, setujui
                      </Button>
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>

              {/* REJECT modal */}
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    type="button"
                    size="small"
                    variant="outline-general"
                    disabled={!canAct || submitting === 'REJECT'}
                    className="gap-1.5 rounded-full border-rose-300 px-4 text-sm text-rose-600 hover:bg-rose-50"
                  >
                    <XCircle className="h-4 w-4" />
                    Tolak
                  </Button>
                </AlertDialogTrigger>

                <AlertDialogContent className="max-w-xl rounded-2xl border border-slate-100 bg-white px-6 py-5 shadow-xl">
                  <AlertDialogHeader>
                    <AlertDialogTitle className="text-base font-semibold text-slate-900 sm:text-lg">
                      Tolak pengajuan cuti?
                    </AlertDialogTitle>
                    <AlertDialogDescription className="text-sm leading-relaxed text-slate-600">
                      Pengajuan akan diberi status <span className="font-semibold">REJECTED</span>.
                      Alasan penolakan opsional namun disarankan.
                    </AlertDialogDescription>
                  </AlertDialogHeader>

                  <div className="mt-3 space-y-1">
                    <div className="text-xs font-medium text-slate-700">
                      Alasan penolakan{' '}
                      <span className="font-normal text-slate-400">(opsional)</span>
                    </div>
                    <Textarea
                      rows={4}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Contoh: kebutuhan operasional, belum memenuhi syarat, dll."
                      className="resize-none text-sm"
                    />
                  </div>

                  <AlertDialogFooter className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
                    <AlertDialogCancel asChild>
                      <Button
                        type="button"
                        variant="outline-general"
                        size="small"
                        className="rounded-full px-4 text-sm"
                      >
                        Batal
                      </Button>
                    </AlertDialogCancel>

                    <AlertDialogAction asChild>
                      <Button
                        type="button"
                        size="small"
                        disabled={submitting === 'REJECT'}
                        className="inline-flex items-center gap-1.5 rounded-full bg-black text-white hover:bg-black/90"
                        onClick={doReject}
                      >
                        {submitting === 'REJECT' ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <XCircle className="h-4 w-4" />
                        )}
                        Ya, tolak pengajuan
                      </Button>
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>

          {message && (
            <div className="mt-3 flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
              <CheckCircle2 className="h-4 w-4" />
              <span>{message}</span>
            </div>
          )}

          {actionError && (
            <div className="mt-3 flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
              <XCircle className="h-4 w-4" />
              <span>{actionError}</span>
            </div>
          )}

          {!canAct && (
            <p className="mt-3 text-xs font-medium text-black/50">
              Pengajuan ini sudah berstatus{' '}
              <strong className="text-black">{(viewLeave as any)?.status}</strong>, sehingga tidak
              dapat di-approve / reject lagi.
            </p>
          )}
        </Card>

        {/* MOBILE */}
        <div className="md:hidden">
          <MobileDetailCards leave={viewLeave} requester={requester} period={headerPeriod} />
        </div>

        {/* Lampiran */}
        {attachments.length > 0 && (
          <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)] md:p-5">
            <div className="mb-3 flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-black ring-1 ring-black/10">
                <Paperclip className="h-4 w-4 text-white" />
              </div>
              <div>
                <div className="text-sm font-semibold text-black">Lampiran</div>
                <div className="text-xs text-black/55">File pendukung dari pengajuan.</div>
              </div>
            </div>

            <div className="grid gap-2">
              {attachments.map((att: any, idx: number) => {
                const url = buildAttachmentUrl(att.full_url || att.url || att.path || att.filename);
                const title = att.filename || att.original_name || `Lampiran ${idx + 1}`;
                const mime = att.mimetype || att.mime_type || 'File';

                return (
                  <div
                    key={att.id ?? idx}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-black/10 bg-black/[0.02] px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-black">{title}</div>
                      <div className="text-[11px] text-black/50">
                        {mime}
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
        )}

        {/* DESKTOP ONLY: print preview */}
        <Card className="hidden rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)] md:block md:p-5">
          <div className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-black">
            <span className="inline-flex size-8 items-center justify-center rounded-2xl bg-black/[0.06]">
              <ShieldCheck className="h-4 w-4 text-black/70" />
            </span>
            Pratinjau Formulir (untuk cetak)
          </div>

          <LeaveDetailPreview user={userByEmployee} leave={leaveOne} />
        </Card>
      </div>
    </>
  );
}
