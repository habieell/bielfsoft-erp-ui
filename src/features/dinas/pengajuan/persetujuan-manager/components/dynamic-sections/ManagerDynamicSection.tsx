// ui-hris/src/features/dinas/pengajuan/persetujuan-manager/components/dynamic-sections/ManagerDynamicSection.tsx

'use client';

import type { ReactNode } from 'react';
import { memo, useEffect, useMemo, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  FileArchive,
  Loader2,
  CheckCircle2,
  XCircle,
  CalendarDays,
  Clock3,
  MapPin,
  Users2,
  StickyNote,
  Building2,
  BriefcaseBusiness,
  Paperclip,
  ExternalLink,
  Download,
} from 'lucide-react';

import { useAlert } from '@/components/providers/alert-dialog-global';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { encodeId } from '@/utils/encode';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

import type { BusinessTrip, BusinessTripApproval } from '@/types/dinas';
import { readTripProofs, readAttachmentUrl } from '@/types/dinas';
import { fmtLocalDateDDMMYYYY } from '@/utils/datetime';
import axiosInstance from '@/utils/axios';

import usePengajuanDinasManagerDetail from '../../hooks/usePengajuanDinasManagerDetail';
import { usePengajuanDinasManagerAction } from '../../hooks/usePengajuanDinasManagerAction';
import { PDFDownloadLink } from '@react-pdf/renderer';
import { useGetOneBusinessTrip } from '@/api/attendance';
import { Toaster } from 'sonner';
import BusinessTripPdfFinal from '@/components/print-out/attendance/business-trip/BusinessTripFinal';
import { formatToTimeString } from '@/utils/datetime';

/* ===================== Helpers ===================== */

function safeText(v: any) {
  return String(v ?? '').trim();
}

function norm(v: any) {
  return String(v ?? '').trim();
}

function up(v: any) {
  return safeText(v).toUpperCase();
}

function fullNameSimple(u: any): string {
  const fn = safeText(u?.first_name);
  const ln = safeText(u?.last_name);
  const full = `${fn} ${ln}`.trim();
  return (
    full ||
    safeText(u?.full_name) ||
    safeText(u?.name) ||
    safeText(u?.email) ||
    safeText(u?.nip) ||
    safeText(u?.employee_id) ||
    safeText(u?.employeeId) ||
    safeText(u?.id) ||
    '-'
  );
}

function isApprovedStatus(v?: string | null) {
  const s = String(v || '').toUpperCase();
  return s === 'APPROVE' || s === 'APPROVED';
}

function isRejectedStatus(v?: string | null) {
  const s = String(v || '').toUpperCase();
  return s === 'REJECT' || s === 'REJECTED';
}

function getApprovalFlag(approvals: BusinessTripApproval[], level: string) {
  const key = String(level || '').toUpperCase();

  const hit = approvals.find((a) => {
    const lvl = String((a as any)?.approver_level || '').toUpperCase();
    return lvl === key || lvl.includes(key);
  }) as any;

  const approver = hit?.approver;

  return {
    status: safeText(hit?.status),
    approved: !!hit && isApprovedStatus(hit?.status),
    rejected: !!hit && isRejectedStatus(hit?.status),
    name: approver ? fullNameSimple(approver) : '',
    note: hit?.note || '',
    actionAt: hit?.action_at || hit?.actionAt || null,
    approver: approver || null,
  };
}

function fmtIDR(n: number) {
  const x = Number.isFinite(n) ? n : 0;
  try {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(x);
  } catch {
    return `Rp ${x}`;
  }
}

function guessMime(url?: string) {
  const u = (url || '').toLowerCase();
  if (u.endsWith('.pdf')) return 'application/pdf';
  if (u.endsWith('.png')) return 'image/png';
  if (u.endsWith('.jpg') || u.endsWith('.jpeg')) return 'image/jpeg';
  if (u.endsWith('.webp')) return 'image/webp';
  return '';
}

function isHttpUrl(s?: string) {
  return /^https?:\/\//i.test(String(s || '').trim());
}

function resolvePublicUrl(url?: string) {
  const u = safeText(url);
  if (!u) return '';
  return isHttpUrl(u) ? u : u;
}

/* ================= BIAYA NORMALIZER ================= */

function toNum(v: any) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function pickFirst(...vals: any[]) {
  for (const v of vals) {
    if (v === 0) return 0;
    if (v !== null && v !== undefined && String(v).trim() !== '') return v;
  }
  return undefined;
}

function normalizeAdvanceItems(rawItems: any[]) {
  return (rawItems || []).map((it: any, idx: number) => {
    const requested = toNum(
      pickFirst(it?.amount, it?.requested_amount, it?.request_amount, it?.pengajuan, it?.value)
    );

    const approved = pickFirst(
      it?.approved_amount,
      it?.amount_approved,
      it?.approved,
      it?.disetujui,
      it?.hr_approved_amount,
      it?.manager_approved_amount
    );
    const approvedNum = approved === undefined ? undefined : toNum(approved);

    const realized = pickFirst(
      it?.realization_amount,
      it?.realized_amount,
      it?.realisasi,
      it?.actual_amount
    );
    const realizedNum = realized === undefined ? undefined : toNum(realized);

    const paid = pickFirst(it?.paid_amount, it?.amount_paid, it?.jumlah_dibayarkan, it?.paid);
    const paidNum = paid === undefined ? undefined : toNum(paid);

    const paidBy = pickFirst(it?.paid_by_name, it?.paid_by, it?.dibayarkan_oleh, it?.paidBy) ?? '';

    return {
      id: String(it?.id ?? idx),
      label: safeText(it?.label || it?.name || '-'),
      amount: requested,
      approved_amount: approvedNum,
      realization_amount: realizedNum,
      paid_amount: paidNum,
      paid_by: safeText(paidBy),
    };
  });
}

function sumCol(items: any[], key: string) {
  return (items || []).reduce((acc, it) => acc + toNum(it?.[key]), 0);
}

/* ===================== Enrichment: by-employee ONLY ===================== */

type EnrichedUser = any;

function resolveByEmployeeUrl() {
  return '/v1/user/by-employee';
}

function keyFromUser(u: any) {
  return norm(u?.employee_id) || norm(u?.employeeId) || norm(u?.nip) || norm(u?.nik) || norm(u?.id);
}

function parseByEmployeeList(resData: any): any[] {
  const d = resData?.data ?? resData;

  const arr =
    (Array.isArray(d?.data?.data) && d.data.data) ||
    (Array.isArray(d?.data) && d.data) ||
    (Array.isArray(d) && d) ||
    [];

  return arr;
}

async function fetchByEmployeeOne(search: string): Promise<EnrichedUser | null> {
  const q = norm(search);
  if (!q) return null;

  const res = await axiosInstance.get(resolveByEmployeeUrl(), {
    params: { search: q, page: 1, per_page: 1 },
  });

  const list = parseByEmployeeList(res.data);
  return list?.[0] ?? null;
}

/* ===================== UI Helpers ===================== */

function statusTone(status?: string) {
  const s = up(status);
  if (s === 'APPROVED' || s === 'APPROVE') return 'green';
  if (s === 'REJECTED' || s === 'REJECT') return 'danger';
  if (s.includes('PENDING') || s === 'DRAFT' || s === 'SUBMITTED') return 'orange';
  return 'outline';
}

function approvalPill(ok: boolean, name?: string) {
  if (ok) return { label: `Approved${name ? ` • ${name}` : ''}`, variant: 'green' as const };
  return { label: 'Pending', variant: 'orange' as const };
}

function StatCard({ icon, label, value }: { icon: ReactNode; label: string; value: ReactNode }) {
  return (
    <div className="min-w-0 overflow-hidden rounded-2xl border border-black/10 bg-white p-3">
      <div className="flex min-w-0 items-center gap-2 text-[11px] font-semibold text-black/45">
        <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-xl border border-black/10 bg-black/[0.03]">
          {icon}
        </span>
        <span className="min-w-0 truncate">{label}</span>
      </div>

      <div className="mt-2 min-w-0 text-[13px] font-semibold break-words text-black">{value}</div>
    </div>
  );
}

function AttachmentCard({ title, href, meta }: { title: string; href: string; meta?: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex min-w-0 items-center justify-between gap-3 rounded-2xl border border-black/10 bg-white px-4 py-3 shadow-[0_10px_25px_rgba(0,0,0,0.04)] transition hover:shadow-[0_16px_35px_rgba(0,0,0,0.08)]"
    >
      <div className="flex min-w-0 items-center gap-3">
        <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-2xl border border-black/10 bg-black/[0.03]">
          <Paperclip className="h-4 w-4 text-black/70" />
        </span>
        <div className="min-w-0">
          <div className="truncate text-[13px] font-semibold text-black">{title}</div>
          {meta ? (
            <div className="truncate text-[11px] font-medium text-black/45">{meta}</div>
          ) : null}
        </div>
      </div>
      <ExternalLink className="h-4 w-4 shrink-0 text-black/50 transition group-hover:text-black/70" />
    </a>
  );
}

/* ===================== NOTE DIALOG (isolated render -> no lag) ===================== */

type ActionMode = 'approve' | 'reject';

const ActionNoteDialog = memo(function ActionNoteDialog(props: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  mode: ActionMode;
  submitting?: boolean;
  onSubmit: (note: string) => void;
}) {
  const { open, onOpenChange, mode, submitting, onSubmit } = props;

  const [note, setNote] = useState('');

  // reset every time dialog opened or mode changes
  useEffect(() => {
    if (!open) return;
    setNote('');
  }, [open, mode]);

  const title = mode === 'approve' ? 'Approve Pengajuan Dinas' : 'Reject Pengajuan Dinas';
  const actionLabel = mode === 'approve' ? 'Kirim Approve' : 'Kirim Reject';

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="sm:max-w-[520px]">
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>
            Tambahkan catatan (opsional). Lalu konfirmasi untuk mengirim action.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-2">
          <div className="text-xs font-medium text-slate-700">Catatan</div>
          <Textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Tulis catatan approval/reject..."
            className="min-h-[110px]"
          />
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={!!submitting}>Batal</AlertDialogCancel>
          <AlertDialogAction
            disabled={!!submitting}
            onClick={(e) => {
              e.preventDefault();
              onSubmit(note);
            }}
          >
            {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            {actionLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
});

/* ===================== Component ===================== */

type Props = { tripId?: string };

type ProofFile = {
  id: string;
  url: string;
  filename?: string;
  mime_type?: string | null;
};

export default function ManagerDynamicSection({ tripId }: Props) {
  const router = useRouter();
  const alert = useAlert();

  const idRaw = String(tripId ?? '').trim();
  const id = idRaw && idRaw !== 'undefined' && idRaw !== 'null' ? idRaw : '';

  const detail = usePengajuanDinasManagerDetail(id);
  const data = detail.data as BusinessTrip | null;
  const loading = detail.loading;
  const error = detail.error;
  const refresh = detail.mutate;

  const { approve, reject, loading: actionLoading } = usePengajuanDinasManagerAction();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [actionMode, setActionMode] = useState<ActionMode>('approve');

  const [enrichedMap, setEnrichedMap] = useState<Record<string, EnrichedUser>>({});

  const approvals = useMemo<BusinessTripApproval[]>(() => {
    const arr = (data as any)?.approvals;
    return Array.isArray(arr) ? (arr as BusinessTripApproval[]) : [];
  }, [data]);

  const tripDetail = useMemo(() => (data as any)?.trip_detail ?? null, [data]);
  const requester = useMemo(() => (data as any)?.requester ?? (data as any)?.user ?? null, [data]);
  const requesterName = useMemo(() => fullNameSimple(requester), [requester]);

  const manager = useMemo(() => getApprovalFlag(approvals, 'MANAGER'), [approvals]);
  const hr = useMemo(() => getApprovalFlag(approvals, 'HR'), [approvals]);
  const finance = useMemo(() => getApprovalFlag(approvals, 'FINANCE'), [approvals]);

  const members = useMemo(() => {
    const list = (((data as any)?.members || []) as any[]).map((m: any) => m?.user).filter(Boolean);
    return list;
  }, [data]);

  const memberNames = useMemo(
    () => members.map((u: any) => fullNameSimple(u)).filter(Boolean),
    [members]
  );

  const assigneeUser = useMemo(() => members?.[0] ?? requester, [members, requester]);

  const { businessTripOne, userByEmployee } = useGetOneBusinessTrip(id);

  const proofs: ProofFile[] = useMemo(() => {
    const list = readTripProofs(data || null);
    return list
      .map((a: any, idx: number) => ({
        id: String(a?.id ?? idx),
        url: readAttachmentUrl(a) || '',
        filename: a?.name ?? a?.filename ?? undefined,
        mime_type: a?.mime ?? a?.mime_type ?? undefined,
      }))
      .filter((x) => !!x.url);
  }, [data]);

  /* ===================== Enrich fetch (include driver) ===================== */

  useEffect(() => {
    if (!data) return;

    const keys = new Set<string>();

    const kRequester = keyFromUser(requester);
    if (kRequester) keys.add(kRequester);

    ((data as any).members || []).forEach((m: any) => {
      const k = keyFromUser(m?.user);
      if (k) keys.add(k);
    });

    ((data as any).approvals || []).forEach((a: any) => {
      const k = keyFromUser(a?.approver);
      if (k) keys.add(k);
    });

    const driver = (data as any)?.trip_detail?.driver || null;
    const kDriver = keyFromUser(driver);
    if (kDriver) keys.add(kDriver);

    const pending = Array.from(keys).filter((k) => !enrichedMap[k]);
    if (pending.length === 0) return;

    let cancelled = false;

    (async () => {
      const results: Record<string, EnrichedUser> = {};
      await Promise.all(
        pending.map(async (k) => {
          const u = await fetchByEmployeeOne(k);
          if (u) results[k] = u;
        })
      );

      if (!cancelled && Object.keys(results).length) {
        setEnrichedMap((prev) => ({ ...prev, ...results }));
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [(data as any)?.id, requester, enrichedMap]);

  const pickEnriched = useCallback(
    (u: any): EnrichedUser | null => {
      const k = keyFromUser(u);
      if (!k) return null;
      return enrichedMap[k] ?? null;
    },
    [enrichedMap]
  );

  const getDeptName = useCallback(
    (u: any) => {
      const e = pickEnriched(u);
      return safeText(e?.department?.name) || safeText(u?.department?.name) || '-';
    },
    [pickEnriched]
  );

  const getPosName = useCallback(
    (u: any) => {
      const e = pickEnriched(u);
      return safeText(e?.position?.name) || safeText(u?.position?.name) || '-';
    },
    [pickEnriched]
  );

  const getCompanyName = useCallback(
    (u: any) => {
      const e = pickEnriched(u);
      return safeText(e?.company?.name) || safeText(u?.company?.name) || '-';
    },
    [pickEnriched]
  );

  /* ===================== advance + totals ===================== */

  const advance = useMemo(() => {
    const d: any = data as any;
    return (
      d?.advance ??
      (Array.isArray(d?.advances) ? d.advances?.[0] : null) ??
      (Array.isArray(d?.trip_advances) ? d.trip_advances?.[0] : null) ??
      null
    );
  }, [data]);

  const advanceItems = useMemo(() => {
    const raw = (advance?.items || []) as any[];
    return normalizeAdvanceItems(raw);
  }, [advance]);

  const totals = useMemo(() => {
    return {
      requested: sumCol(advanceItems, 'amount'),
      approved: sumCol(advanceItems, 'approved_amount'),
      realized: sumCol(advanceItems, 'realization_amount'),
      paid: sumCol(advanceItems, 'paid_amount'),
    };
  }, [advanceItems]);

  const startDate = useMemo(() => {
    const v = (data as any)?.start_date;
    return v ? fmtLocalDateDDMMYYYY(v) : '-';
  }, [data]);

  const endDate = useMemo(() => {
    const v = (data as any)?.end_date;
    return v ? fmtLocalDateDDMMYYYY(v) : '-';
  }, [data]);

  /* ===================== time ===================== */

  const jamRange = useMemo(() => {
    const startRaw = businessTripOne?.start_time;
    const endRaw = businessTripOne?.end_time;

    const start = startRaw ? formatToTimeString(startRaw) : null;
    const end = endRaw ? formatToTimeString(endRaw) : null;

    if (!start && !end) return '- s/d -';

    return `${start ?? '-'} s/d ${end ?? '-'}`;
  }, [businessTripOne?.start_time, businessTripOne?.end_time]);

  const destination = useMemo(
    () => safeText((tripDetail as any)?.trip_destination) || '-',
    [tripDetail]
  );

  const note = useMemo(() => safeText((data as any)?.note) || '-', [data]);

  const needsVehicle = useMemo(() => !!(tripDetail as any)?.requires_company_vehicle, [tripDetail]);
  const needsCashAdvance = useMemo(() => !!(tripDetail as any)?.needs_cash_advance, [tripDetail]);

  const assigneesName = useMemo(() => {
    return memberNames.length ? memberNames.join(', ') : requesterName;
  }, [memberNames, requesterName]);

  const assigneeDivision = useMemo(() => getDeptName(assigneeUser), [assigneeUser, getDeptName]);
  const assigneePosition = useMemo(() => getPosName(assigneeUser), [assigneeUser, getPosName]);
  const assigneeBusinessUnit = useMemo(
    () => getCompanyName(assigneeUser),
    [assigneeUser, getCompanyName]
  );

  /* ===================== Vehicle Usage ===================== */

  const vehicleInfo = useMemo(() => {
    const td: any = tripDetail ?? {};

    const requiresCompanyVehicle = !!td?.requires_company_vehicle;

    const transport =
      safeText(td?.transport) ||
      safeText(td?.vehicle_transport) ||
      (requiresCompanyVehicle ? 'COMPANY_VEHICLE' : '-') ||
      '-';

    const plate =
      safeText(td?.vehicle_plate) ||
      safeText(td?.plate_number) ||
      safeText(td?.vehiclePlate) ||
      '-';

    const driver = td?.driver || null;

    const rawDist = td?.trip_distance_km ?? td?.distance_km ?? td?.tripDistanceKm;
    const distanceKm =
      rawDist === null || rawDist === undefined || rawDist === '' ? null : Number(rawDist);

    const distanceStatus =
      distanceKm !== null && Number.isFinite(distanceKm) ? `${distanceKm} km` : '-';

    return {
      requiresCompanyVehicle,
      transport: transport || '-',
      plate: plate || '-',
      driver,
      distanceKm,
      distanceStatus,
    };
  }, [tripDetail]);

  /* ===================== Surat draft (desktop print form) ===================== */

  function openAction(mode: ActionMode) {
    setActionMode(mode);
    setDialogOpen(true);
  }

  const handleSubmitDialog = useCallback(
    async (noteText: string) => {
      if (!id) return;

      const note = safeText(noteText);

      alert.confirm(
        actionMode === 'approve'
          ? 'Yakin ingin menyetujui pengajuan ini?'
          : 'Yakin ingin menolak pengajuan ini?',
        async () => {
          try {
            if (actionMode === 'approve') {
              await approve(id, note);
              alert.success('Approve berhasil');
            } else {
              await reject(id, note);
              alert.success('Reject berhasil');
            }

            await refresh?.();
            setDialogOpen(false);
            router.push('/dinas/persetujuan-manager');
          } catch (e: any) {
            alert.error(e?.message || 'Request gagal');
          }
        }
      );
    },
    [actionMode, alert, approve, id, refresh, reject, router]
  );

  if (!id) {
    return (
      <div className="space-y-4">
        <div className="text-sm text-gray-500">Parameter ID tidak valid.</div>
        <Button
          variant="outline-general"
          onClick={() => router.push('/dinas/persetujuan-manager')}
          className="gap-1.5"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali
        </Button>
      </div>
    );
  }

  if (loading) {
    return (
      <Card className="overflow-hidden rounded-3xl border border-black/10 bg-white p-5 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
        <div className="flex items-center gap-2 text-sm font-semibold text-black/70">
          <Loader2 className="h-4 w-4 animate-spin" />
          Memuat detail persetujuan dinas…
        </div>
      </Card>
    );
  }

  if (error || !data) {
    return (
      <div className="space-y-4">
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-700">
          {error ? 'Gagal memuat detail persetujuan dinas.' : 'Data tidak ditemukan.'}
        </div>
        <Button
          variant="outline-general"
          onClick={() => router.push('/dinas/persetujuan-manager')}
          className="gap-1.5"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali
        </Button>
      </div>
    );
  }

  const statusText = up((data as any)?.status) || '—';

  const managerActed = manager.approved || manager.rejected;
  const actionsDisabled = actionLoading || managerActed;

  if (!businessTripOne || !userByEmployee) {
    return <div>Data tidak ditemukan</div>;
  }

  return (
    <>
      <div className="print:hidden">
        <Toaster richColors position="top-right" />
      </div>

      {/* NOTE DIALOG (isolated) */}
      <ActionNoteDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        mode={actionMode}
        submitting={actionLoading}
        onSubmit={handleSubmitDialog}
      />

      {/* ===================== TOP BAR ===================== */}
      <div className="mb-4 flex min-w-0 flex-wrap items-center justify-between gap-2 print:hidden">
        <Button
          variant="outline-general"
          onClick={() => router.push('/dinas/persetujuan-manager')}
          className="gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali
        </Button>

        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <Button
            variant="outline-general"
            className="hidden h-10 flex-1 sm:flex sm:flex-none"
            onClick={() => window.open(`/business-trip/${encodeId(String(data?.id))}`)}
          >
            <FileArchive className="mr-2 h-4 w-4" />
            Lihat Berkas
          </Button>

          {userByEmployee && (
            <PDFDownloadLink
              document={
                <BusinessTripPdfFinal user={userByEmployee} businessTrip={businessTripOne} />
              }
              fileName={`Dinas-${userByEmployee.nip}-${userByEmployee.first_name}${
                userByEmployee.last_name ? '-' + userByEmployee.last_name : ''
              }.pdf`}
            >
              {({ loading }) => (
                <Button variant="black" disabled={loading} className="h-10 flex-1 sm:flex-none">
                  <Download className="mr-2 h-4 w-4" />
                  {loading ? 'Menyiapkan…' : 'Download PDF'}
                </Button>
              )}
            </PDFDownloadLink>
          )}
        </div>
      </div>

      {/* ===================== CONTENT GRID (desktop sticky sidebar) ===================== */}
      <div className="mx-auto w-full max-w-[1200px] min-w-0 overflow-x-hidden pb-28 md:pb-10">
        <div className="grid min-w-0 gap-4 md:grid-cols-[minmax(0,1fr)_360px]">
          {/* ===================== LEFT ===================== */}
          <div className="min-w-0 space-y-4">
            {/* MOBILE SUMMARY */}
            <Card className="overflow-hidden rounded-3xl border border-black/10 bg-white p-5 shadow-[0_14px_40px_rgba(0,0,0,0.06)] md:hidden">
              <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="text-[15px] font-semibold text-black">
                    Detail Persetujuan Dinas
                  </div>
                  <div className="text-xs font-medium break-all text-black/45">
                    {String((data as any)?.id || '')}
                  </div>
                </div>

                <Badge variant={statusTone(statusText) as any} size="small">
                  {statusText}
                </Badge>
              </div>

              <div className="mt-4 grid min-w-0 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                  icon={<Users2 className="h-4 w-4 text-black/70" />}
                  label="Pengaju / Ditugaskan"
                  value={
                    <div className="min-w-0">
                      <div className="truncate">{requesterName}</div>
                      <div className="mt-0.5 truncate text-[11px] font-medium text-black/45">
                        {assigneesName}
                      </div>
                    </div>
                  }
                />

                <StatCard
                  icon={<CalendarDays className="h-4 w-4 text-black/70" />}
                  label="Periode"
                  value={
                    <span className="block break-words sm:whitespace-nowrap">
                      {startDate} – {endDate}
                    </span>
                  }
                />

                <StatCard
                  icon={<Clock3 className="h-4 w-4 text-black/70" />}
                  label="Jam"
                  value={<span className="block break-words sm:whitespace-nowrap">{jamRange}</span>}
                />

                <StatCard
                  icon={<MapPin className="h-4 w-4 text-black/70" />}
                  label="Tujuan"
                  value={<span className="truncate">{destination}</span>}
                />
              </div>

              <div className="mt-3 grid min-w-0 gap-2 sm:grid-cols-3">
                <StatCard
                  icon={<Building2 className="h-4 w-4 text-black/70" />}
                  label="Divisi"
                  value={<span className="truncate">{assigneeDivision}</span>}
                />
                <StatCard
                  icon={<BriefcaseBusiness className="h-4 w-4 text-black/70" />}
                  label="Jabatan"
                  value={<span className="truncate">{assigneePosition}</span>}
                />
                <StatCard
                  icon={<Building2 className="h-4 w-4 text-black/70" />}
                  label="Business Unit"
                  value={<span className="truncate">{assigneeBusinessUnit}</span>}
                />
              </div>

              <div className="mt-3 rounded-2xl border border-black/10 bg-black/[0.03] p-4">
                <div className="flex items-center gap-2 text-[11px] font-semibold text-black/55">
                  <StickyNote className="h-4 w-4" />
                  Catatan
                </div>
                <div className="mt-2 text-sm font-medium break-words text-black/70">{note}</div>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                <Badge variant={needsVehicle ? ('green' as any) : ('outline' as any)} size="small">
                  {needsVehicle ? 'Butuh Kendaraan' : 'Tanpa Kendaraan'}
                </Badge>
                <Badge
                  variant={needsCashAdvance ? ('orange' as any) : ('outline' as any)}
                  size="small"
                >
                  {needsCashAdvance ? 'Butuh Uang Muka' : 'Tanpa Uang Muka'}
                </Badge>
                {memberNames.length ? (
                  <Badge variant="outline" size="small">
                    Anggota: {memberNames.length}
                  </Badge>
                ) : null}
              </div>
            </Card>

            {/* DESKTOP QUICK INFO */}
            <Card className="hidden overflow-hidden rounded-3xl border border-black/10 bg-white p-5 shadow-[0_14px_40px_rgba(0,0,0,0.06)] md:block print:hidden">
              <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[14px] font-semibold text-black">Ringkasan Pengajuan</div>
                  <div className="mt-1 text-xs font-medium text-black/45">
                    ID: <span className="break-all">{String((data as any)?.id || '')}</span>
                  </div>
                </div>
                <Badge variant={statusTone(statusText) as any} size="small">
                  {statusText}
                </Badge>
              </div>

              <div className="mt-4 grid min-w-0 gap-2 md:grid-cols-4">
                <StatCard
                  icon={<Users2 className="h-4 w-4 text-black/70" />}
                  label="Pengaju"
                  value={<span className="truncate">{requesterName}</span>}
                />
                <StatCard
                  icon={<CalendarDays className="h-4 w-4 text-black/70" />}
                  label="Periode"
                  value={
                    <span className="whitespace-nowrap">
                      {startDate} – {endDate}
                    </span>
                  }
                />
                <StatCard
                  icon={<Clock3 className="h-4 w-4 text-black/70" />}
                  label="Jam"
                  value={<span className="whitespace-nowrap">{jamRange}</span>}
                />
                <StatCard
                  icon={<MapPin className="h-4 w-4 text-black/70" />}
                  label="Tujuan"
                  value={<span className="truncate">{destination}</span>}
                />
              </div>

              <div className="mt-3 rounded-2xl border border-black/10 bg-black/[0.03] p-4">
                <div className="flex items-center gap-2 text-[11px] font-semibold text-black/55">
                  <StickyNote className="h-4 w-4" />
                  Catatan
                </div>
                <div className="mt-2 text-sm font-medium text-black/70">{note}</div>
              </div>
            </Card>

            {/* VEHICLE USAGE */}
            <Card className="overflow-hidden rounded-3xl border border-black/10 bg-white p-5 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
              <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 space-y-0.5">
                  <div className="text-[14px] font-semibold text-black">Vehicle Usage</div>
                  <div className="text-xs font-medium text-black/45">
                    View only • diubah oleh Admin/HC/Finance
                  </div>
                </div>

                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <Badge
                    variant={(vehicleInfo.requiresCompanyVehicle ? 'green' : 'outline') as any}
                    size="small"
                  >
                    {vehicleInfo.requiresCompanyVehicle ? 'Company Vehicle' : 'No Vehicle'}
                  </Badge>

                  <Badge variant="outline" size="small">
                    Distance: <b>{vehicleInfo.distanceStatus}</b>
                  </Badge>
                </div>
              </div>

              <div className="mt-4 grid min-w-0 gap-3 md:grid-cols-2">
                <div className="min-w-0 rounded-2xl border border-black/10 bg-white p-4">
                  <div className="text-[11px] font-semibold text-black/45">Transport</div>
                  <div className="mt-1 text-sm font-semibold break-words text-black">
                    {vehicleInfo.transport}
                  </div>
                </div>

                <div className="min-w-0 rounded-2xl border border-black/10 bg-white p-4">
                  <div className="text-[11px] font-semibold text-black/45">Vehicle Plate</div>
                  <div className="mt-1 text-sm font-semibold break-words text-black">
                    {vehicleInfo.plate}
                  </div>
                </div>

                <div className="min-w-0 rounded-2xl border border-black/10 bg-white p-4 md:col-span-2">
                  <div className="text-[11px] font-semibold text-black/45">Driver</div>
                  <div className="mt-1 text-sm font-semibold break-words text-black">
                    {vehicleInfo.driver ? fullNameSimple(vehicleInfo.driver) : '-'}
                  </div>
                </div>
              </div>

              <div className="mt-4 rounded-2xl border border-black/10 bg-black/[0.03] p-4">
                <div className="text-[11px] font-semibold text-black/45">Note</div>
                <div className="mt-1 text-xs font-medium text-black/60">
                  Perubahan kendaraan & driver dilakukan oleh Admin/HC/Finance.
                </div>
              </div>
            </Card>

            {/* BIAYA (mobile) */}
            <Card className="overflow-hidden rounded-3xl border border-black/10 bg-white p-5 shadow-[0_14px_40px_rgba(0,0,0,0.06)] md:hidden">
              <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[14px] font-semibold text-black">Biaya</div>
                  <div className="text-xs font-medium text-black/45">
                    Requested / approved / realized / paid.
                  </div>
                </div>

                <Badge variant="outline" size="small">
                  Requested: <b>{fmtIDR(totals.requested)}</b>
                </Badge>
              </div>

              <div className="mt-4 grid min-w-0 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                <div className="min-w-0 rounded-2xl border border-black/10 bg-white p-3">
                  <div className="text-[11px] font-semibold text-black/45">Requested</div>
                  <div className="mt-1 text-[14px] font-semibold break-words text-black">
                    {fmtIDR(totals.requested)}
                  </div>
                </div>
                <div className="min-w-0 rounded-2xl border border-black/10 bg-white p-3">
                  <div className="text-[11px] font-semibold text-black/45">Approved</div>
                  <div className="mt-1 text-[14px] font-semibold break-words text-black">
                    {fmtIDR(totals.approved)}
                  </div>
                </div>
                <div className="min-w-0 rounded-2xl border border-black/10 bg-white p-3">
                  <div className="text-[11px] font-semibold text-black/45">Realized</div>
                  <div className="mt-1 text-[14px] font-semibold break-words text-black">
                    {fmtIDR(totals.realized)}
                  </div>
                </div>
                <div className="min-w-0 rounded-2xl border border-black/10 bg-white p-3">
                  <div className="text-[11px] font-semibold text-black/45">Paid</div>
                  <div className="mt-1 text-[14px] font-semibold break-words text-black">
                    {fmtIDR(totals.paid)}
                  </div>
                </div>
              </div>

              {advanceItems.length ? (
                <div className="mt-4 grid min-w-0 gap-3">
                  {advanceItems.map((it) => (
                    <div
                      key={it.id}
                      className="min-w-0 rounded-2xl border border-black/10 bg-white p-3"
                    >
                      <div className="truncate text-[13px] font-semibold text-black">
                        {safeText(it.label) || '-'}
                      </div>

                      <div className="mt-3 space-y-2">
                        <div className="flex min-w-0 items-start justify-between gap-3">
                          <div className="text-[12px] font-semibold text-black/50">Requested</div>
                          <div className="text-right text-[13px] font-semibold text-black tabular-nums">
                            {fmtIDR(it.amount)}
                          </div>
                        </div>

                        <div className="flex min-w-0 items-start justify-between gap-3">
                          <div className="text-[12px] font-semibold text-black/50">Approved</div>
                          <div className="text-right text-[13px] font-semibold text-black tabular-nums">
                            {it.approved_amount == null ? '-' : fmtIDR(it.approved_amount)}
                          </div>
                        </div>

                        <div className="flex min-w-0 items-start justify-between gap-3">
                          <div className="text-[12px] font-semibold text-black/50">Realized</div>
                          <div className="text-right text-[13px] font-semibold text-black tabular-nums">
                            {it.realization_amount == null ? '-' : fmtIDR(it.realization_amount)}
                          </div>
                        </div>

                        <div className="flex min-w-0 items-start justify-between gap-3">
                          <div className="text-[12px] font-semibold text-black/50">Paid</div>
                          <div className="text-right text-[13px] font-semibold text-black tabular-nums">
                            {it.paid_amount == null ? '-' : fmtIDR(it.paid_amount)}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-4 rounded-2xl border border-black/10 bg-black/[0.03] p-3 text-sm font-medium text-black/60">
                  Tidak ada rincian item biaya.
                </div>
              )}
            </Card>

            {/* MOBILE: LAMPIRAN */}
            <div className="md:hidden">
              <Card className="overflow-hidden rounded-3xl border border-black/10 bg-white p-5 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
                <div className="flex min-w-0 items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[14px] font-semibold text-black">Lampiran Dinas</div>
                    <div className="text-xs font-medium text-black/45">
                      Bukti perjalanan / nota / foto / dokumen setelah dinas.
                    </div>
                  </div>
                  <Badge variant="outline" size="small">
                    {proofs.length} file
                  </Badge>
                </div>

                <div className="mt-4 space-y-2">
                  {proofs.length ? (
                    proofs.map((p) => (
                      <AttachmentCard
                        key={p.id}
                        title={safeText(p.filename) || 'Attachment'}
                        href={resolvePublicUrl(p.url)}
                        meta={p.mime_type || guessMime(p.url) || safeText(p.url)}
                      />
                    ))
                  ) : (
                    <div className="rounded-2xl border border-black/10 bg-black/[0.03] p-3 text-sm font-medium text-black/60">
                      Tidak ada attachment.
                    </div>
                  )}
                </div>
              </Card>
            </div>
          </div>

          {/* ===================== RIGHT (DESKTOP STICKY APPROVAL) ===================== */}
          <aside className="hidden md:block print:hidden">
            <div className="sticky top-4 space-y-4">
              <Card className="overflow-hidden rounded-3xl border border-black/10 bg-white p-5 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="text-[14px] font-semibold text-black">Approval Manager</div>
                    <div className="text-xs font-medium text-black/45">
                      Approve / Reject dengan catatan opsional.
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant={approvalPill(!!manager.approved, manager.name).variant as any}
                      size="small"
                    >
                      Manager: {approvalPill(!!manager.approved, manager.name).label}
                    </Badge>
                    <Badge
                      variant={approvalPill(!!hr.approved, hr.name).variant as any}
                      size="small"
                    >
                      HC: {approvalPill(!!hr.approved, hr.name).label}
                    </Badge>
                    <Badge
                      variant={approvalPill(!!finance.approved, finance.name).variant as any}
                      size="small"
                    >
                      Finance: {approvalPill(!!finance.approved, finance.name).label}
                    </Badge>
                  </div>
                </div>

                <div className="mt-4 grid gap-2">
                  <Button
                    variant="outline-black"
                    onClick={() => openAction('reject')}
                    disabled={actionsDisabled}
                    className="h-11 justify-center gap-2 rounded-2xl"
                  >
                    <XCircle className="h-4 w-4" />
                    Reject
                  </Button>

                  <Button
                    variant="black"
                    onClick={() => openAction('approve')}
                    disabled={actionsDisabled}
                    className="h-11 justify-center gap-2 rounded-2xl"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Approve
                  </Button>

                  {managerActed ? (
                    <div className="pt-1 text-center text-[11px] font-medium text-black/45">
                      Manager sudah melakukan action ({up(manager.status) || 'DONE'}).
                    </div>
                  ) : null}
                </div>
              </Card>
            </div>
          </aside>
        </div>
      </div>

      {/* ===================== MOBILE STICKY APPROVAL BAR (BOTTOM) ===================== */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-black/10 bg-white/90 backdrop-blur md:hidden print:hidden">
        <div className="mx-auto w-full max-w-[1200px] px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+16px)]">
          <div className="flex min-w-0 items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-black">Approval</div>
              <div className="truncate text-[11px] font-medium text-black/45">
                Status: {statusText} • Manager:{' '}
                {manager.approved ? 'Approved' : manager.rejected ? 'Rejected' : 'Pending'}
              </div>
            </div>
            <Badge variant={statusTone(statusText) as any} size="small">
              {statusText}
            </Badge>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button
              variant="outline-black"
              onClick={() => openAction('reject')}
              disabled={actionsDisabled}
              className="h-11 justify-center gap-2 rounded-2xl"
            >
              <XCircle className="h-4 w-4" />
              Reject
            </Button>

            <Button
              variant="black"
              onClick={() => openAction('approve')}
              disabled={actionsDisabled}
              className="h-11 justify-center gap-2 rounded-2xl"
            >
              {actionLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              Approve
            </Button>
          </div>

          {managerActed ? (
            <div className="mt-2 text-center text-[11px] font-medium text-black/45">
              Manager sudah melakukan action ({up(manager.status) || 'DONE'}).
            </div>
          ) : null}
        </div>
      </div>

      {/* Print CSS */}
      <style jsx global>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 8mm;
          }

          html,
          body {
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
          }
        }
      `}</style>
    </>
  );
}
