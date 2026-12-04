// ui-hris/src/features/dinas/finance/pembayaran/components/dynamic-sections/FinanceDynamicSection.tsx

'use client';
import { HRIS_CDN_BASE } from '@/config-global';

import type { ReactNode } from 'react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import {
  ArrowLeft,
  RefreshCw,
  Wallet,
  CreditCard,
  CalendarDays,
  Building2,
  Users2,
  BadgeCheck,
  Paperclip,
  ReceiptText,
  X,
  FileArchive,
  Download,
} from 'lucide-react';

import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { encodeId } from '@/utils/encode';

import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';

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

import FinancePembayaranSkeleton from '../FinancePembayaranSkeleton';

import FormCetakSuratTugas from '@/features/dinas/pengajuan/components/add/FormCetakSuratTugas';
import FormLampiranDinas from '@/features/dinas/pengajuan/components/add/FormLampiranDinas';
import { mapTripToSuratTugasDraft } from '@/features/dinas/pengajuan/hooks/mapTripToSuratTugasDraft';
import {
  useFinancePembayaranDetail,
  type FinanceQueueType,
} from '../../hooks/useFinancePembayaranDetail';
import { usePayAdvance, type PayAdvancePayload } from '../../hooks/usePayAdvance';
import { getMe } from '@/api/employee';

// ✅ enrichment (1x fetch list)
import { useEmployeesByEmployee } from '@/features/dinas/finance/pembayaran/hooks/useEmployeesByEmployee';
import {
  buildUserMap,
  enrichLiteUser,
  fullName as fullNameEnrich,
  pickCompany,
  pickDepartment,
  pickPosition,
} from '@/features/dinas/finance/pembayaran/utils/user-enrich';
import { PDFDownloadLink } from '@react-pdf/renderer';
import { useGetOneBusinessTripFinance } from '@/api/attendance';
import BusinessTripPdfFinal from '@/components/print-out/attendance/business-trip/BusinessTripFinalFinance';

/* ───────────────── responsive helper ───────────────── */

function useIsMobile(breakpointPx = 1024) {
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

/* ================= helpers ================= */

function safeText(v: any) {
  return String(v ?? '').trim();
}
function up(v: any) {
  return safeText(v).toUpperCase();
}
function money(v: any) {
  const n = Number(v);
  if (!Number.isFinite(n)) return '0';
  return new Intl.NumberFormat('id-ID').format(n);
}
function onlyDigits(v: any) {
  return safeText(v).replace(/[^\d]/g, '');
}
function todayYYYYMMDD() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}

function toDateSafe(input: any): Date | null {
  const s = safeText(input);
  if (!s) return null;
  const d = new Date(s);
  return Number.isFinite(d.getTime()) ? d : null;
}

function fmtDateIDLong(input: any) {
  const d = toDateSafe(input);
  if (!d) return safeText(input) || '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(d);
}

function fmtTanggalIDShort(v: any) {
  const raw = safeText(v);
  if (!raw) return '-';
  if (/^\d{2}[/-]\d{2}[/-]\d{4}$/.test(raw)) return raw.replaceAll('-', '/');
  const d = new Date(raw);
  if (!Number.isNaN(d.getTime())) {
    return d.toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric' });
  }
  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) {
    const d2 = new Date(raw.slice(0, 10));
    if (!Number.isNaN(d2.getTime())) {
      return d2.toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric' });
    }
  }
  return raw;
}

const SPACES_BASE = HRIS_CDN_BASE;
function toPublicUrlMaybe(url: string) {
  const raw = safeText(url);
  if (!raw) return '';
  if (raw.startsWith('http://') || raw.startsWith('https://')) return raw;
  return `${SPACES_BASE}/${raw.replace(/^\/+/, '')}`;
}

function guessMime(url?: string) {
  const u = (url || '').toLowerCase();
  if (u.endsWith('.pdf')) return 'application/pdf';
  if (u.endsWith('.png')) return 'image/png';
  if (u.endsWith('.jpg') || u.endsWith('.jpeg')) return 'image/jpeg';
  if (u.endsWith('.webp')) return 'image/webp';
  return '';
}

function statusChipClass(status?: any) {
  const s = up(status);
  const base = 'inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold';
  if (s === 'APPROVED') return `${base} bg-emerald-50 text-emerald-700`;
  if (s === 'PAID') return `${base} bg-indigo-50 text-indigo-700`;
  if (s === 'REALIZED') return `${base} bg-sky-50 text-sky-700`;
  if (s === 'REJECTED') return `${base} bg-rose-50 text-rose-700`;
  if (s === 'PENDING') return `${base} bg-amber-50 text-amber-700`;
  if (s === 'SUBMITTED') return `${base} bg-slate-100 text-slate-700`;
  if (s === 'PENDING_PAYMENT') return `${base} bg-violet-50 text-violet-700`;
  return `${base} bg-slate-100 text-slate-700`;
}

/* ===== data pickers ===== */

function getRequester(trip: any) {
  const t: any = trip as any;
  return (t?.requester as any) || t?.user || t?.requester || t?.requester_user || null;
}

function pickAdvance(trip: any) {
  const t: any = trip as any;
  return (
    t?.advance ||
    t?.trip_advance ||
    (Array.isArray(t?.trip_advances) ? t.trip_advances?.[0] : null) ||
    null
  );
}

function pickAdvanceItems(advance: any) {
  if (!advance) return [];
  return (
    (Array.isArray(advance?.items) && advance.items) ||
    (Array.isArray(advance?.advance_items) && advance.advance_items) ||
    (Array.isArray(advance?.detail_items) && advance.detail_items) ||
    []
  ).filter(Boolean);
}

function pickAttachments(trip: any) {
  const base: any = trip as any;
  if (!base) return [];

  const td: any = base?.trip_detail ?? null;

  const candidates: any[] = [
    ...(Array.isArray(base?.proofs) ? base.proofs : []),
    ...(Array.isArray(base?.attachments) ? base.attachments : []),
    ...(Array.isArray(base?.trip_proofs) ? base.trip_proofs : []),
    ...(Array.isArray(base?.trip_attachments) ? base.trip_attachments : []),
    ...(Array.isArray(td?.proofs) ? td.proofs : []),
    ...(Array.isArray(td?.attachments) ? td.attachments : []),
    ...(Array.isArray(td?.trip_proofs) ? td.trip_proofs : []),
    ...(Array.isArray(td?.trip_attachments) ? td.trip_attachments : []),
  ].filter(Boolean);

  return candidates
    .map((x: any, idx: number) => {
      const rawUrl = String(x?.url ?? x?.file_url ?? x?.fileUrl ?? x?.path ?? x?.public_url ?? '');
      const url = toPublicUrlMaybe(rawUrl);
      return {
        url,
        name: x?.filename ?? x?.name ?? x?.original_name ?? `Lampiran ${idx + 1}`,
        mime: x?.mime ?? x?.mime_type ?? x?.content_type ?? x?.mimetype ?? guessMime(url),
      };
    })
    .filter((x: any) => !!x.url);
}

/* ───────────────── UI atoms (premium) ───────────────── */

function SectionTitle({
  icon: Icon,
  title,
  subtitle,
}: {
  icon: any;
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="flex items-center gap-2">
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-black/[0.06]">
          <Icon className="h-4 w-4 text-black/70" />
        </span>
        <div>
          <div className="text-sm font-semibold text-black">{title}</div>
          {subtitle ? (
            <div className="text-[11px] font-semibold text-black/45">{subtitle}</div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function InfoRow({
  icon: Icon,
  label,
  value,
  wrap = false,
  valueClassName = '',
  titleText,
}: {
  icon: any;
  label: string;
  value: string | ReactNode;
  wrap?: boolean;
  valueClassName?: string;
  titleText?: string;
}) {
  const title = titleText ?? (typeof value === 'string' ? value : undefined);

  return (
    <div className="flex min-w-0 items-start gap-3 rounded-2xl border border-black/10 bg-white p-3 shadow-[0_10px_30px_rgba(0,0,0,0.04)]">
      <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-black/[0.04]">
        <Icon className="h-4 w-4 text-black/60" />
      </span>

      <div className="min-w-0 flex-1">
        <div className="text-[11px] font-semibold text-black/45">{label}</div>
        <div
          className={[
            'mt-0.5 min-w-0 text-[13px] leading-snug font-semibold text-black tabular-nums',
            wrap ? 'break-words whitespace-normal' : 'truncate',
            valueClassName,
          ].join(' ')}
          title={title}
        >
          {value}
        </div>
      </div>
    </div>
  );
}

/* ───────────────── Mobile hero card (premium) ───────────────── */

function MobileHeroCard({
  title,
  subtitle,
  statusLabel,
  onBack,
  onOpenDraft,
  onRefresh,
  paymentQueue,
  attachmentsCount,
  refreshing,
}: {
  title: string;
  subtitle: string;
  statusLabel: string;
  onBack: () => void;
  onOpenDraft: () => void;
  onRefresh: () => void;
  paymentQueue: string;
  attachmentsCount: number;
  refreshing?: boolean;
}) {
  return (
    <div className="space-y-3 lg:hidden" data-hide-on-print>
      <Card className="overflow-hidden rounded-3xl border border-black/10 bg-white p-0 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
        <div className="border-b border-black/10 bg-black/[0.04] px-4 py-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[15px] font-semibold text-black">{title}</div>
              <div className="mt-1 text-[11px] font-semibold break-all text-black/55">
                {subtitle}
              </div>
            </div>

            <div className="shrink-0">
              <span className={statusChipClass(statusLabel)}>{up(statusLabel)}</span>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Badge variant="outline" size="small">
              <Paperclip className="h-3.5 w-3.5" />
              Lampiran: {attachmentsCount}
            </Badge>
            <Badge variant="outline" size="small">
              Queue: {paymentQueue}
            </Badge>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="outline-general"
              className="h-11 rounded-2xl"
              onClick={onBack}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Kembali
            </Button>

            <Button
              type="button"
              variant="black"
              className="h-11 rounded-2xl"
              onClick={onOpenDraft}
            >
              <FileArchive className="mr-2 h-4 w-4" />
              Lihat Draft
            </Button>

            <Button
              type="button"
              variant="outline-general"
              className="col-span-2 h-11 rounded-2xl"
              onClick={onRefresh}
              disabled={!!refreshing}
            >
              <RefreshCw className={`mr-2 h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}

/* ================= component ================= */

type PaymentMethod = 'CASH' | 'TRANSFER';
type PayTo = PayAdvancePayload['pay_to'];

const QUEUE_TYPES: FinanceQueueType[] = [
  'payment_queue',
  'reimbursement_payment_queue',
  'realization_payment_queue',
];

export default function FinanceDynamicSection() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();

  const isMobile = useIsMobile(1024);

  // ✅ HOOKS MUST STAY TOP (no conditional hooks)
  const id = useMemo(() => {
    const p: any = params as any;
    return safeText(p?.id || p?.dataId || p?.requestId || p?.tripId);
  }, [params]);

  const rawType = safeText(searchParams?.get('type'));
  const type: FinanceQueueType = QUEUE_TYPES.includes(rawType as FinanceQueueType)
    ? (rawType as FinanceQueueType)
    : 'payment_queue';

  const detail = useFinancePembayaranDetail(id, type);
  const payAdvanceHook = usePayAdvance();

  // ===== form state (payment) =====
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('TRANSFER');
  const [paymentDate, setPaymentDate] = useState<string>(todayYYYYMMDD());
  const [paymentRef, setPaymentRef] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [amount, setAmount] = useState<string>(''); // ✅ digits only in state

  const [payTo, setPayTo] = useState<PayTo>('EMPLOYEE');
  const [payToMemberId, setPayToMemberId] = useState<string>(''); // ✅ must be request_members.id

  const [paymentProofFile, setPaymentProofFile] = useState<File | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  // toast error hook
  useEffect(() => {
    if (payAdvanceHook?.error) {
      const msg =
        safeText((payAdvanceHook.error as any)?.response?.data?.message) ||
        safeText((payAdvanceHook.error as any)?.message) ||
        safeText(payAdvanceHook.error);
      if (msg) toast.error(msg);
    }
  }, [payAdvanceHook?.error]);

  const trip = useMemo(() => detail.data ?? null, [detail.data]);
  const tripStatus = useMemo(() => safeText((trip as any)?.status) || 'SUBMITTED', [trip]);
  const { businessTripOne, userByEmployee, businessTripOneError } =
    useGetOneBusinessTripFinance(id);
  const requesterLite = useMemo(() => (trip ? getRequester(trip) : null), [trip]);
  const advance = useMemo(() => (trip ? pickAdvance(trip) : null), [trip]);
  const advanceItems = useMemo(() => pickAdvanceItems(advance), [advance]);

  const needsCashAdvance = useMemo(() => {
    const td = (trip as any)?.trip_detail ?? null;
    return (
      !!td?.needs_cash_advance ||
      !!td?.needsCashAdvance ||
      !!(trip as any)?.needs_cash_advance ||
      !!(trip as any)?.needsCashAdvance ||
      false
    );
  }, [trip]);

  const attachments = useMemo(() => (trip ? pickAttachments(trip) : []), [trip]);

  const report = useMemo(() => {
    const r =
      (trip as any)?.report ?? (trip as any)?.trip_report ?? (trip as any)?.trip_report ?? null;
    if (!r) return undefined;
    return { summary: r?.summary ?? '', detail: r?.detail ?? r?.note ?? '' };
  }, [trip]);

  /* ===================== me (finance) ===================== */

  const [me, setMe] = useState<any>(null);
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const m = await getMe();
        if (!mounted) return;
        setMe(m);
      } catch {
        // ignore
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  /* ===================== Enrichment (1x list) ===================== */

  const employees = useEmployeesByEmployee();
  const userMap = useMemo(() => buildUserMap((employees.data || []) as any[]), [employees.data]);

  const enrichUser = useCallback((u: any) => enrichLiteUser(u, userMap) || u, [userMap]);

  const approvals = useMemo(() => {
    const t: any = trip as any;
    return Array.isArray(t?.approvals) ? t.approvals : [];
  }, [trip]);

  const managerLite = useMemo(() => {
    const hit = approvals.find((a: any) => up(a?.approver_level) === 'MANAGER');
    return hit?.approver || null;
  }, [approvals]);

  const hrLite = useMemo(() => {
    const hit = approvals.find((a: any) => up(a?.approver_level) === 'HR');
    return hit?.approver || null;
  }, [approvals]);

  const financeLite = useMemo(() => {
    const hit = approvals.find((a: any) => up(a?.approver_level) === 'FINANCE');
    return hit?.approver || null;
  }, [approvals]);

  const requesterFull = useMemo(() => enrichUser(requesterLite), [enrichUser, requesterLite]);
  const managerFull = useMemo(() => enrichUser(managerLite), [enrichUser, managerLite]);
  const hrFull = useMemo(() => enrichUser(hrLite), [enrichUser, hrLite]);
  const financeFull = useMemo(() => enrichUser(financeLite), [enrichUser, financeLite]);
  const meFull = useMemo(() => enrichUser(me), [enrichUser, me]);

  const membersFull = useMemo(() => {
    const t: any = trip as any;
    const ms = Array.isArray(t?.members) ? t.members : [];
    return ms.map((m: any) => ({ ...m, user: enrichUser(m?.user) }));
  }, [trip, enrichUser]);

  const picMember = useMemo(() => {
    const pic = membersFull.find((m: any) => up(m?.role) === 'PIC');
    return pic || membersFull[0] || null;
  }, [membersFull]);

  const assigneeUser = useMemo(
    () => picMember?.user || requesterFull || null,
    [picMember, requesterFull]
  );

  const deptName = useCallback((u: any) => safeText(pickDepartment(u)) || '-', []);
  const posName = useCallback((u: any) => safeText(pickPosition(u)) || '-', []);
  const companyName = useCallback((u: any) => safeText(pickCompany(u)) || '-', []);

  /** ✅ PayToMember NAME (bukan UUID) */
  const payToMemberName = useMemo(() => {
    if (payTo !== 'EMPLOYEE') return '-';
    const mid = safeText(payToMemberId);
    if (!mid) return '-';
    const hit = membersFull.find((m: any) => safeText(m?.id) === mid);
    const u = hit?.user;
    return u ? fullNameEnrich(u) : '-';
  }, [payTo, payToMemberId, membersFull]);

  /* ===================== default pay_to_member_id ===================== */

  useEffect(() => {
    if (!trip) return;
    if (safeText(payToMemberId)) return;

    const t: any = trip as any;
    const members = Array.isArray(t?.members) ? t.members : [];
    if (members.length === 0) return;

    const pic = members.find((m: any) => up(m?.role) === 'PIC');
    const memberId = safeText(pic?.id) || safeText(members[0]?.id);
    if (memberId) setPayToMemberId(memberId);
  }, [trip, payToMemberId]);

  /* ===================== surat drafts (desktop only preview) ===================== */

  const suratDraft = useMemo(() => {
    if (!trip) return null;

    let draft: any = mapTripToSuratTugasDraft(trip as any);

    const startRaw =
      (trip as any)?.start_date ||
      (trip as any)?.trip_detail?.start_date ||
      draft?.startDate ||
      draft?.start_date;

    const endRaw =
      (trip as any)?.end_date ||
      (trip as any)?.trip_detail?.end_date ||
      draft?.endDate ||
      draft?.end_date;

    draft = {
      ...draft,
      startDate: fmtTanggalIDShort(startRaw),
      endDate: fmtTanggalIDShort(endRaw),
    };

    if (requesterFull) {
      draft = {
        ...draft,
        pengajuName: fullNameEnrich(requesterFull),
        pengajuDivision: deptName(requesterFull),
        pengajuPosition: posName(requesterFull),
        pengajuBusinessUnit: companyName(requesterFull),
      };
    }

    if (managerFull) {
      draft = {
        ...draft,
        atasanName: fullNameEnrich(managerFull),
        atasanDivision: deptName(managerFull),
        atasanPosition: posName(managerFull),
        atasanBusinessUnit: companyName(managerFull),
      };
    } else {
      draft = {
        ...draft,
        atasanName: draft?.atasanName || '........................................',
        atasanDivision: draft?.atasanDivision || '-',
        atasanPosition: draft?.atasanPosition || '-',
        atasanBusinessUnit: draft?.atasanBusinessUnit || '-',
      };
    }

    if (hrFull) {
      draft = {
        ...draft,
        hcName: fullNameEnrich(hrFull),
        hcDivision: deptName(hrFull),
        hcPosition: posName(hrFull),
        hcBusinessUnit: companyName(hrFull),
      };
    }

    const memberUsers = membersFull.map((m: any) => m?.user).filter(Boolean);
    const memberNames = memberUsers.map((u: any) => fullNameEnrich(u)).filter(Boolean);
    const assigneeNames = memberNames.length
      ? memberNames.join(', ')
      : fullNameEnrich(requesterFull);

    draft = {
      ...draft,
      assigneeNames,
      assigneeDivision: deptName(assigneeUser),
      assigneePosition: posName(assigneeUser),
      assigneeBusinessUnit: companyName(assigneeUser),
    };

    draft = { ...draft, approvedFinance: true };

    if (meFull) {
      draft = {
        ...draft,
        financeName: fullNameEnrich(meFull),
        financeDivision: deptName(meFull),
        financePosition: posName(meFull),
        financeBusinessUnit: companyName(meFull),
      };
    } else if (financeFull) {
      draft = {
        ...draft,
        financeName: fullNameEnrich(financeFull),
        financeDivision: deptName(financeFull),
        financePosition: posName(financeFull),
        financeBusinessUnit: companyName(financeFull),
      };
    }

    return draft;
  }, [
    trip,
    requesterFull,
    managerFull,
    hrFull,
    financeFull,
    meFull,
    membersFull,
    assigneeUser,
    deptName,
    posName,
    companyName,
  ]);

  const lampiranDraft = useMemo(() => {
    const advanceTotalRaw =
      Number((advance as any)?.grand_total ?? 0) ||
      Number((trip as any)?.trip_detail?.grand_total ?? 0) ||
      advanceItems.reduce((acc: number, it: any) => acc + Number(it?.amount || 0), 0);

    const itemsPreview = (advanceItems || []).map((it: any, idx: number) => {
      const pickNum = (...vals: any[]) => {
        for (const v of vals) {
          const n = Number(v);
          if (Number.isFinite(n)) return n;
        }
        return 0;
      };

      return {
        id: String(it?.id ?? it?.item_id ?? idx),
        label: safeText(it?.label || it?.name || '-'),
        amount: pickNum(it?.amount, it?.value, it?.requested_amount, it?.requestedAmount),
        approved_amount: pickNum(it?.approved_amount, it?.approvedAmount, it?.amount_approved),
        realized_amount: pickNum(it?.realized_amount, it?.realizedAmount),
        paid_amount: pickNum(it?.paid_amount, it?.paidAmount),
        paid_by: safeText(it?.paid_by ?? it?.paidBy ?? ''),
      };
    });

    return {
      needsCashAdvance,
      advanceItems: itemsPreview,
      advanceTotal: `Rp ${money(advanceTotalRaw)}`,
    };
  }, [needsCashAdvance, advance, trip, advanceItems]);

  /* ===================== pay permission ===================== */

  const advanceStatus = useMemo(() => up((advance as any)?.status), [advance]);

  const canPayAdvance = useMemo(() => {
    return !!advance && (advanceStatus === 'APPROVED' || advanceStatus === 'PENDING_PAYMENT');
  }, [advance, advanceStatus]);

  const subtitle = useMemo(() => `${fullNameEnrich(requesterFull)} • ${id}`, [requesterFull, id]);

  const startISO = useMemo(
    () => (trip as any)?.trip_detail?.start_date || (trip as any)?.start_date || '',
    [trip]
  );
  const endISO = useMemo(
    () => (trip as any)?.trip_detail?.end_date || (trip as any)?.end_date || '',
    [trip]
  );

  const periodeLabel = useMemo(() => {
    if (!startISO && !endISO) return '-';
    return `${fmtDateIDLong(startISO)} s/d ${fmtDateIDLong(endISO)}`;
  }, [startISO, endISO]);

  const handleBack = useCallback(() => router.back(), [router]);
  const onRefresh = useCallback(() => detail.mutate?.(), [detail]);

  const validatePayAdvance = useCallback(() => {
    const advanceId = safeText((advance as any)?.id);
    if (!advanceId) return 'Advance tidak ditemukan.';
    if (!paymentDate) return 'Tanggal pembayaran wajib diisi.';
    if (!paymentMethod) return 'Metode pembayaran wajib dipilih.';
    if (!payTo) return 'Pay To wajib dipilih.';
    if (payTo === 'EMPLOYEE' && !safeText(payToMemberId)) return 'Pay To Member wajib dipilih.';
    if (!paymentProofFile) return 'Bukti pembayaran wajib diunggah.';
    return '';
  }, [advance, paymentDate, paymentMethod, payTo, payToMemberId, paymentProofFile]);

  const doPayAdvance = useCallback(async () => {
    const err = validatePayAdvance();
    if (err) return toast.error(err);

    const advanceId = safeText((advance as any)?.id);

    const computedAmountDigits =
      onlyDigits(amount) ||
      String(
        Number((advance as any)?.approved_amount ?? 0) || Number((advance as any)?.amount ?? 0) || 0
      );

    try {
      await payAdvanceHook.payAdvance({
        advanceId,
        amount: computedAmountDigits,
        payment_method: paymentMethod,
        payment_date: paymentDate,
        payment_ref: safeText(paymentRef) || undefined,
        note: safeText(note) || undefined,
        pay_to: payTo,
        pay_to_member_id: payTo === 'EMPLOYEE' ? safeText(payToMemberId) : undefined,
        attachments: paymentProofFile ? [paymentProofFile] : [],
      });

      const payToText = payTo === 'EMPLOYEE' ? `EMPLOYEE • ${payToMemberName}` : 'COMPANY';
      toast.success(`Berhasil bayar advance (${payToText}).`);

      setPaymentProofFile(null);
      setConfirmOpen(false);
      await detail.mutate?.();
      router.push('/dinas/finance/pembayaran');
    } catch (e: any) {
      const msg =
        safeText(e?.response?.data?.message) ||
        safeText(e?.message) ||
        'Gagal melakukan pembayaran advance';
      toast.error(msg);
    }
  }, [
    validatePayAdvance,
    advance,
    amount,
    paymentDate,
    paymentMethod,
    payTo,
    payToMemberId,
    paymentProofFile,
    paymentRef,
    note,
    payAdvanceHook,
    detail,
    router,
    payToMemberName,
  ]);

  const openDraft = useCallback(() => {
    if (typeof window === 'undefined') return;
    window.open(`/business-trip/finance/${encodeId(String(id))}#draft`, '_blank');
  }, [id]);

  /* ===================== states render (AFTER ALL HOOKS) ===================== */

  if (!id) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-700">
        Param ID route tidak ditemukan. Pastikan nama segment route sesuai (misal `[id]` /
        `[dataId]` / `[requestId]`).
      </div>
    );
  }

  if (detail.loading) return <FinancePembayaranSkeleton />;

  if (detail.error) {
    const msg =
      safeText((detail.error as any)?.response?.data?.message) ||
      safeText((detail.error as any)?.message) ||
      safeText(detail.error) ||
      'Unknown error';

    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
        Gagal load detail pembayaran: {msg}
      </div>
    );
  }

  if (!trip) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
        Data tidak ditemukan.
      </div>
    );
  }

  const rootPaddingBottom = isMobile && canPayAdvance ? 'pb-28' : '';
  const advanceApprovedAmount =
    Number((advance as any)?.approved_amount ?? 0) || Number((advance as any)?.amount ?? 0) || 0;
  if (businessTripOneError || !businessTripOne) {
    return (
      <div className="space-y-4">
        <div className="rounded-3xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-700">
          Data Dinas tidak ditemukan.
        </div>
        <Button variant="outline-general" onClick={() => router.back}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Kembali
        </Button>
      </div>
    );
  }

  const desktopActions = (
    <div className="hidden flex-wrap gap-2 lg:flex" data-hide-on-print>
      <Button type="button" variant="outline-general" size="small" onClick={handleBack}>
        <ArrowLeft className="mr-2 h-4 w-4" />
        Kembali
      </Button>
      <Button variant="outline-general" onClick={openDraft}>
        <FileArchive className="mr-2 h-4 w-4" />
        Lihat Berkas
      </Button>
      {userByEmployee && (
        <PDFDownloadLink
          document={<BusinessTripPdfFinal user={userByEmployee} businessTrip={businessTripOne} />}
          fileName={`Dinas-${userByEmployee.nip}-${userByEmployee.first_name}${userByEmployee.last_name ? '-' + userByEmployee.last_name : ''}.pdf`}
        >
          {({ loading }) => (
            <Button variant="black" disabled={loading} className="h-10 w-full sm:w-auto">
              <Download className="mr-2 h-4 w-4" />
              {loading ? 'Menyiapkan…' : 'Download PDF'}
            </Button>
          )}
        </PDFDownloadLink>
      )}
    </div>
  );

  // ✅ NO HOOK HERE
  const amountDisplay = safeText(amount) ? money(amount) : '';

  return (
    <div className={`mx-auto w-full max-w-6xl space-y-4 px-3 sm:px-0 ${rootPaddingBottom}`}>
      {/* Desktop header */}
      <div className="hidden lg:block" data-hide-on-print>
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-semibold tracking-tight text-black">
                Detail Pembayaran Dinas (Finance)
              </h1>
              <span className={statusChipClass(tripStatus)}>{up(tripStatus)}</span>
            </div>
            <div className="text-sm font-semibold text-black/55">{subtitle}</div>
          </div>
          {desktopActions}
        </div>
      </div>

      {/* Mobile hero */}
      {isMobile ? (
        <MobileHeroCard
          title="Detail Pembayaran Dinas (Finance)"
          subtitle={subtitle}
          statusLabel={tripStatus}
          onBack={handleBack}
          onOpenDraft={openDraft}
          onRefresh={onRefresh}
          paymentQueue={type}
          attachmentsCount={attachments?.length || 0}
          refreshing={detail.isValidating}
        />
      ) : null}

      {/* Premium grid */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2" data-hide-on-print>
        {/* Left: Summary (MOBILE ONLY) */}
        <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)] lg:hidden">
          <SectionTitle icon={Users2} title="Ringkasan Request" subtitle="Info utama pembayaran" />

          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <InfoRow
              icon={Users2}
              label="Pengaju"
              value={fullNameEnrich(requesterFull)}
              wrap
              titleText={fullNameEnrich(requesterFull)}
            />
            <InfoRow
              icon={BadgeCheck}
              label="Position"
              value={posName(requesterFull)}
              wrap
              titleText={posName(requesterFull)}
            />
            <InfoRow
              icon={Building2}
              label="Company"
              value={companyName(requesterFull)}
              wrap
              titleText={companyName(requesterFull)}
            />
            <InfoRow
              icon={Users2}
              label="Division"
              value={deptName(requesterFull)}
              wrap
              titleText={deptName(requesterFull)}
            />
            <div className="sm:col-span-2">
              <InfoRow icon={CalendarDays} label="Periode" value={periodeLabel} wrap />
            </div>
          </div>
        </Card>

        {/* Right: Advance + Payment */}
        <Card className="w-full rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)] lg:col-span-2 lg:max-w-[980px] lg:justify-self-center xl:max-w-[1040px]">
          <div className="flex items-start justify-between gap-3">
            <SectionTitle icon={Wallet} title="Cash Advance" subtitle="Siap dibayar" />
            <span className={statusChipClass((advance as any)?.status)}>
              {up((advance as any)?.status || '-')}
            </span>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <InfoRow
              icon={Wallet}
              label="Approved Amount"
              value={`Rp ${money(advanceApprovedAmount)}`}
              wrap
              titleText={`Rp ${money(advanceApprovedAmount)}`}
            />
            <InfoRow
              icon={ReceiptText}
              label="Needs Cash Advance"
              value={needsCashAdvance ? 'YES' : 'NO'}
              wrap
            />
          </div>

          {/* payment inputs */}
          <div className="mt-4 rounded-3xl border border-black/10 bg-black/[0.03] p-3">
            <div className="text-[11px] font-semibold text-black/45">Payment Input</div>

            {/* ✅ FIX: define base grid cols to avoid overflow/offside */}
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="min-w-0 space-y-1">
                <div className="text-xs font-semibold text-black/55">Metode</div>
                <Select
                  value={paymentMethod}
                  onValueChange={(v) => setPaymentMethod(v as PaymentMethod)}
                >
                  <SelectTrigger className="h-11 w-full min-w-0 rounded-2xl border border-black/10 bg-white shadow-sm">
                    <SelectValue placeholder="Pilih metode" />
                  </SelectTrigger>
                  <SelectContent className="w-[var(--radix-select-trigger-width)] max-w-[calc(100vw-24px)]">
                    <SelectItem value="TRANSFER">TRANSFER</SelectItem>
                    <SelectItem value="CASH">CASH</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="min-w-0 space-y-1">
                <div className="text-xs font-semibold text-black/55">Tanggal</div>
                <Input
                  type="date"
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                  className="h-11 w-full min-w-0 rounded-2xl border border-black/10 bg-white shadow-sm"
                />
              </div>

              <div className="min-w-0 space-y-1 sm:col-span-2">
                <div className="text-xs font-semibold text-black/55">Referensi (opsional)</div>
                <Input
                  value={paymentRef}
                  onChange={(e) => setPaymentRef(e.target.value)}
                  className="h-11 w-full min-w-0 rounded-2xl border border-black/10 bg-white shadow-sm"
                  placeholder="No. transfer / catatan referensi"
                />
              </div>

              <div className="min-w-0 space-y-1 sm:col-span-2">
                <div className="text-xs font-semibold text-black/55">Nominal (opsional)</div>
                <Input
                  value={amountDisplay}
                  onChange={(e) => setAmount(onlyDigits(e.target.value))}
                  placeholder="Kosong = otomatis dari approved amount"
                  className="h-11 w-full min-w-0 rounded-2xl border border-black/10 bg-white shadow-sm"
                  inputMode="numeric"
                />
                <div className="text-[11px] font-semibold text-black/45">
                  Format otomatis: 100000 → 100.000
                </div>
              </div>

              <div className="min-w-0 space-y-1 sm:col-span-2">
                <div className="text-xs font-semibold text-black/55">Catatan (opsional)</div>
                <Textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="min-h-[92px] w-full min-w-0 rounded-2xl border border-black/10 bg-white shadow-sm"
                  placeholder="Tambahkan catatan bila diperlukan"
                />
              </div>
            </div>
          </div>

          {/* pay-to + file */}
          <div className="mt-4 rounded-3xl border border-black/10 bg-black/[0.03] p-3">
            <div className="text-[11px] font-semibold text-black/45">Pay To & Proof</div>

            {/* ✅ FIX: define base grid cols + min-w-0 to avoid overflow/offside */}
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="min-w-0 space-y-1">
                <div className="text-xs font-semibold text-black/55">Pay To</div>
                <Select
                  value={String(payTo)}
                  onValueChange={(v) => {
                    setPayTo(v as PayTo);
                    if (v === 'COMPANY') setPayToMemberId('');
                  }}
                >
                  <SelectTrigger className="h-11 w-full min-w-0 rounded-2xl border border-black/10 bg-white shadow-sm">
                    <SelectValue placeholder="Pilih Pay To" />
                  </SelectTrigger>
                  <SelectContent className="w-[var(--radix-select-trigger-width)] max-w-[calc(100vw-24px)]">
                    <SelectItem value="EMPLOYEE">EMPLOYEE</SelectItem>
                    <SelectItem value="COMPANY">COMPANY</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="min-w-0 space-y-1">
                <div className="text-xs font-semibold text-black/55">Pay To Member</div>
                <Select
                  value={safeText(payToMemberId)}
                  onValueChange={(v) => setPayToMemberId(v)}
                  disabled={payTo !== 'EMPLOYEE'}
                >
                  <SelectTrigger className="h-11 w-full min-w-0 rounded-2xl border border-black/10 bg-white shadow-sm">
                    <SelectValue placeholder={payTo !== 'EMPLOYEE' ? '—' : 'Pilih member'} />
                  </SelectTrigger>

                  {/* ✅ clamp dropdown width too (long names won’t force overflow) */}
                  <SelectContent className="w-[var(--radix-select-trigger-width)] max-w-[calc(100vw-24px)]">
                    {membersFull.map((m: any) => {
                      const mid = safeText(m?.id);
                      const name = m?.user ? fullNameEnrich(m.user) : safeText(m?.name) || '-';
                      const role = safeText(m?.role);
                      const label = `${name}${role ? ` (${role})` : ''}`;

                      return (
                        <SelectItem key={mid} value={mid} className="max-w-full">
                          <span className="block max-w-full truncate">{label}</span>
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>

              <div className="min-w-0 space-y-1 sm:col-span-2">
                <div className="text-xs font-semibold text-black/55">Bukti Pembayaran</div>

                {!paymentProofFile ? (
                  <label className="flex w-full min-w-0 cursor-pointer items-center justify-between gap-3 rounded-2xl border border-black/10 bg-white p-3 shadow-sm hover:bg-black/[0.02]">
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[13px] font-semibold text-black">
                        Upload file
                      </div>
                      <div className="mt-0.5 truncate text-[11px] font-semibold text-black/45">
                        PNG/JPG/PDF • max sesuai server
                      </div>
                    </div>

                    <Badge variant="outline" size="small" className="shrink-0">
                      <Paperclip className="h-3.5 w-3.5" />
                      Choose
                    </Badge>

                    <input
                      type="file"
                      className="hidden"
                      accept="image/*,application/pdf"
                      onChange={(e) => {
                        const f = e.target.files?.[0] || null;
                        setPaymentProofFile(f);
                      }}
                    />
                  </label>
                ) : (
                  <div className="flex w-full min-w-0 flex-col gap-2 rounded-2xl border border-black/10 bg-white p-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 flex-1 overflow-hidden">
                      <div className="truncate text-[13px] font-semibold text-black">
                        {paymentProofFile.name}
                      </div>
                      <div className="mt-0.5 truncate text-[11px] font-semibold text-black/45">
                        {Math.round(paymentProofFile.size / 1024)} KB
                      </div>
                    </div>

                    <Button
                      type="button"
                      variant="outline-general"
                      size="small"
                      className="shrink-0 rounded-2xl"
                      onClick={() => setPaymentProofFile(null)}
                    >
                      <X className="mr-2 h-4 w-4" />
                      Remove
                    </Button>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-3 hidden flex-wrap gap-2 lg:flex">
              <Button
                type="button"
                variant="black"
                className="h-11 rounded-2xl"
                onClick={() => setConfirmOpen(true)}
                disabled={!canPayAdvance || payAdvanceHook.paying}
              >
                <CreditCard className="mr-2 h-4 w-4" />
                Pay Advance
              </Button>
            </div>
          </div>
        </Card>
      </div>

      {/* Lampiran list (MOBILE ONLY) */}
      <Card
        id="attachments"
        className="rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)] lg:hidden"
        data-hide-on-print
      >
        <SectionTitle icon={Paperclip} title="Lampiran" subtitle="Berkas pendukung pengajuan" />

        {attachments.length === 0 ? (
          <div className="mt-3 rounded-2xl border border-black/10 bg-black/[0.03] p-3 text-[12px] font-semibold text-black/60">
            Tidak ada lampiran.
          </div>
        ) : (
          <div className="mt-3 space-y-2">
            {attachments.map((a: any, idx: number) => (
              <button
                key={`${a.url}-${idx}`}
                type="button"
                className="flex w-full min-w-0 items-start gap-3 rounded-2xl border border-black/10 bg-white p-3 text-left shadow-sm hover:bg-black/[0.02]"
                onClick={() => {
                  if (typeof window === 'undefined') return;
                  window.open(a.url, '_blank');
                }}
              >
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-semibold break-all text-black">
                    {safeText(a.name) || `Lampiran ${idx + 1}`}
                  </div>
                  <div className="mt-0.5 text-[11px] font-semibold break-words text-black/45">
                    {safeText(a.mime) || 'file'}
                  </div>
                </div>

                <Badge variant="outline" size="small" className="shrink-0 self-center">
                  Open
                </Badge>
              </button>
            ))}
          </div>
        )}

        {report ? (
          <div className="mt-4 rounded-3xl border border-black/10 bg-black/[0.03] p-3">
            <div className="text-[11px] font-semibold text-black/45">Report</div>
            <div className="mt-2 text-[13px] font-semibold text-black">
              {safeText(report.summary) || '-'}
            </div>
            {safeText(report.detail) ? (
              <div className="mt-1 text-[12px] font-semibold break-words whitespace-normal text-black/60">
                {safeText(report.detail)}
              </div>
            ) : null}
          </div>
        ) : null}
      </Card>

      {/* Confirm dialog */}
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent className="rounded-3xl border border-black/10 bg-white shadow-[0_18px_55px_rgba(0,0,0,0.12)] sm:max-w-[720px]">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-black">
              Konfirmasi Pembayaran Advance
            </AlertDialogTitle>

            <AlertDialogDescription asChild>
              <div>
                <div className="text-black/55">Pastikan data pembayaran sudah benar.</div>

                <section className="mt-3 space-y-2 text-xs text-slate-700">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Metode</span>
                    <span className="font-semibold text-black">{paymentMethod}</span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Tanggal</span>
                    <span className="font-semibold text-black">{paymentDate}</span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Nominal</span>
                    <span className="font-semibold text-black">
                      Rp{' '}
                      {money(
                        onlyDigits(amount) ||
                          ((advance as any)?.approved_amount ?? (advance as any)?.amount ?? 0)
                      )}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Pay To</span>
                    <span className="font-semibold text-black">{String(payTo)}</span>
                  </div>

                  {payTo === 'EMPLOYEE' ? (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500">Pay To Member</span>
                      <span className="font-semibold text-black">{payToMemberName}</span>
                    </div>
                  ) : null}

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Proof</span>
                    <span className="font-semibold text-black">
                      {paymentProofFile ? paymentProofFile.name : '-'}
                    </span>
                  </div>
                </section>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel
              className="rounded-2xl border border-black/10 bg-white font-semibold text-black hover:bg-black/[0.03]"
              disabled={payAdvanceHook.paying}
            >
              Batal
            </AlertDialogCancel>

            <AlertDialogAction
              className="rounded-2xl bg-black font-semibold text-white hover:bg-[#3C3C3D]"
              disabled={payAdvanceHook.paying}
              onClick={doPayAdvance}
            >
              {payAdvanceHook.paying ? 'Memproses...' : 'Ya, Bayar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Desktop only: PRINT preview forms */}
      {!isMobile ? (
        <Card className="border-slate-200 p-0">
          <div className="bg-white px-4 py-6 sm:px-10 sm:py-10">
            <div id="draft">
              <FormCetakSuratTugas draft={suratDraft as any} />
            </div>

            <div id="berkas" className="mt-6">
              <FormLampiranDinas
                draft={lampiranDraft as any}
                attachments={attachments}
                report={report}
                editableNotes={false}
              />
            </div>
          </div>
        </Card>
      ) : null}

      {/* Mobile sticky pay bar */}
      {isMobile && canPayAdvance ? (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-black/10 bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/70 lg:hidden">
          <div className="mx-auto w-full max-w-6xl px-4 py-3 pb-[calc(12px+env(safe-area-inset-bottom))]">
            <div className="grid grid-cols-2 gap-3">
              {/* PAY ADVANCE */}
              <Button
                type="button"
                variant="black"
                className="h-12 w-full rounded-2xl"
                onClick={() => setConfirmOpen(true)}
                disabled={payAdvanceHook.paying}
              >
                <CreditCard className="mr-2 h-4 w-4" />
                Pay Advance
              </Button>

              {/* DOWNLOAD PDF */}
              {userByEmployee ? (
                <PDFDownloadLink
                  document={
                    <BusinessTripPdfFinal user={userByEmployee} businessTrip={businessTripOne} />
                  }
                  fileName={`Dinas-${userByEmployee.nip}-${userByEmployee.first_name}${
                    userByEmployee.last_name ? '-' + userByEmployee.last_name : ''
                  }.pdf`}
                >
                  {({ loading }) => (
                    <Button
                      variant="outline-black"
                      disabled={loading}
                      className="h-12 w-full rounded-2xl"
                    >
                      <Download className="mr-2 h-4 w-4" />
                      {loading ? 'Menyiapkan…' : 'Download'}
                    </Button>
                  )}
                </PDFDownloadLink>
              ) : (
                <Button disabled className="h-12 w-full rounded-2xl opacity-50">
                  Download
                </Button>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
