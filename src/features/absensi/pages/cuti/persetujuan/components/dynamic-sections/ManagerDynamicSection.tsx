'use client';

import React, { useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  XCircle,
  FileArchive,
  Loader2,
  Paperclip,
  ExternalLink,
  User2,
  StickyNote,
  ShieldCheck,
  Building2,
  BriefcaseBusiness,
  Download,
} from 'lucide-react';

import { useAlert } from '@/components/providers/alert-dialog-global';
import { paths } from '@/routes/paths';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';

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

import { HRIS_CDN_BASE } from '@/config-global';
import { encodeId } from '@/utils/encode';
import { approveLeave, rejectLeave } from '@/api/leave';
import { useGetOneLeave } from '@/api/attendance';

import { PDFDownloadLink } from '@react-pdf/renderer';
import LeavePdfFinal from '@/components/print-out/attendance/leave/LeavePdfFinal';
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

function formatDateIDLong(iso?: string | null) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
}

function fmtLongFromDate(d: Date) {
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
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

function toDateSafe(v: any): Date | null {
  if (!v) return null;
  if (v instanceof Date && Number.isFinite(+v)) return v;

  // support: { date: '2026-02-11' }, { day: '...' }, { leave_date: '...' }, etc
  const maybe =
    v?.date ??
    v?.day ??
    v?.leave_date ??
    v?.leaveDate ??
    v?.selected_date ??
    v?.selectedDate ??
    v?.value ??
    v;

  if (!maybe) return null;

  const d = new Date(String(maybe));
  if (Number.isNaN(d.getTime())) return null;
  return d;
}

/**
 * Ambil multi-date dari berbagai kemungkinan field API.
 * Fallback ke start_date/end_date bila array tanggal tidak ada.
 */
function resolveSelectedDates(leave: any): Date[] {
  const candidates: any =
    leave?.dates ??
    leave?.selected_dates ??
    leave?.selectedDates ??
    leave?.leave_dates ??
    leave?.leaveDates ??
    leave?.period_dates ??
    leave?.periodDates ??
    leave?.date_list ??
    leave?.dateList ??
    leave?.days_detail ??
    leave?.day_details ??
    leave?.details ??
    [];

  const arr = Array.isArray(candidates) ? candidates : [];
  const parsed = arr.map(toDateSafe).filter(Boolean) as Date[];
  const uniq = uniqSortDates(parsed);

  if (uniq.length) return uniq;

  const s = toDateSafe(leave?.start_date ?? leave?.startDate);
  const e = toDateSafe(leave?.end_date ?? leave?.endDate);

  if (!s && !e) return [];
  if (s && e) return uniqSortDates([s, e]);
  return uniqSortDates([(s || e)!]);
}

function buildPeriodHeader(leave: any) {
  const dates = resolveSelectedDates(leave);
  if (!dates.length) return '—';
  if (dates.length === 1) return fmtLongFromDate(dates[0]);

  const first = fmtLongFromDate(dates[0]);
  const last = fmtLongFromDate(dates[dates.length - 1]);
  return `${first} – ${last} (${dates.length} hari)`;
}

function buildPeriodListLong(leave: any, max = 3) {
  const dates = resolveSelectedDates(leave);
  if (!dates.length) return '—';
  if (dates.length <= max) return dates.map(fmtLongFromDate).join(', ');
  const head = dates.slice(0, max).map(fmtLongFromDate).join(', ');
  return `${head} +${dates.length - max}`;
}

/* ===== Badge mapping: pakai Badge component kamu ===== */
function statusToBadgeVariant(v?: string) {
  const s = upper(v);

  switch (s) {
    case 'APPROVE':
    case 'APPROVED':
    case 'DONE':
      return 'success';

    case 'PENDING':
    case 'PENDING_APPROVAL':
      return 'pending';

    case 'SUBMITTED':
      return 'blue';

    case 'REJECT':
    case 'REJECTED':
      return 'danger';

    case 'CANCELLED':
    case 'CANCELED':
      return 'grey-400';

    default:
      return 'outline';
  }
}

function StatusBadge({ value }: { value?: string | null }) {
  const label = upper(value) || '—';
  return (
    <Badge variant={statusToBadgeVariant(value || undefined) as any} size="small">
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
          'min-w-0 text-right text-[13px] font-semibold text-black',
          nowrapValue ? 'whitespace-nowrap' : '[overflow-wrap:anywhere] break-words',
        ].join(' ')}
      >
        {value}
      </div>
    </div>
  );
}

/* ===== Approval resolver (samain pola IZIN) ===== */

function resolveCurrentApproval(leave: any) {
  const approvals = leave?.approvals || [];

  const sorted = [...approvals].sort((a, b) => (a.step_order || 0) - (b.step_order || 0));

  return sorted.find((a) =>
    ['PENDING', 'SUBMITTED', 'PENDING_APPROVAL'].includes((a.status || '').toUpperCase())
  );
}

function needActionByApproval(leave: any) {
  const current = resolveCurrentApproval(leave);
  if (!current) return false;

  return ['PENDING', 'SUBMITTED', 'PENDING_APPROVAL'].includes(
    (current.status || '').toUpperCase()
  );
}

/* ================= Premium approval UI ================= */

function ApprovalBox({ title, data }: { title: string; data: any }) {
  const status = data?.status || '—';

  const by =
    `${data?.approver?.first_name ?? ''} ${data?.approver?.last_name ?? ''}`.trim() ||
    data?.approver?.nip ||
    '—';

  const when = data?.decided_at ? formatDateIDLong(data.decided_at) : '—';

  return (
    <div className="rounded-2xl border border-black/10 bg-black/[0.02] p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="text-[12px] font-semibold text-black/60">{title}</div>
        <StatusBadge value={status} />
      </div>

      <div className="mt-2 space-y-2">
        <FieldRow label="Diproses oleh" value={by} />
        <FieldRow label="Tanggal" value={<span className="whitespace-nowrap">{when}</span>} />
      </div>
    </div>
  );
}

/* ================= Mobile cards (display only) ================= */
function MobileDetailCards({
  leave,
  requester,
  period,
}: {
  leave: any;
  requester: any;
  period: string;
}) {
  const approvals = leave?.approvals || [];

  const typeName =
    leave?.type_info?.name ||
    leave?.type_name ||
    leave?.type?.name ||
    leave?.leave_type?.name ||
    leave?.category?.name ||
    leave?.category_name ||
    leave?.type?.title ||
    '—';

  const note = leave?.note || leave?.reason || leave?.description || '—';

  const requesterName =
    `${requester?.first_name ?? ''} ${requester?.last_name ?? ''}`.trim() ||
    requester?.full_name ||
    requester?.name ||
    requester?.nip ||
    requester?.id ||
    '—';

  // tampilkan status yang relevan untuk manager
  const current = resolveCurrentApproval(leave);
  const mainStatus = current?.status || leave?.status;

  const APPROVAL_LABEL: Record<string, string> = {
    SUPERVISOR: 'Atasan Langsung (Supervisor)',
    MANAGER: 'Atasan (Manager)',
    DIRECTOR: 'Direktur',
    OWNER: 'Owner',
    HR: 'Human Capital',
  };

  return (
    <div className="space-y-3">
      <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
        <div className="mb-3 flex items-center justify-between">
          <div className="inline-flex items-center gap-2 text-sm font-semibold text-black">
            <span className="inline-flex size-8 items-center justify-center rounded-2xl bg-black/[0.06]">
              <ShieldCheck className="h-4 w-4 text-black/70" />
            </span>
            Ringkasan
          </div>
          <StatusBadge value={mainStatus} />
        </div>

        <div className="space-y-2">
          <FieldRow
            icon={<CalendarDays className="h-4 w-4" />}
            label="Periode"
            value={<span className="max-w-[220px] text-right leading-5 break-words">{period}</span>}
          />
          <FieldRow icon={<User2 className="h-4 w-4" />} label="Jenis" value={typeName} />
        </div>
      </Card>

      <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
        <div className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-black">
          <span className="inline-flex size-8 items-center justify-center rounded-2xl bg-black/[0.06]">
            <User2 className="h-4 w-4 text-black/70" />
          </span>
          Info Karyawan
        </div>

        <div className="space-y-2">
          <FieldRow icon={<User2 className="h-4 w-4" />} label="Nama" value={requesterName} />
          <FieldRow label="NIP" value={requester?.nip ?? requester?.id ?? '—'} nowrapValue />
          <FieldRow
            icon={<BriefcaseBusiness className="h-4 w-4" />}
            label="Department"
            value={requester?.department?.name ?? '—'}
          />
          <FieldRow
            icon={<BriefcaseBusiness className="h-4 w-4" />}
            label="Position"
            value={requester?.position?.name ?? requester?.position?.title ?? '—'}
          />
          <FieldRow
            icon={<Building2 className="h-4 w-4" />}
            label="Company"
            value={requester?.company?.name ?? '—'}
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
          {approvals.map((a: any) => (
            <ApprovalBox
              key={a.id}
              title={APPROVAL_LABEL[a.approver_level] || a.approver_level}
              data={a}
            />
          ))}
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
            'min-w-0 overflow-hidden',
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

export default function ManagerDynamicSection({ leaveId }: Props) {
  const router = useRouter();
  const params = useParams() as { id?: string };
  const alert = useAlert();

  const rawId = (leaveId ?? params?.id ?? '').toString().trim();
  const id = rawId && rawId !== 'undefined' && rawId !== 'null' ? rawId : '';

  const [actionLoading, setActionLoading] = useState<'APPROVE' | 'REJECT' | null>(null);

  const [approveNote, setApproveNote] = useState('');
  const [rejectNote, setRejectNote] = useState('');

  const {
    leaveOne: data,
    userByEmployee: requesterFull,
    leaveOneLoading: loading,
    leaveOneError,
  } = useGetOneLeave(id);

  const displayRequester = useMemo(() => {
    return (requesterFull ?? (data as any)?.requester ?? null) as any;
  }, [requesterFull, data]);

  // ✅ FIX: periode pakai multi-date, fallback range
  const headerPeriod = useMemo(() => {
    if (!data) return '—';
    return buildPeriodHeader(data);
  }, [data]);

  // ✅ FIX: action boleh kalau approval MANAGER pending/submitted
  const canAction = useMemo(() => {
    if (!data) return false;
    return needActionByApproval(data);
  }, [data]);

  const goBackToList = () => router.push(paths.absensi.cuti.approval);

  const doApprove = async () => {
    if (!id || !canAction || actionLoading) return;

    try {
      setActionLoading('APPROVE');
      await approveLeave(id, approveNote.trim() || undefined);

      alert.success('Pengajuan cuti disetujui');

      router.push(paths.absensi.cuti.approval);
      router.refresh();
      setApproveNote('');
    } catch (e: any) {
      alert.error(e?.response?.data?.message || e?.message || 'Gagal menyetujui cuti.');
    } finally {
      setActionLoading(null);
    }
  };

  const doReject = async () => {
    if (!id || !canAction || actionLoading) return;

    if (!rejectNote.trim()) {
      alert.error('Alasan penolakan wajib diisi.');
      return;
    }

    try {
      setActionLoading('REJECT');
      await rejectLeave(id, rejectNote.trim());

      alert.success('Pengajuan cuti ditolak');

      router.push(paths.absensi.cuti.approval);
      router.refresh();
      setRejectNote('');
    } catch (e: any) {
      alert.error(e?.response?.data?.message || e?.message || 'Gagal menolak cuti.');
    } finally {
      setActionLoading(null);
    }
  };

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

  if (leaveOneError || !data || !requesterFull) {
    return (
      <div className="space-y-4">
        <Card className="rounded-3xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-700">
          Data tidak ditemukan.
        </Card>
        <Button variant="outline-general" onClick={goBackToList}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Kembali
        </Button>
      </div>
    );
  }

  // untuk mobile: tampilkan list tanggal (lebih informatif daripada range)
  const mobilePeriod = buildPeriodListLong(data, 3);

  return (
    <div className="space-y-4 pb-24" data-hide-on-print-root>
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <Button
            variant="outline-general"
            size="small"
            className="-ml-2 w-fit"
            onClick={goBackToList}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Kembali
          </Button>

          <h2 className="text-2xl font-semibold tracking-tight text-black">
            Persetujuan Cuti Karyawan
          </h2>

          <p className="text-sm font-medium text-black/50">
            {`${displayRequester?.first_name ?? ''} ${displayRequester?.last_name ?? ''}`.trim() ||
              'Karyawan'}{' '}
            • {headerPeriod}
          </p>
        </div>

        {/* CTA */}
        <div className="grid w-full grid-cols-1 gap-2 sm:w-auto sm:grid-cols-2">
          <Button
            variant="outline-general"
            className="hidden h-10 flex-1 sm:inline-flex"
            onClick={() => window.open(`/leave/${encodeId(leaveId)}`)}
          >
            <FileArchive className="mr-2 h-4 w-4" />
            Lihat Berkas
          </Button>

          {requesterFull && (
            <PDFDownloadLink
              document={<LeavePdfFinal user={requesterFull} leave={data} />}
              fileName={`Cuti-${requesterFull.nip}-${requesterFull.first_name}${requesterFull.last_name ? '-' + requesterFull.last_name : ''}.pdf`}
            >
              {({ loading }) => (
                <Button variant="black" disabled={loading} className="h-10 w-full sm:w-auto">
                  <Download className="mr-2 h-4 w-4" />
                  {loading ? 'Menyiapkan…' : 'Download PDF'}
                </Button>
              )}
            </PDFDownloadLink>
          )}

          {canAction ? (
            <div className="grid grid-cols-2 gap-2">
              {/* APPROVE */}
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="black"
                    className="h-10"
                    disabled={actionLoading !== null}
                    onClick={() => setApproveNote('')}
                  >
                    {actionLoading === 'APPROVE' ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="mr-2 h-4 w-4" />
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
                      Catatan persetujuan <span className="font-semibold">opsional</span>.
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
                      placeholder="Contoh: OK / disetujui karena kebutuhan operasional."
                      className="resize-none text-sm"
                    />
                  </div>

                  <AlertDialogFooter className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
                    <AlertDialogCancel disabled={actionLoading !== null}>Batal</AlertDialogCancel>

                    <AlertDialogAction
                      disabled={actionLoading !== null}
                      onClick={(e) => {
                        e.preventDefault();
                        void doApprove();
                      }}
                    >
                      {actionLoading === 'APPROVE' ? (
                        <span className="inline-flex items-center gap-2">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Memproses…
                        </span>
                      ) : (
                        'Ya, Setujui'
                      )}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>

              {/* REJECT */}
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="outline-general"
                    className="text-danger h-10"
                    disabled={actionLoading !== null}
                    onClick={() => setRejectNote('')}
                  >
                    {actionLoading === 'REJECT' ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <XCircle className="mr-2 h-4 w-4" />
                    )}
                    Tolak
                  </Button>
                </AlertDialogTrigger>

                <AlertDialogContent className="max-w-xl rounded-2xl border border-slate-100 bg-white px-6 py-5 shadow-xl">
                  <AlertDialogHeader>
                    <AlertDialogTitle className="text-base font-semibold text-slate-900 sm:text-lg">
                      Tolak pengajuan cuti?
                    </AlertDialogTitle>
                    <AlertDialogDescription className="text-sm leading-relaxed text-slate-600">
                      Alasan penolakan <span className="font-semibold">wajib</span> diisi.
                    </AlertDialogDescription>
                  </AlertDialogHeader>

                  <div className="mt-3 space-y-1">
                    <div className="text-xs font-medium text-slate-700">
                      Alasan penolakan <span className="text-rose-600">*</span>
                    </div>
                    <Textarea
                      rows={4}
                      value={rejectNote}
                      onChange={(e) => setRejectNote(e.target.value)}
                      placeholder="Contoh: kebutuhan operasional / tidak memenuhi ketentuan."
                      className="resize-none text-sm"
                    />
                  </div>

                  <AlertDialogFooter className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
                    <AlertDialogCancel disabled={actionLoading !== null}>Batal</AlertDialogCancel>

                    <AlertDialogAction
                      disabled={actionLoading !== null}
                      onClick={(e) => {
                        e.preventDefault();
                        void doReject();
                      }}
                    >
                      {actionLoading === 'REJECT' ? (
                        <span className="inline-flex items-center gap-2">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Memproses…
                        </span>
                      ) : (
                        'Ya, Tolak'
                      )}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          ) : (
            <div className="flex items-center justify-end sm:justify-start">
              {/* kalau gak bisa action, tampilin status approval manager dulu, fallback leave.status */}
              <StatusBadge value={resolveCurrentApproval(data)?.status || (data as any).status} />
            </div>
          )}
        </div>
      </div>

      {/* MOBILE ONLY */}
      <div className="md:hidden">
        <MobileDetailCards leave={data} requester={displayRequester} period={mobilePeriod} />
      </div>

      {/* Lampiran */}
      {Array.isArray((data as any).attachments) && (data as any).attachments.length > 0 ? (
        <Card className="space-y-3 rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)] sm:p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-black">
            <Paperclip className="h-4 w-4" />
            Lampiran Cuti
          </div>

          <div className="space-y-2">
            {(data as any).attachments.map((att: any, idx: number) => {
              const url = buildAttachmentUrl(att.url || att.path || att.filename);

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

      {/* DESKTOP ONLY: print preview */}
      <Card className="hidden rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)] md:block">
        <div className="mb-2 inline-flex items-center gap-2 text-sm font-semibold text-black">
          <span className="inline-flex size-8 items-center justify-center rounded-2xl bg-black/[0.06]">
            <ShieldCheck className="h-4 w-4 text-black/70" />
          </span>
          Pratinjau Formulir (untuk cetak)
        </div>

        <div className="pt-2" data-hide-on-print>
          <LeaveDetailPreview user={requesterFull} leave={data} />
        </div>
      </Card>
    </div>
  );
}
