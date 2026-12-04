'use client';
import { HRIS_CDN_BASE } from '@/config-global';

import { useParams, useRouter } from 'next/navigation';
import React, { useEffect, useMemo, useState } from 'react';

import Image from 'next/image';
import {
  ArrowLeft,
  CalendarDays,
  Loader2,
  CheckCircle2,
  XCircle,
  Paperclip,
  ExternalLink,
  Clock3,
  User2,
  StickyNote,
  ShieldCheck,
  Building2,
  BriefcaseBusiness,
  IdCard,
  BookMarked,
  FileArchive,
  Download,
} from 'lucide-react';
import { paths } from '@/routes/paths';
import { useGetOnePermit } from '@/api/attendance';
import PermitPdfFinal from '@/components/print-out/attendance/permit/PermitPdfFinal';
import { useAlert } from '@/components/providers/alert-dialog-global';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { PDFDownloadLink } from '@react-pdf/renderer';
import { getUserById } from '@/api/employee';
import { approveIzin, getIzinDetail, rejectIzin } from '@/api/izin';
import type { Izin } from '@/types/izin';
import { encodeId } from '@/utils/encode';
import PermitPreview from '@/components/print-out/attendance/permit/PermitDetailPreview';

import { extractTimeHHmm } from '@/utils/datetime';

/* ================= Helpers ================= */

const SPACES_BASE = HRIS_CDN_BASE;

function buildAttachmentUrl(raw?: string | null): string | null {
  if (!raw) return null;
  if (raw.startsWith('http://') || raw.startsWith('https://')) return raw;
  return `${SPACES_BASE}/${raw.replace(/^\/+/, '')}`;
}

function upper(v?: string | null) {
  return (v || '').toString().toUpperCase();
}

function formatDateIDLong(iso?: string | null) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
}

function timeRangeLabel(start?: string | null, end?: string | null) {
  const s = extractTimeHHmm(start || '');
  const e = extractTimeHHmm(end || '');
  if (!s && !e) return '—';
  if (s && e) return `${s} – ${e}`;
  return s || e || '—';
}

/* ---------- Infer jenis izin ---------- */

type PermitJenis = 'telat' | 'pulang_awal' | 'meninggalkan_jam_kerja' | 'tidak_masuk';

function norm(v?: string | null) {
  return (v || '').toUpperCase().replace(/\s+/g, '_').trim();
}

const GENERIC_CODES = ['PERMIT', 'IZIN', 'REQUEST', 'LEAVE', 'PERMIT_REQUEST'];

function pickFromToken(t: string): PermitJenis | null {
  if (!t) return null;
  if (t.includes('TELAT') || t.includes('LATE') || t.includes('TERLAMBAT')) return 'telat';
  if (t.includes('PULANG') || t.includes('EARLY')) return 'pulang_awal';
  if (t.includes('MENINGGALKAN') || t.includes('DURING_WORK')) return 'meninggalkan_jam_kerja';
  if (t.includes('TIDAK_MASUK') || t.includes('TIDAKMASUK') || t.includes('ABSENT'))
    return 'tidak_masuk';
  return null;
}

function inferPermitType(izin?: Izin | null): PermitJenis {
  if (!izin) return 'tidak_masuk';

  const nameRaw =
    (izin as any).type_name ??
    (izin as any).typeName ??
    (izin as any).type?.name ??
    (izin as any).permit_type?.name;

  const codeRaw =
    (izin as any).type_code ??
    (izin as any).typeCode ??
    (izin as any).type?.code ??
    (izin as any).permit_type?.code ??
    (izin as any).category_code ??
    (izin as any).category?.code ??
    (izin as any).kind ??
    (izin as any).permit_kind ??
    (izin as any).type_info?.code;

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
    (izin as any).start_time ??
    (izin as any).startTime ??
    (izin as any).start_time_local ??
    (izin as any).start ??
    null;

  const end =
    (izin as any).end_time ??
    (izin as any).endTime ??
    (izin as any).end_time_local ??
    (izin as any).end ??
    null;

  if (!start && !end) return 'tidak_masuk';
  if (start && !end) return 'telat';
  if (!start && end) return 'pulang_awal';
  return 'meninggalkan_jam_kerja';
}

function jenisLabel(j: PermitJenis) {
  if (j === 'telat') return 'Datang terlambat';
  if (j === 'pulang_awal') return 'Pulang awal';
  if (j === 'meninggalkan_jam_kerja') return 'Meninggalkan jam kerja';
  return 'Tidak masuk kerja';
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

/* ---------- Approval resolver  ---------- */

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

function normLevel(v: any) {
  return String(v ?? '')
    .toUpperCase()
    .replace(/\s+/g, '_')
    .trim();
}

function getApprovalLevel(a: any) {
  return normLevel(a?.approver_level ?? a?.level ?? a?.role ?? a?.stage ?? a?.approval_level);
}

function isManagerLevel(level: string) {
  // semua yang dianggap “Atasan”
  return (
    level === 'MANAGER' ||
    level.includes('ATASAN') ||
    level.includes('SUPERVISOR') ||
    level.includes('LEADER') ||
    level.includes('HEAD') ||
    level.includes('DIRECTOR') ||
    level.includes('DIREKTUR') ||
    level.includes('OWNER') ||
    level.includes('CEO')
  );
}

function isHrLevel(level: string) {
  return (
    level === 'HR' ||
    level === 'HC' ||
    level.includes('HUMAN_CAPITAL') ||
    level.includes('PERSONALIA')
  );
}

function resolveApprovals(permit: any) {
  const list: any[] = Array.isArray(permit?.approvals) ? permit.approvals : [];

  const manager = list.find((x) => isManagerLevel(getApprovalLevel(x))) || null;

  const hr = list.find((x) => isHrLevel(getApprovalLevel(x))) || null;

  return {
    manager: manager
      ? {
          status: approvalLabel(manager?.status),
          by: toApproverName(manager),
          whenIso: toWhenISO(manager),
        }
      : null,
    hr: hr
      ? {
          status: approvalLabel(hr?.status),
          by: toApproverName(hr),
          whenIso: toWhenISO(hr),
        }
      : null,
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
    <div className="flex min-w-0 items-start justify-between gap-3">
      <div className="inline-flex min-w-0 items-center gap-2 text-[12px] font-semibold text-black/55">
        {icon ? <span className="shrink-0 text-black/40">{icon}</span> : null}
        <span className="min-w-0 truncate">{label}</span>
      </div>

      <div
        className={[
          'min-w-0 flex-1 text-right text-[13px] font-semibold text-black',
          nowrapValue ? 'whitespace-nowrap' : '[overflow-wrap:anywhere] break-words',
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

/* ---------- Mobile detail cards ---------- */

function MobileDetailCards({
  permit,
  requester,
  period,
}: {
  permit: any;
  requester: any;
  period: string;
}) {
  const typeName =
    permit?.type_info?.name ||
    permit?.type_name ||
    permit?.type?.name ||
    permit?.permit_type?.name ||
    permit?.category?.name ||
    permit?.category_name ||
    '—';

  const note = permit?.note || permit?.reason || permit?.description || '—';

  const startTime = permit?.start_time ?? permit?.startTime ?? null;
  const endTime = permit?.end_time ?? permit?.endTime ?? null;

  const requesterName =
    `${requester?.first_name ?? ''} ${requester?.last_name ?? ''}`.trim() ||
    requester?.full_name ||
    requester?.name ||
    requester?.nip ||
    requester?.id ||
    '—';

  const requesterNip = requester?.nip ?? requester?.employee_id ?? requester?.id ?? '—';
  const requesterDivision =
    requester?.department?.name ??
    requester?.division?.name ??
    requester?.division_name ??
    requester?.department_name ??
    requester?.division ??
    '—';

  const requesterBU =
    requester?.company?.name ??
    requester?.business_unit?.name ??
    requester?.business_unit_name ??
    requester?.businessUnit ??
    '—';

  return (
    <div className="space-y-3">
      <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
        <div className="mb-3 flex items-center justify-between">
          <div className="inline-flex items-center gap-2 text-sm font-semibold text-black">
            <span className="inline-flex size-8 items-center justify-center rounded-2xl bg-black">
              <BookMarked className="h-4 w-4 text-white" />
            </span>
            Ringkasan
          </div>
        </div>

        <div className="space-y-2">
          <FieldRow
            icon={<CalendarDays className="h-4 w-4" />}
            label="Periode"
            value={
              <span className="max-w-[220px] text-right leading-5 [overflow-wrap:anywhere] break-words">
                {period}
              </span>
            }
          />
          <FieldRow icon={<User2 className="h-4 w-4" />} label="Jenis" value={typeName} />
          <FieldRow
            icon={<Clock3 className="h-4 w-4" />}
            label="Jam"
            value={timeRangeLabel(startTime, endTime)}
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
          <FieldRow
            icon={<IdCard className="h-4 w-4" />}
            label="NIP"
            value={requesterNip}
            nowrapValue
          />
          <FieldRow
            icon={<BriefcaseBusiness className="h-4 w-4" />}
            label="Divisi"
            value={requesterDivision}
          />
          <FieldRow
            icon={<Building2 className="h-4 w-4" />}
            label="Business Unit"
            value={requesterBU}
          />
        </div>
      </Card>

      <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
        <div className="mb-2 inline-flex items-center gap-2 text-sm font-semibold text-black">
          <span className="inline-flex size-8 items-center justify-center rounded-2xl bg-black">
            <StickyNote className="h-4 w-4 text-white" />
          </span>
          Keterangan / Alasan
        </div>
        <div className="rounded-2xl border border-black/10 bg-black/[0.02] p-3 text-[13px] font-medium [overflow-wrap:anywhere] break-words whitespace-pre-wrap text-black/80">
          {note}
        </div>
      </Card>
    </div>
  );
}

/* ================= Dialog components (LOCAL STATE = NO LAG) ================= */

function ApprovePermitDialog({
  resetKey,
  trigger,
  disabled,
  submitting,
  onConfirm,
}: {
  resetKey: string;
  trigger: React.ReactElement;
  disabled: boolean;
  submitting: boolean;
  onConfirm: (note?: string) => Promise<boolean>;
}) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');

  useEffect(() => {
    setOpen(false);
    setNote('');
  }, [resetKey]);

  return (
    <AlertDialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (v) setNote('');
      }}
    >
      <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>

      <AlertDialogContent className="max-w-xl rounded-2xl border border-slate-100 bg-white px-6 py-5 shadow-xl">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-base font-semibold text-slate-900 sm:text-lg">
            Setujui pengajuan izin?
          </AlertDialogTitle>
          <AlertDialogDescription className="text-sm leading-relaxed text-slate-600">
            Catatan approve <span className="font-semibold">opsional</span>.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="mt-3 space-y-1">
          <div className="text-xs font-medium text-slate-700">
            Catatan approve <span className="font-normal text-slate-400">(opsional)</span>
          </div>
          <Textarea
            rows={4}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Contoh: disetujui karena sudah koordinasi / kebutuhan operasional, dll."
            className="resize-none text-sm"
          />
        </div>

        <AlertDialogFooter className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
          <AlertDialogCancel asChild>
            <Button type="button" variant="outline" size="small" className="rounded-full">
              Batal
            </Button>
          </AlertDialogCancel>

          <Button
            type="button"
            size="small"
            disabled={disabled || submitting}
            className="inline-flex items-center gap-2 rounded-full bg-black text-white hover:bg-black/90"
            onClick={async () => {
              const ok = await onConfirm(note.trim() || undefined);
              if (ok) {
                setOpen(false);
                setNote('');
              }
            }}
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <CheckCircle2 className="h-4 w-4" />
            )}
            Ya, setujui
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function RejectPermitDialog({
  resetKey,
  trigger,
  disabled,
  submitting,
  onConfirm,
}: {
  resetKey: string;
  trigger: React.ReactElement;
  disabled: boolean;
  submitting: boolean;
  onConfirm: (note?: string) => Promise<boolean>;
}) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');

  useEffect(() => {
    setOpen(false);
    setNote('');
  }, [resetKey]);

  return (
    <AlertDialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (v) setNote('');
      }}
    >
      <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>

      <AlertDialogContent className="max-w-xl rounded-2xl border border-slate-100 bg-white px-6 py-5 shadow-xl">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-base font-semibold text-slate-900 sm:text-lg">
            Tolak pengajuan izin?
          </AlertDialogTitle>
          <AlertDialogDescription className="text-sm leading-relaxed text-slate-600">
            Pengajuan akan diberi status <span className="font-semibold">REJECTED</span>. Alasan
            penolakan opsional, tapi sebaiknya diisi.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="mt-3 space-y-1">
          <div className="text-xs font-medium text-slate-700">
            Alasan penolakan <span className="font-normal text-slate-400">(opsional)</span>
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
            <Button type="button" variant="outline" size="small" className="rounded-full">
              Batal
            </Button>
          </AlertDialogCancel>

          <Button
            type="button"
            size="small"
            disabled={disabled || submitting}
            className="inline-flex items-center gap-2 rounded-full bg-black text-white hover:bg-black/90"
            onClick={async () => {
              const ok = await onConfirm(note.trim() || undefined);
              if (ok) {
                setOpen(false);
                setNote('');
              }
            }}
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <XCircle className="h-4 w-4" />
            )}
            Ya, tolak pengajuan
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/* ================= Component ================= */

type Props = { izinId: string };

export default function AdminDynamicSection({ izinId }: Props) {
  const router = useRouter();
  const params = useParams() as { id?: string };
  const alert = useAlert();

  const rawId = (izinId ?? params?.id ?? '').toString().trim();
  const id = rawId && rawId !== 'undefined' && rawId !== 'null' ? rawId : '';

  const [data, setData] = useState<Izin | null>(null);
  const [requesterFull, setRequesterFull] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState<'APPROVE' | 'REJECT' | null>(null);

  const [message, setMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const { permitOne, permitOneError } = useGetOnePermit(id);
  const goBackToList = () => router.push(paths.absensi.izin.root);

  useEffect(() => {
    setMessage(null);
    setActionError(null);
  }, [id]);

  useEffect(() => {
    let alive = true;

    if (!id) {
      setErr('Invalid permit ID');
      setLoading(false);
      return;
    }

    (async () => {
      try {
        setLoading(true);
        setErr(null);

        const res = await getIzinDetail(id);
        if (!alive) return;

        const izin = res.data;
        setData(izin);

        const rid = (izin as any)?.requester?.id;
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
        setErr((e as Error)?.message || 'Gagal memuat detail');
      } finally {
        if (alive) setLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, [id]);

  const headerPeriod = useMemo(() => {
    if (!data) return '—';
    const start = formatDateIDLong((data as any).start_date);
    const end = formatDateIDLong((data as any).end_date || (data as any).start_date);
    return start === end ? start : `${start} – ${end}`;
  }, [data]);

  const permitJenis = useMemo<PermitJenis>(() => inferPermitType(data), [data]);

  const requester = useMemo(() => {
    return (requesterFull ?? (data as any)?.requester ?? null) as any;
  }, [requesterFull, data]);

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

  const requesterNip = useMemo(() => {
    const r = requester ?? {};
    return r.nip ?? r.employee_id ?? r.id ?? '—';
  }, [requester]);

  const requesterAvatar = useMemo(() => {
    const r = requester ?? {};
    return r.photo_url || r.avatar_url || r.avatar || r.profile_photo || undefined;
  }, [requester]);

  const canAct =
    !!data &&
    ['SUBMITTED', 'PENDING', 'PENDING_APPROVAL', 'submitted', 'pending'].includes(
      ((data as any).status || '').toString()
    );

  const reloadDetail = async () => {
    if (!data?.id) return;
    const res = await getIzinDetail(String(data.id));
    setData(res.data);
  };

  // ✅ now accepts note param (no typing state in parent)
  const doApproveWithNote = async (approveNote?: string) => {
    if (!data?.id || !canAct || submitting) return false;

    try {
      setSubmitting('APPROVE');
      setActionError(null);
      setMessage(null);

      await approveIzin(String(data.id), approveNote?.trim() || undefined);

      router.push(paths.absensi.izin.root);
      alert.success('Pengajuan izin berhasil disetujui.');
      setMessage('Pengajuan izin berhasil disetujui.');
      return true;
    } catch (e: any) {
      const msg =
        e?.response?.data?.message ||
        e?.message ||
        'Gagal menyetujui izin. Coba lagi beberapa saat.';
      alert.error(msg);
      setActionError(msg);
      return false;
    } finally {
      setSubmitting(null);
    }
  };

  // ✅ now accepts note param (no typing state in parent)
  const doReject = async (rejectNote?: string) => {
    if (!data?.id || !canAct || submitting) return false;

    try {
      setSubmitting('REJECT');
      setActionError(null);
      setMessage(null);

      await rejectIzin(String(data.id), rejectNote?.trim() || undefined);
      await reloadDetail();

      alert.success('Pengajuan izin berhasil ditolak.');
      setMessage('Pengajuan izin berhasil ditolak.');
      return true;
    } catch (e: any) {
      const msg =
        e?.response?.data?.message || e?.message || 'Gagal menolak izin. Coba lagi beberapa saat.';
      alert.error(msg);
      setActionError(msg);
      return false;
    } finally {
      setSubmitting(null);
    }
  };

  const approvalsResolved = useMemo(() => resolveApprovals(data), [data]);

  if (!id) {
    return (
      <div className="space-y-4">
        <div className="text-sm font-semibold text-black/60">Parameter ID tidak valid.</div>
        <Button variant="outline-general" onClick={goBackToList}>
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

  if (err || !data) {
    return (
      <div className="space-y-4">
        <Card className="rounded-3xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-700">
          {err || 'Data tidak ditemukan.'}
        </Card>
        <Button variant="outline-general" onClick={goBackToList}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Kembali
        </Button>
      </div>
    );
  }

  if (permitOneError || !permitOne) {
    return (
      <div className="space-y-4">
        <div className="rounded-3xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-700">
          Data izin tidak ditemukan.
        </div>
        <Button variant="outline-general" onClick={() => router.push('/absensi/izin')}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Kembali
        </Button>
      </div>
    );
  }

  const izinDate = formatDateIDLong((data as any)?.start_date);
  const izinStatus = (data as any)?.status;

  return (
    <>
      <div className="space-y-4 pb-28 md:pb-6" data-hide-on-print-root>
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="space-y-1">
            <Button
              variant="outline-general"
              size="small"
              className="-ml-1 w-fit"
              onClick={goBackToList}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Kembali
            </Button>

            <h2 className="text-2xl font-semibold tracking-tight text-black md:text-3xl">
              Detail Pengajuan Izin
            </h2>

            <p className="text-sm font-medium text-black/50">
              {requesterName} • {headerPeriod}
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center md:justify-end">
            <Button asChild variant="black" className="hidden h-10 md:inline-flex">
              <a href={`/permit/${encodeId(id)}`} target="_blank" rel="noopener noreferrer">
                <FileArchive className="mr-2 h-4 w-4" />
                Lihat Berkas
              </a>
            </Button>

            <PDFDownloadLink
              document={<PermitPdfFinal permit={permitOne} />}
              fileName={`Izin-${permitOne.requester.nip}-${permitOne.requester.first_name}${permitOne.requester.last_name ? '-' + permitOne.requester.last_name : ''}.pdf`}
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
          </div>
        </div>

        {/* Summary card */}
        <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)] md:p-5">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <div className="h-12 w-12 overflow-hidden rounded-2xl bg-black/[0.06] ring-1 ring-black/10">
                <Image
                  src={requesterAvatar || '/images/avatar.svg'}
                  alt={requesterName}
                  width={48}
                  height={48}
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="min-w-0">
                <div className="truncate text-base font-semibold text-black md:text-lg">
                  {requesterName}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-black/[0.02] px-2.5 py-1 text-[11px] font-semibold text-black/70">
                    <IdCard className="h-3.5 w-3.5 text-black/50" />
                    {requesterNip}
                  </span>
                  <span className="hidden text-sm font-medium text-black md:inline-block">
                    {jenisLabel(permitJenis)}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 md:justify-end">
              <div className="flex items-center gap-2 text-sm text-black/60">
                <CalendarDays className="h-4 w-4 text-black/40" />
                <span className="font-semibold text-black">{izinDate}</span>
              </div>
              <StatusPill value={izinStatus} />
            </div>
          </div>
        </Card>

        {/* MOBILE: detail cards */}
        <div className="md:hidden">
          <MobileDetailCards permit={data} requester={requester} period={headerPeriod} />
        </div>

        {/* Approval card (hidden on mobile) */}
        <Card className="hidden rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)] md:block md:p-5">
          <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
            <div className="space-y-1">
              <div className="text-sm font-semibold text-black">Approval</div>
              <div className="text-xs text-black/55">
                Aksi ini akan mengubah status pengajuan. Pastikan sudah cek detail & lampiran.
              </div>
            </div>

            <div className="hidden flex-wrap gap-2 md:flex">
              <ApprovePermitDialog
                resetKey={id}
                disabled={!canAct}
                submitting={submitting === 'APPROVE'}
                onConfirm={doApproveWithNote}
                trigger={
                  <Button
                    type="button"
                    size="small"
                    disabled={!canAct || submitting === 'APPROVE'}
                    className="h-10 gap-2 rounded-full bg-black px-4 text-sm text-white hover:bg-black/90"
                  >
                    {submitting === 'APPROVE' ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4" />
                    )}
                    Setujui
                  </Button>
                }
              />

              <RejectPermitDialog
                resetKey={id}
                disabled={!canAct}
                submitting={submitting === 'REJECT'}
                onConfirm={doReject}
                trigger={
                  <Button
                    type="button"
                    size="small"
                    variant="outline"
                    disabled={!canAct || submitting === 'REJECT'}
                    className="h-10 gap-2 rounded-full border-rose-200 px-4 text-sm text-rose-600 hover:bg-rose-50"
                  >
                    {submitting === 'REJECT' ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <XCircle className="h-4 w-4" />
                    )}
                    Tolak
                  </Button>
                }
              />
            </div>
          </div>

          {message && (
            <div className="mt-4 flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
              <CheckCircle2 className="h-4 w-4" />
              <span>{message}</span>
            </div>
          )}

          {actionError && (
            <div className="mt-4 flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              <XCircle className="h-4 w-4" />
              <span>{actionError}</span>
            </div>
          )}

          {!canAct && (
            <p className="mt-3 text-xs text-black/50">
              Status saat ini{' '}
              <strong className="text-black">{String((data as any)?.status)}</strong>, sehingga
              tidak dapat di-approve / reject lagi.
            </p>
          )}
        </Card>

        {/* Status Persetujuan */}
        <div className="block">
          <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)] md:p-5">
            <div className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-black">
              <span className="inline-flex size-8 items-center justify-center rounded-2xl bg-black">
                <ShieldCheck className="h-4 w-4 text-white" />
              </span>
              Status Persetujuan
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <ApprovalBox title="Atasan" data={approvalsResolved.manager} />
              <ApprovalBox title="Human Capital (HR)" data={approvalsResolved.hr} />
            </div>
          </Card>
        </div>

        {/* Lampiran */}
        {Array.isArray((data as any).attachments) && (data as any).attachments.length > 0 && (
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
              {(data as any).attachments.map((att: any, idx: number) => {
                const url = buildAttachmentUrl(att.url || att.path || att.filename);
                const title = att.filename || att.original_name || `Lampiran ${idx + 1}`;
                const mime = att.mimetype || att.mime_type || 'File';

                return (
                  <div
                    key={att.id ?? idx}
                    className={[
                      'w-full min-w-0 overflow-hidden',
                      'rounded-2xl border border-black/10 bg-black/[0.02] p-3',
                      'flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between',
                    ].join(' ')}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold text-black" title={title}>
                        {title}
                      </div>
                      <div className="mt-0.5 text-[11px] text-black/50">
                        {mime}
                        {typeof att.size === 'number'
                          ? ` • ${(att.size / 1024).toFixed(1)} KB`
                          : null}
                      </div>
                    </div>

                    {url && (
                      <Button
                        asChild
                        size="small"
                        variant="outline-general"
                        className={[
                          'h-9 shrink-0 rounded-full',
                          'w-full',
                          'sm:w-auto sm:px-4',
                        ].join(' ')}
                      >
                        <a
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex w-full items-center justify-center gap-2 sm:w-auto"
                        >
                          Lihat
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>
        )}

        {/* DESKTOP ONLY: print preview */}
        <Card className="hidden rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)] md:block md:p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 text-sm font-semibold text-black">
              <span className="inline-flex size-8 items-center justify-center rounded-2xl bg-black/[0.06]">
                <ShieldCheck className="h-4 w-4 text-black/70" />
              </span>
              Pratinjau Formulir (untuk cetak)
            </div>
          </div>

          <PermitPreview permit={permitOne} />
        </Card>
      </div>

      {/* Mobile bottom action bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-black/10 bg-white/90 backdrop-blur md:hidden">
        <div className="mx-auto flex max-w-screen-sm items-center gap-2 px-4 py-3">
          <ApprovePermitDialog
            resetKey={id}
            disabled={!canAct}
            submitting={submitting === 'APPROVE'}
            onConfirm={doApproveWithNote}
            trigger={
              <Button
                type="button"
                disabled={!canAct || submitting === 'APPROVE'}
                className="h-11 flex-1 gap-2 rounded-2xl bg-black text-white hover:bg-black/90"
              >
                {submitting === 'APPROVE' ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                Setujui
              </Button>
            }
          />

          <RejectPermitDialog
            resetKey={id}
            disabled={!canAct}
            submitting={submitting === 'REJECT'}
            onConfirm={doReject}
            trigger={
              <Button
                type="button"
                variant="outline"
                disabled={!canAct || submitting === 'REJECT'}
                className="h-11 flex-1 gap-2 rounded-2xl border-rose-200 text-rose-600 hover:bg-rose-50"
              >
                {submitting === 'REJECT' ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <XCircle className="h-4 w-4" />
                )}
                Tolak
              </Button>
            }
          />
        </div>
      </div>
    </>
  );
}
