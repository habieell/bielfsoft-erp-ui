'use client';

import React, { useMemo, useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  XCircle,
  Loader2,
  Paperclip,
  ExternalLink,
  FileArchive,
  Clock3,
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
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
} from '@/components/ui/alert-dialog';

import { HRIS_CDN_BASE } from '@/config-global';
import { approveIzin, rejectIzin } from '@/api/izin';
import { useGetOnePermit } from '@/api/attendance';
import { encodeId } from '@/utils/encode';
import { extractTimeHHmm } from '@/utils/datetime';

import { PDFDownloadLink } from '@react-pdf/renderer';
import PermitPdfFinal from '@/components/print-out/attendance/permit/PermitPdfFinal';
import PermitPreview from '@/components/print-out/attendance/permit/PermitDetailPreview';
import { useAuthContext } from '@/auth/hooks';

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
}: {
  icon?: React.ReactNode;
  label: string;
  value: React.ReactNode;
  nowrapValue?: boolean;
}) {
  return (
    <div className="flex min-w-0 items-start justify-between gap-3">
      <div className="inline-flex min-w-0 items-center gap-2 text-[12px] font-semibold text-black/55">
        {icon ? <span className="text-black/40">{icon}</span> : null}
        <span className="truncate">{label}</span>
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

/* ===== Approval resolver (FIXED) ===== */

function timeRangeLabel(start?: string | null, end?: string | null) {
  const s = extractTimeHHmm(start || '');
  const e = extractTimeHHmm(end || '');
  if (!s && !e) return '—';
  if (s && e) return `${s} – ${e}`;
  return s || e || '—';
}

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
        <FieldRow label="Disetujui oleh" value={by} />
        <FieldRow label="Tanggal" value={<span className="whitespace-nowrap">{when}</span>} />
      </div>
    </div>
  );
}

/* ================= Mobile cards (display only) ================= */

function MobileDetailCards({
  permit,
  requester,
  period,
}: {
  permit: any;
  requester: any;
  period: string;
}) {
  const approvals = permit?.approvals || [];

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
    requester?.nip ||
    requester?.id ||
    '—';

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
          <StatusBadge value={permit?.status} />
        </div>

        <div className="space-y-2">
          <FieldRow
            icon={<CalendarDays className="h-4 w-4" />}
            label="Periode"
            value={<span className="whitespace-nowrap">{period}</span>}
            nowrapValue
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
            label="Divisi"
            value={requester?.department?.name ?? '—'}
          />
          <FieldRow
            icon={<Building2 className="h-4 w-4" />}
            label="Business Unit"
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

/* ================= Dialog components (anti input lag) ================= */

const ApproveNoteDialog = React.memo(function ApproveNoteDialog({
  open,
  onOpenChange,
  loading,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  loading: boolean;
  onConfirm: (note: string) => void;
}) {
  const [note, setNote] = useState('');

  useEffect(() => {
    if (open) setNote('');
  }, [open]);

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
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
          <AlertDialogCancel disabled={loading}>Batal</AlertDialogCancel>

          <AlertDialogAction
            disabled={loading}
            onClick={(e) => {
              e.preventDefault();
              onConfirm(note);
            }}
          >
            {loading ? (
              <span className="inline-flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                Memproses…
              </span>
            ) : (
              'Ya, setujui'
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
});

const RejectNoteDialog = React.memo(function RejectNoteDialog({
  open,
  onOpenChange,
  loading,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  loading: boolean;
  onConfirm: (note: string) => void;
}) {
  const [note, setNote] = useState('');

  useEffect(() => {
    if (open) setNote('');
  }, [open]);

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="max-w-xl rounded-2xl border border-slate-100 bg-white px-6 py-5 shadow-xl">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-base font-semibold text-slate-900 sm:text-lg">
            Tolak pengajuan izin?
          </AlertDialogTitle>
          <AlertDialogDescription className="text-sm leading-relaxed text-slate-600">
            Catatan reject <span className="font-semibold">opsional</span>.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="mt-3 space-y-1">
          <div className="text-xs font-medium text-slate-700">
            Catatan reject <span className="font-normal text-slate-400">(opsional)</span>
          </div>
          <Textarea
            rows={4}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Contoh: tolak karena butuh klarifikasi / tidak sesuai ketentuan, dll."
            className="resize-none text-sm"
          />
        </div>

        <AlertDialogFooter className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
          <AlertDialogCancel disabled={loading}>Batal</AlertDialogCancel>

          <AlertDialogAction
            disabled={loading}
            onClick={(e) => {
              e.preventDefault();
              onConfirm(note);
            }}
          >
            {loading ? (
              <span className="inline-flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                Memproses…
              </span>
            ) : (
              'Ya, tolak'
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
});

/* ================= Component ================= */

type Props = { permitId: string };

export default function ManagerDynamicSection({ permitId }: Props) {
  const router = useRouter();
  const params = useParams() as { id?: string };
  const alert = useAlert();
  const { user } = useAuthContext();

  const rawId = (permitId ?? params?.id ?? '').toString().trim();
  const id = rawId && rawId !== 'undefined' && rawId !== 'null' ? rawId : '';

  const [actionLoading, setActionLoading] = useState<'APPROVE' | 'REJECT' | null>(null);
  const [openApprove, setOpenApprove] = useState(false);
  const [openReject, setOpenReject] = useState(false);

  const { permitOne: data, permitOneLoading: loading, permitOneError } = useGetOnePermit(id);

  const myApproval = useMemo(() => {
    const list: any[] = Array.isArray((data as any)?.approvals) ? (data as any).approvals : [];
    const me = String(user?.id ?? '');
    return list.find((a: any) => String(a?.approver_id ?? a?.approverId ?? '') === me) || null;
  }, [data, user?.id]);

  const headerPeriod = useMemo(() => {
    if (!data) return '—';
    const start = formatDateIDLong((data as any).start_date);
    const end = formatDateIDLong((data as any).end_date || (data as any).start_date);
    return start === end ? start : `${start} – ${end}`;
  }, [data]);

  const canAction = useMemo(() => {
    const ms = upper(myApproval?.status);
    if (ms) return ms === 'PENDING';
    const ds = upper((data as any)?.status);
    return ds === 'SUBMITTED' || ds === 'PENDING';
  }, [myApproval?.status, data]);

  const goBackToList = () => router.push(paths.absensi.izin.approval);

  const doApprove = async (note: string) => {
    if (!id || !canAction || actionLoading) return;

    try {
      setActionLoading('APPROVE');
      await approveIzin(id, note.trim() || undefined);

      alert.success('Pengajuan izin disetujui');
      setOpenApprove(false);

      goBackToList();
      router.refresh();
    } catch (e: any) {
      console.error(e);
      alert.error(
        e?.response?.data?.message || e?.message || 'Gagal menyetujui izin. Silakan coba lagi.'
      );
    } finally {
      setActionLoading(null);
    }
  };

  const doReject = async (note: string) => {
    if (!id || !canAction || actionLoading) return;

    try {
      setActionLoading('REJECT');
      await rejectIzin(id, note.trim() || undefined);

      alert.success('Pengajuan izin ditolak');
      setOpenReject(false);

      goBackToList();
      router.refresh();
    } catch (e: any) {
      console.error(e);
      alert.error(e?.response?.data?.message || e?.message || 'Gagal menolak izin.');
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

  if (permitOneError || !data) {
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

  return (
    <div className="space-y-4 pb-24" data-hide-on-print-root>
      {/* Dialogs: note state di dalam dialog (anti lag) */}
      <ApproveNoteDialog
        open={openApprove}
        onOpenChange={setOpenApprove}
        loading={actionLoading !== null}
        onConfirm={(note) => void doApprove(note)}
      />

      <RejectNoteDialog
        open={openReject}
        onOpenChange={setOpenReject}
        loading={actionLoading !== null}
        onConfirm={(note) => void doReject(note)}
      />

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
            Persetujuan Izin Karyawan
          </h2>

          <p className="text-sm font-medium text-black/50">
            {`${data.requester?.first_name ?? ''} ${data.requester?.last_name ?? ''}`.trim() ||
              'Karyawan'}{' '}
            • {headerPeriod}
          </p>
        </div>

        {/* CTA */}
        <div className="mt-4 space-y-3 sm:mt-0 sm:space-y-0">
          {/* MOBILE */}
          <div className="flex flex-col gap-3 sm:hidden">
            <PDFDownloadLink
              document={<PermitPdfFinal permit={data} />}
              fileName={`Izin-${data.requester.nip}-${data.requester.first_name}${
                data.requester.last_name ? '-' + data.requester.last_name : ''
              }.pdf`}
            >
              {({ loading }) => (
                <Button
                  variant="outline-general"
                  disabled={loading}
                  className="h-11 justify-center"
                >
                  <Download className="mr-2 h-4 w-4" />
                  {loading ? 'Menyiapkan…' : 'Download PDF'}
                </Button>
              )}
            </PDFDownloadLink>

            {canAction ? (
              <>
                <Button
                  variant="black"
                  className="h-11"
                  onClick={() => setOpenApprove(true)}
                  disabled={actionLoading !== null}
                >
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                  Setujui
                </Button>

                <Button
                  variant="outline-general"
                  className="h-11"
                  onClick={() => setOpenReject(true)}
                  disabled={actionLoading !== null}
                >
                  <XCircle className="mr-2 h-4 w-4" />
                  Tolak
                </Button>
              </>
            ) : (
              <div className="flex justify-end">
                <StatusBadge value={myApproval?.status ?? (data as any).status} />
              </div>
            )}
          </div>

          {/* DESKTOP */}
          <div className="hidden sm:inline-grid sm:grid-cols-2 sm:items-center sm:gap-2">
            <Button
              variant="outline-general"
              className="h-10 px-4"
              onClick={() => window.open(`/permit/${encodeId(id)}`, '_blank')}
            >
              <FileArchive className="mr-2 h-4 w-4" />
              Lihat Berkas
            </Button>

            <PDFDownloadLink
              document={<PermitPdfFinal permit={data} />}
              fileName={`Izin-${data.requester.nip}-${data.requester.first_name}${
                data.requester.last_name ? '-' + data.requester.last_name : ''
              }.pdf`}
            >
              {({ loading }) => (
                <Button variant="black" disabled={loading} className="h-10 px-4">
                  <Download className="mr-2 h-4 w-4" />
                  {loading ? 'Menyiapkan…' : 'Download PDF'}
                </Button>
              )}
            </PDFDownloadLink>

            {canAction ? (
              <>
                <Button
                  variant="black"
                  className="h-10 px-4"
                  onClick={() => setOpenApprove(true)}
                  disabled={actionLoading !== null}
                >
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                  Setujui
                </Button>

                <Button
                  variant="outline-general"
                  className="h-10 px-4"
                  onClick={() => setOpenReject(true)}
                  disabled={actionLoading !== null}
                >
                  <XCircle className="mr-2 h-4 w-4" />
                  Tolak
                </Button>
              </>
            ) : (
              <div className="col-span-2 flex justify-end">
                <StatusBadge value={myApproval?.status ?? (data as any).status} />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* MOBILE: cards */}
      <div className="md:hidden">
        <MobileDetailCards permit={data} requester={data.requester} period={headerPeriod} />
      </div>

      {/* Lampiran */}
      {Array.isArray((data as any).attachments) && (data as any).attachments.length > 0 ? (
        <Card className="space-y-3 rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)] sm:p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-black">
            <Paperclip className="h-4 w-4" />
            Lampiran Izin
          </div>

          <div className="space-y-2">
            {(data as any).attachments.map((att: any, idx: number) => {
              const url = buildAttachmentUrl(att.url || att.path || att.filename);

              return (
                <div
                  key={att.id ?? idx}
                  className="flex min-w-0 items-center justify-between gap-3 rounded-2xl border border-black/10 bg-black/[0.02] px-3 py-2"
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

      {/* DESKTOP: print preview */}
      <Card className="hidden rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)] md:block">
        <div className="mb-2 inline-flex items-center gap-2 text-sm font-semibold text-black">
          <span className="inline-flex size-8 items-center justify-center rounded-2xl bg-black/[0.06]">
            <ShieldCheck className="h-4 w-4 text-black/70" />
          </span>
          Pratinjau Formulir (untuk cetak)
        </div>

        <div className="pt-2" data-hide-on-print>
          <PermitPreview permit={data} />
        </div>
      </Card>
    </div>
  );
}
