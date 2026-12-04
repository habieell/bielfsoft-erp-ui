// ui-hris/src/features/dinas/finance/realization-payment/components/dynamic-section/FinanceRealizationPayDynamicSection.tsx

'use client';
import { HRIS_CDN_BASE } from '@/config-global';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import Image from 'next/image';
import { toast } from 'sonner';
import {
  Wallet,
  Paperclip,
  RotateCcw,
  CalendarDays,
  CreditCard,
  FileText,
  ShieldCheck,
  BadgeCheck,
  ArrowLeft,
} from 'lucide-react';

import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import FinanceHeader from '@/features/dinas/finance/pengajuan/components/FinanceHeader';

import FormCetakSuratTugas from '@/features/dinas/pengajuan/components/add/FormCetakSuratTugas';
import FormLampiranDinas from '@/features/dinas/pengajuan/components/add/FormLampiranDinas';
import { mapTripToSuratTugasDraft } from '@/features/dinas/pengajuan/hooks/mapTripToSuratTugasDraft';

import { useEmployeesByEmployee } from '@/features/dinas/finance/pembayaran/hooks/useEmployeesByEmployee';
import {
  buildUserMap,
  enrichLiteUser,
  fullName as fullNameEnrich,
  pickCompany,
  pickDepartment,
  pickPosition,
} from '@/features/dinas/finance/pembayaran/utils/user-enrich';

import { getMe } from '@/api/employee';

import { useFinanceRealizationPaymentDetail } from '../../hooks/useFinanceRealizationPaymentDetail';
import { useFinanceRealizationPaymentAction } from '../../hooks/useFinanceRealizationPaymentAction';

/* ================= helpers ================= */

function safeText(v: unknown) {
  return String(v ?? '').trim();
}
function up(v: unknown) {
  return safeText(v).toUpperCase();
}
function money(v: unknown) {
  const n = Number(v);
  if (!Number.isFinite(n)) return '0';
  return new Intl.NumberFormat('id-ID').format(n);
}
function toIntFromInput(v: string) {
  const raw = String(v ?? '').replace(/[^\d]/g, '');
  const n = Number(raw || 0);
  return Number.isFinite(n) ? n : 0;
}
function formatRupiah(v: string | number) {
  const n = Number(String(v).replace(/[^\d]/g, ''));
  if (!Number.isFinite(n) || n <= 0) return '';
  return new Intl.NumberFormat('id-ID').format(n);
}
function fmtTanggalID(v: unknown) {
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

function statusVariant(status?: unknown) {
  const s = up(status);
  if (s === 'APPROVED') return 'success';
  if (s === 'PAID' || s === 'DISBURSED') return 'blue';
  if (s === 'REALIZED' || s === 'VERIFIED') return 'success';
  if (s === 'SUBMITTED') return 'purple';
  if (s === 'REJECTED') return 'danger';
  if (s === 'PENDING' || s === 'PENDING_REALIZATION') return 'pending';
  return 'outline';
}

/* ===== data pickers ===== */

function getRequester(trip: any) {
  const t: any = trip as any;
  return (t?.requester as any) || t?.user || t?.requester || t?.requester_user || null;
}

function pickAdvance(trip: any) {
  const t: any = trip as any;
  return (Array.isArray(t?.trip_advances) ? t.trip_advances?.[0] : null) || null;
}

function pickRealizationExpense(trip: any) {
  const t: any = trip as any;
  const arr = Array.isArray(t?.trip_expenses) ? t.trip_expenses : [];
  return arr.find((x: any) => Boolean(x?.is_realization)) || null;
}

/* ===== attachments for print + sidebar ===== */

type AttachmentLite = { url: string; name: string; mime?: string };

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
function pickAttachments(trip: any): AttachmentLite[] {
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
      } as AttachmentLite;
    })
    .filter((x: AttachmentLite) => !!x.url);
}

/* ================= UI atoms ================= */

function AvatarMini({ src, name }: { src?: string; name: string }) {
  return (
    <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full bg-black/10">
      <Image
        src={src || '/images/avatar.svg'}
        alt={name}
        width={44}
        height={44}
        className="h-11 w-11 object-cover"
      />
    </div>
  );
}

function StatTile({
  icon: Icon,
  label,
  value,
  strong,
}: {
  icon: any;
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div className="flex min-w-0 items-start gap-2 rounded-3xl border border-black/10 bg-white px-3 py-2 shadow-[0_10px_30px_rgba(0,0,0,0.04)]">
      <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-black/[0.04]">
        <Icon className="h-4 w-4 text-black/60" />
      </span>
      <div className="min-w-0">
        <div className="text-[11px] font-semibold text-black/45">{label}</div>
        <div
          className={[
            'mt-0.5 truncate text-[14px] font-semibold tabular-nums',
            strong ? 'text-black' : 'text-black/80',
          ].join(' ')}
          title={value}
        >
          {value}
        </div>
      </div>
    </div>
  );
}

function PremiumPanel({
  icon: Icon,
  title,
  desc,
  right,
}: {
  icon: any;
  title: string;
  desc?: string;
  right?: React.ReactNode;
}) {
  return (
    <div className="border-b border-black/10 bg-black/[0.03] px-4 py-4 sm:px-6">
      <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-black">
            <Icon className="h-5 w-5 text-white" />
          </span>

          <div className="min-w-0">
            <div className="text-[15px] font-semibold tracking-tight text-black">{title}</div>
            {desc ? (
              <div className="mt-0.5 text-xs leading-snug font-medium text-black/45">{desc}</div>
            ) : null}
          </div>
        </div>

        {right ? (
          <div className="w-full min-w-0 sm:w-auto sm:shrink-0">
            <div className="flex flex-wrap items-center gap-2 sm:justify-end">{right}</div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function KVGrid({ items }: { items: Array<{ k: string; v: React.ReactNode }> }) {
  return (
    <div className="grid min-w-0 grid-cols-[92px_1fr] gap-x-3 gap-y-2 text-sm">
      {items.map((it, idx) => (
        <div key={`${it.k}-${idx}`} className="contents">
          <div className="text-black/45">{it.k}</div>
          <div className="min-w-0 font-semibold break-all text-black">{it.v}</div>
        </div>
      ))}
    </div>
  );
}

/* ================= component ================= */

export default function FinanceRealizationPayDynamicSection() {
  const router = useRouter();
  const params = useParams();
  const search = useSearchParams();

  const id = useMemo(() => {
    const p: any = params as any;
    return safeText(p?.id || p?.dataId || p?.requestId || p?.tripId);
  }, [params]);

  const fromType = safeText(search?.get('type')); // optional

  const goBackToList = useCallback(() => {
    router.push('/dinas/finance/realization-payment');
  }, [router]);

  const {
    trip,
    primaryAdvance,
    realizationExpenses,
    detailLoading,
    detailIsValidating,
    detailError,
    detailMutate,
  } = useFinanceRealizationPaymentDetail(id);

  const advance = useMemo(
    () => primaryAdvance || (trip ? pickAdvance(trip) : null),
    [primaryAdvance, trip]
  );

  const advanceId = useMemo(() => safeText((advance as any)?.id), [advance]);
  const requesterLite = useMemo(() => (trip ? getRequester(trip) : null), [trip]);
  const tripStatus = useMemo(() => safeText((trip as any)?.status) || '-', [trip]);
  const realizationExpense = useMemo(() => pickRealizationExpense(trip), [trip]);

  const alreadyPaid = useMemo(() => {
    if (!trip || !advanceId) return false;
    const pays = Array.isArray((trip as any)?.trip_finance_payments)
      ? (trip as any).trip_finance_payments
      : [];
    return pays.some(
      (p: any) => up(p?.kind) === 'REALIZATION' && safeText(p?.advance_id) === advanceId
    );
  }, [trip, advanceId]);

  const suggestedAmount = useMemo(() => {
    const diff = Number((advance as any)?.difference_amount ?? NaN);
    if (Number.isFinite(diff) && diff > 0) return diff;

    const exp = Number((realizationExpense as any)?.expense_amount ?? NaN);
    if (Number.isFinite(exp) && exp > 0) return exp;

    return 0;
  }, [advance, realizationExpense]);

  /* ================= form state ================= */

  const [amount, setAmount] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<'TRANSFER' | 'CASH' | string>('TRANSFER');
  const [paymentDate, setPaymentDate] = useState<string>(() => {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  });

  const [paymentRef, setPaymentRef] = useState<string>('');
  const [payTo, setPayTo] = useState<'EMPLOYEE' | 'COMPANY' | string>('COMPANY');
  const [payToMemberId, setPayToMemberId] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [files, setFiles] = useState<File[]>([]);

  useEffect(() => {
    if (!detailLoading && suggestedAmount > 0 && !amount)
      setAmount(String(Math.trunc(suggestedAmount)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detailLoading, suggestedAmount]);

  useEffect(() => {
    if (payTo === 'COMPANY') setPayToMemberId('');
  }, [payTo]);

  /* ================= action ================= */

  const { payRealization } = useFinanceRealizationPaymentAction();
  const [submitting, setSubmitting] = useState(false);

  const validate = useCallback(() => {
    if (!id) return 'ID request tidak ditemukan.';
    if (!advanceId) return 'Advance ID tidak ditemukan di detail.';
    if (alreadyPaid) return 'Realisasi ini sudah pernah dibayar. Halaman ini read-only.';
    if (toIntFromInput(amount) <= 0) return 'Amount wajib diisi.';
    if (!safeText(paymentMethod)) return 'Payment method wajib diisi.';
    if (!safeText(paymentDate)) return 'Payment date wajib diisi.';
    if (!safeText(payTo)) return 'Pay to wajib diisi.';
    if (payTo !== 'COMPANY' && !safeText(payToMemberId))
      return 'pay_to_member_id wajib kalau EMPLOYEE.';
    if (!files.length) return 'Upload minimal 1 attachment bukti transfer.';
    return '';
  }, [
    id,
    advanceId,
    alreadyPaid,
    amount,
    paymentMethod,
    paymentDate,
    payTo,
    payToMemberId,
    files.length,
  ]);

  const errMsg = useMemo(() => validate(), [validate]);

  const onSubmitPay = useCallback(async () => {
    const err = validate();
    if (err) return toast.error(err);

    setSubmitting(true);
    try {
      await payRealization({
        advanceId,
        amount: toIntFromInput(amount),
        payment_method: paymentMethod,
        payment_date: paymentDate,
        payment_ref: safeText(paymentRef) || null,
        pay_to: payTo,
        pay_to_member_id: payTo === 'COMPANY' ? null : safeText(payToMemberId) || null,
        note: safeText(note) || null,
        attachments: files,
      });

      toast.success('Pembayaran realisasi berhasil.');
      goBackToList();
    } catch (e: any) {
      const msg =
        safeText(e?.response?.data?.message) || safeText(e?.message) || 'Gagal bayar realisasi';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  }, [
    validate,
    payRealization,
    advanceId,
    amount,
    paymentMethod,
    paymentDate,
    paymentRef,
    payTo,
    payToMemberId,
    note,
    files,
    goBackToList,
  ]);

  /* ===================== Enrichment (sidebar + print) ===================== */

  const employees = useEmployeesByEmployee();
  const userMap = useMemo(() => buildUserMap((employees.data || []) as any[]), [employees.data]);
  const enrichUser = useCallback((u: any) => enrichLiteUser(u, userMap) || u, [userMap]);

  const approvals = useMemo(() => {
    const t: any = trip as any;
    return Array.isArray(t?.approvals) ? t.approvals : [];
  }, [trip]);

  const managerLite = useMemo(() => {
    const hit = (approvals as any[]).find((a: any) => up(a?.approver_level) === 'MANAGER');
    return hit?.approver || null;
  }, [approvals]);

  const hrLite = useMemo(() => {
    const hit = (approvals as any[]).find((a: any) => up(a?.approver_level) === 'HR');
    return hit?.approver || null;
  }, [approvals]);

  const financeLite = useMemo(() => {
    const hit = (approvals as any[]).find((a: any) => up(a?.approver_level) === 'FINANCE');
    return hit?.approver || null;
  }, [approvals]);

  const requesterFull = useMemo(() => enrichUser(requesterLite), [enrichUser, requesterLite]);
  const managerFull = useMemo(() => enrichUser(managerLite), [enrichUser, managerLite]);
  const hrFull = useMemo(() => enrichUser(hrLite), [enrichUser, hrLite]);
  const financeFull = useMemo(() => enrichUser(financeLite), [enrichUser, financeLite]);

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

  const meFull = useMemo(() => enrichUser(me), [enrichUser, me]);

  /* ===================== Print drafts ===================== */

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

    draft = { ...draft, startDate: fmtTanggalID(startRaw), endDate: fmtTanggalID(endRaw) };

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
        atasanName: '........................................',
        atasanDivision: '-',
        atasanPosition: '-',
        atasanBusinessUnit: '-',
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

    const fin = meFull || financeFull;
    if (fin) {
      draft = {
        ...draft,
        financeName: fullNameEnrich(fin),
        financeDivision: deptName(fin),
        financePosition: posName(fin),
        financeBusinessUnit: companyName(fin),
      };
    } else {
      draft = {
        ...draft,
        financeName: '........................................',
        financeDivision: '-',
        financePosition: '-',
        financeBusinessUnit: '-',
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
      approvedFinance: true,
    };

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
    const items = Array.isArray((advance as any)?.items) ? (advance as any)?.items : [];

    const advanceTotalRaw =
      Number((advance as any)?.approved_amount ?? 0) ||
      items.reduce((acc: number, it: any) => acc + Number(it?.amount || 0), 0);

    const itemsPreview = items.map((it: any, idx: number) => ({
      id: String(it?.id ?? idx),
      label: safeText(it?.label || it?.name || '-'),
      amount: Number(it?.amount ?? it?.requested_amount ?? 0) || 0,
      approved_amount: Number(it?.approved_amount ?? it?.amount_approved ?? 0) || 0,
      realized_amount: Number(it?.realized_amount ?? 0) || 0,
      paid_amount: Number(it?.paid_amount ?? 0) || 0,
      paid_by: safeText(it?.paid_by ?? ''),
    }));

    return {
      needsCashAdvance: true,
      advanceItems: itemsPreview,
      advanceTotal: `Rp ${money(advanceTotalRaw)}`,
    };
  }, [advance]);

  const attachments = useMemo(() => (trip ? pickAttachments(trip) : []), [trip]);

  const report = useMemo(() => {
    const r = (trip as any)?.report ?? (trip as any)?.trip_report ?? null;
    if (!r) return undefined;
    return { summary: r?.summary ?? '', detail: r?.detail ?? r?.note ?? '' };
  }, [trip]);

  /* ================= render states ================= */

  if (!id) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm font-semibold text-amber-700">
        Param ID route tidak ditemukan. Pastikan segment route <b>[id]</b> benar.
      </div>
    );
  }

  if (detailLoading) {
    return (
      <div className="space-y-4">
        <div className="h-10 w-1/2 rounded-lg bg-slate-200" />
        <div className="h-40 rounded-2xl bg-slate-200" />
        <div className="h-64 rounded-2xl bg-slate-200" />
      </div>
    );
  }

  if (detailError) {
    const msg =
      safeText((detailError as any)?.response?.data?.message) ||
      safeText((detailError as any)?.message) ||
      safeText(detailError) ||
      'Unknown error';

    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-700">
        Gagal load detail pembayaran realisasi: {msg}
      </div>
    );
  }

  if (!trip) {
    return (
      <div className="rounded-3xl border border-black/10 bg-white p-6 text-sm font-semibold text-black/55 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
        Data tidak ditemukan.
      </div>
    );
  }

  /* ================= UI ================= */

  const name = fullNameEnrich(requesterFull);
  const shortId = id ? `${id.slice(0, 8)}…${id.slice(-6)}` : '';
  const subtitle = `${name} • ${shortId}`;

  const approvedAmount = (advance as any)?.approved_amount;
  const realizedAmount = (advance as any)?.realized_amount;
  const diffAmount = (advance as any)?.difference_amount;
  const diffDir = safeText((advance as any)?.difference_direction);

  const requesterAvatar =
    (requesterFull as any)?.photo_url ||
    (requesterFull as any)?.avatar_url ||
    (requesterFull as any)?.avatar ||
    (requesterFull as any)?.profile_photo ||
    undefined;

  return (
    <div className="mx-auto w-full max-w-7xl min-w-0 space-y-4 px-3 pb-32 sm:px-4 sm:pb-0 lg:px-0">
      <FinanceHeader
        id={id}
        title="Pay Realization (Finance)"
        subtitle={subtitle}
        statusLabel={tripStatus}
        statusClassName=""
        onBack={() => router.back()}
        onRefresh={() => detailMutate?.()}
        disableRefresh={detailIsValidating || submitting}
        isRefreshing={detailIsValidating}
      />

      <div className="flex min-w-0 flex-col gap-4 2xl:flex-row" data-hide-on-print>
        {/* LEFT */}
        <div className="order-2 min-w-0 flex-1 space-y-4 lg:order-1">
          <Card className="w-full min-w-0 overflow-hidden rounded-3xl border border-black/10 bg-white p-0 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
            <PremiumPanel
              icon={ShieldCheck}
              title="Ringkasan Pembayaran"
              desc="Verified → siap dibayarkan (anti double payment aktif)"
              right={
                <>
                  <Badge
                    className="whitespace-nowrap"
                    variant={statusVariant(tripStatus) as any}
                    size="small"
                  >
                    {tripStatus}
                  </Badge>
                  <Badge
                    className="whitespace-nowrap"
                    variant={
                      statusVariant(up((advance as any)?.realization_status || 'VERIFIED')) as any
                    }
                    size="small"
                  >
                    {safeText((advance as any)?.realization_status || 'VERIFIED')}
                  </Badge>
                </>
              }
            />

            <div className="px-4 py-4 sm:px-6">
              <div className="grid gap-2 sm:grid-cols-3">
                <StatTile
                  icon={Wallet}
                  label="Advance Disetujui"
                  value={`Rp ${money(approvedAmount)}`}
                  strong
                />
                <StatTile
                  icon={Wallet}
                  label="Realisasi"
                  value={`Rp ${money(realizedAmount)}`}
                  strong
                />
                <StatTile
                  icon={FileText}
                  label="Selisih"
                  value={
                    diffAmount == null
                      ? '-'
                      : `${diffDir ? `${diffDir}: ` : ''}Rp ${money(diffAmount)}`
                  }
                  strong
                />
              </div>

              {alreadyPaid ? (
                <div className="mt-3 rounded-2xl border border-blue-200 bg-blue-50 p-3 text-xs font-semibold text-blue-800">
                  Pembayaran REALIZATION untuk advance ini sudah tercatat. Form dikunci untuk
                  mencegah double payment.
                </div>
              ) : null}

              {fromType ? (
                <div className="mt-3 text-[11px] font-medium text-black/45">
                  Query type:{' '}
                  <span className="font-mono font-semibold text-black/60">{fromType}</span>
                </div>
              ) : null}

              {realizationExpenses?.length ? (
                <div className="mt-2 text-[11px] font-medium text-black/45">
                  Ada expense realization:{' '}
                  <span className="font-semibold text-black/70">{realizationExpenses.length}</span>{' '}
                  record
                </div>
              ) : null}
            </div>
          </Card>

          {/* PAYMENT FORM */}
          <Card className="w-full min-w-0 overflow-hidden rounded-3xl border border-black/10 bg-white p-0 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
            <PremiumPanel
              icon={CreditCard}
              title="Form Pembayaran"
              desc="Isi detail pembayaran dan upload bukti (wajib)."
              right={
                alreadyPaid ? (
                  <Badge variant="blue" size="small" className="whitespace-nowrap">
                    <BadgeCheck className="mr-1 h-3.5 w-3.5" />
                    Paid
                  </Badge>
                ) : (
                  <Badge variant="outline" size="small" className="whitespace-nowrap">
                    Ready
                  </Badge>
                )
              }
            />

            <div className="px-4 py-4 sm:px-6">
              <div className="grid min-w-0 gap-4 lg:grid-cols-2">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-black/70">Jumlah</div>
                  <Input
                    value={formatRupiah(amount)}
                    onChange={(e) => setAmount(e.target.value.replace(/[^\d]/g, ''))}
                    placeholder="0"
                    inputMode="numeric"
                    className="mt-2 h-11 w-full rounded-2xl text-left font-semibold tabular-nums"
                    disabled={submitting || alreadyPaid}
                  />
                  <div className="mt-1 text-[11px] font-medium text-black/40">
                    Disarankan:{' '}
                    <span className="font-semibold text-black/60">Rp {money(suggestedAmount)}</span>
                  </div>
                </div>

                <div className="min-w-0">
                  <div className="text-sm font-semibold text-black/70">Metode Pembayaran</div>
                  <Select
                    value={paymentMethod}
                    onValueChange={(v) => setPaymentMethod(v)}
                    disabled={submitting || alreadyPaid}
                  >
                    <SelectTrigger className="mt-2 h-11 w-full rounded-2xl">
                      <SelectValue placeholder="Pilih metode" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="TRANSFER">TRANSFER</SelectItem>
                      <SelectItem value="CASH">CASH</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="min-w-0">
                  <div className="text-sm font-semibold text-black/70">Tanggal Pembayaran</div>
                  <div className="relative mt-2">
                    <CalendarDays className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-black/35" />
                    <Input
                      type="date"
                      value={paymentDate}
                      onChange={(e) => setPaymentDate(e.target.value)}
                      className="h-11 w-full rounded-2xl pl-9"
                      disabled={submitting || alreadyPaid}
                    />
                  </div>
                </div>

                <div className="min-w-0">
                  <div className="text-sm font-semibold text-black/70">
                    Referensi Pembayaran (opsional)
                  </div>
                  <Input
                    value={paymentRef}
                    onChange={(e) => setPaymentRef(e.target.value)}
                    placeholder="MBCA2143210XYZ"
                    className="mt-2 h-11 w-full rounded-2xl"
                    disabled={submitting || alreadyPaid}
                  />
                </div>

                <div className="min-w-0">
                  <div className="text-sm font-semibold text-black/70">Bayar Ke</div>
                  <Select
                    value={payTo}
                    onValueChange={(v) => setPayTo(v as any)}
                    disabled={submitting || alreadyPaid}
                  >
                    <SelectTrigger className="mt-2 h-11 w-full rounded-2xl">
                      <SelectValue placeholder="EMPLOYEE / COMPANY" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="COMPANY">PERUSAHAAN</SelectItem>
                      <SelectItem value="EMPLOYEE">KARYAWAN</SelectItem>
                    </SelectContent>
                  </Select>
                  <div className="mt-1 text-[11px] font-medium text-black/40">
                    EMPLOYEE | COMPANY
                  </div>
                </div>

                <div className="min-w-0">
                  <div className="text-sm font-semibold text-black/70">pay_to_member_id</div>
                  <Input
                    value={payToMemberId}
                    onChange={(e) => setPayToMemberId(e.target.value)}
                    placeholder="UUID member (kalau EMPLOYEE)"
                    className="mt-2 h-11 w-full rounded-2xl font-mono text-[12px]"
                    disabled={submitting || alreadyPaid || payTo === 'COMPANY'}
                  />
                </div>
              </div>

              <div className="mt-4 grid min-w-0 gap-4 lg:grid-cols-2">
                <Card className="w-full min-w-0 rounded-3xl border border-black/10 bg-white p-4 shadow-[0_10px_30px_rgba(0,0,0,0.04)]">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-black">
                      <FileText className="h-4 w-4 text-white" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-black">Catatan</div>
                      <div className="text-xs font-medium text-black/45">Opsional</div>
                    </div>
                  </div>

                  <Textarea
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className="mt-3 min-h-[120px] w-full rounded-2xl"
                    placeholder="Tulis catatan..."
                    disabled={submitting || alreadyPaid}
                  />
                </Card>

                <Card className="w-full min-w-0 rounded-3xl border border-black/10 bg-white p-4 shadow-[0_10px_30px_rgba(0,0,0,0.04)]">
                  <div className="flex min-w-0 items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-black">
                        <Paperclip className="h-4 w-4 text-white" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-black">Upload Bukti</div>
                        <div className="text-xs font-medium text-black/45">Wajib</div>
                      </div>
                    </div>
                    <Badge variant="danger" size="small" className="whitespace-nowrap">
                      Required
                    </Badge>
                  </div>

                  <div className="mt-3 space-y-3">
                    <input
                      type="file"
                      multiple
                      className="block w-full max-w-full text-sm"
                      onChange={(e) => setFiles(Array.from(e.target.files || []))}
                      disabled={submitting || alreadyPaid}
                    />

                    {files.length ? (
                      <div className="min-w-0 rounded-2xl border border-black/10 bg-white p-3">
                        <div className="text-xs font-semibold text-black/45">File terpilih</div>
                        <ul className="mt-2 space-y-1 text-sm font-medium text-black/70">
                          {files.map((f, i) => (
                            <li
                              key={`${f.name}-${i}`}
                              className="flex min-w-0 items-center justify-between gap-2"
                            >
                              <span className="min-w-0 break-all">{f.name}</span>
                              <span className="shrink-0 text-xs font-semibold text-black/45">
                                {Math.ceil(f.size / 1024)} KB
                              </span>
                            </li>
                          ))}
                        </ul>

                        <div className="mt-3 flex justify-end">
                          <Button
                            type="button"
                            variant="outline-general"
                            size="small"
                            onClick={() => setFiles([])}
                            disabled={submitting || alreadyPaid}
                          >
                            Hapus Semua
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-2xl border border-dashed border-black/15 bg-black/[0.02] p-4 text-sm font-semibold text-black/45">
                        Belum ada file dipilih.
                      </div>
                    )}
                  </div>
                </Card>
              </div>

              {!!errMsg ? (
                <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs font-semibold text-amber-800">
                  {errMsg}
                </div>
              ) : null}

              <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
                <Button
                  type="button"
                  variant="outline-general"
                  className="w-full rounded-2xl sm:w-auto"
                  onClick={() => {
                    setAmount('');
                    setPaymentMethod('TRANSFER');
                    setPaymentRef('');
                    setPayTo('COMPANY');
                    setPayToMemberId('');
                    setNote('');
                    setFiles([]);
                  }}
                  disabled={submitting || alreadyPaid}
                >
                  <RotateCcw className="mr-2 h-4 w-4" />
                  Reset
                </Button>

                <div className="hidden gap-2 sm:flex">
                  <Button
                    type="button"
                    variant="outline-general"
                    className="rounded-2xl"
                    onClick={goBackToList}
                    disabled={submitting}
                  >
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Kembali
                  </Button>

                  <Button
                    type="button"
                    variant={alreadyPaid ? 'outline-general' : 'black'}
                    className="rounded-2xl"
                    onClick={onSubmitPay}
                    disabled={!!errMsg || submitting || alreadyPaid}
                  >
                    {submitting ? 'Submitting...' : alreadyPaid ? 'Sudah Dibayar' : 'Submit Pay'}
                  </Button>
                </div>
              </div>

              {!advanceId ? (
                <div className="mt-3 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
                  <b>Advance ID</b> tidak ditemukan. Pastikan detail mengandung{' '}
                  <b>trip_advances[0].id</b>.
                </div>
              ) : null}
            </div>
          </Card>
        </div>

        {/* RIGHT SIDEBAR */}
        <div className="w-full min-w-0 lg:order-2 2xl:sticky 2xl:top-4 2xl:w-[420px] 2xl:shrink-0 2xl:self-start">
          <Card className="w-full min-w-0 rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)] sm:p-6">
            <div className="flex min-w-0 items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-black">Info Request</div>
                <div className="mt-0.5 text-xs font-medium text-black/45">
                  Ringkasan karyawan & identitas request
                </div>
              </div>
              <Badge
                variant={statusVariant(tripStatus) as any}
                size="small"
                className="whitespace-nowrap"
              >
                {tripStatus}
              </Badge>
            </div>

            <div className="mt-4 flex min-w-0 items-center gap-3">
              <AvatarMini src={requesterAvatar} name={fullNameEnrich(requesterFull)} />
              <div className="min-w-0">
                <div className="truncate text-[14px] font-semibold text-black">
                  {fullNameEnrich(requesterFull)}
                </div>
                <div className="mt-0.5 text-xs font-medium text-black/45">
                  {deptName(requesterFull)} • {posName(requesterFull)}
                </div>
              </div>
            </div>

            <div className="mt-4 grid min-w-0 gap-2">
              <div className="min-w-0 rounded-3xl border border-black/10 bg-black/[0.02] p-4">
                <KVGrid
                  items={[
                    { k: 'Company', v: companyName(requesterFull) },
                    { k: 'PIC', v: fullNameEnrich(assigneeUser) },
                    { k: 'Atasan', v: managerFull ? fullNameEnrich(managerFull) : '-' },
                    { k: 'HR', v: hrFull ? fullNameEnrich(hrFull) : '-' },
                  ]}
                />
              </div>

              <div className="min-w-0 rounded-3xl border border-black/10 bg-white p-4">
                <div className="text-xs font-semibold text-black/45">Request ID</div>
                <div className="mt-1 font-mono text-[12px] font-semibold break-all text-black/80">
                  {id}
                </div>

                <div className="mt-3 text-xs font-semibold text-black/45">Advance ID</div>
                <div className="mt-1 font-mono text-[12px] font-semibold break-all text-black/80">
                  {advanceId || '-'}
                </div>

                <div className="mt-3 text-xs font-semibold text-black/45">Periode</div>
                <div className="mt-1 text-sm font-semibold text-black/75">
                  {fmtTanggalID((trip as any)?.start_date)} –{' '}
                  {fmtTanggalID((trip as any)?.end_date)}
                </div>
              </div>

              <div className="min-w-0 rounded-3xl border border-black/10 bg-white p-4">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-black">
                    <Paperclip className="h-4 w-4 text-white" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-black">Lampiran</div>
                    <div className="text-xs font-medium text-black/45">
                      Dari request (read-only)
                    </div>
                  </div>
                </div>

                <div className="mt-3 space-y-2">
                  {attachments.length === 0 ? (
                    <div className="rounded-2xl border border-black/10 bg-black/[0.02] p-3 text-sm font-semibold text-black/45">
                      Tidak ada lampiran.
                    </div>
                  ) : (
                    attachments.slice(0, 6).map((a, idx) => (
                      <a
                        key={`${a.url}-${idx}`}
                        href={a.url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex min-w-0 items-start gap-3 overflow-hidden rounded-2xl border border-black/10 bg-white px-3 py-2 text-sm font-semibold text-black/70 hover:bg-black/[0.02]"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="break-all">{a.name}</div>
                          {a.mime ? (
                            <div className="mt-0.5 truncate text-[11px] font-medium text-black/45">
                              {a.mime}
                            </div>
                          ) : null}
                        </div>
                        <span className="shrink-0 text-[11px] font-semibold text-black/45">
                          Open
                        </span>
                      </a>
                    ))
                  )}

                  {attachments.length > 6 ? (
                    <div className="text-xs font-semibold text-black/45">
                      +{attachments.length - 6} lampiran lainnya
                    </div>
                  ) : null}
                </div>
              </div>
            </div>

            {alreadyPaid ? (
              <div className="mt-3 rounded-2xl border border-blue-200 bg-blue-50 p-3 text-xs font-semibold text-blue-800">
                Payment tercatat. Halaman ini read-only untuk aksi bayar.
              </div>
            ) : null}
          </Card>
        </div>
      </div>

      {/* MOBILE STICKY ACTION BAR */}
      <div
        className="fixed inset-x-0 bottom-0 z-50 border-t border-black/10 bg-white/85 backdrop-blur supports-[backdrop-filter]:bg-white/70 sm:hidden"
        data-hide-on-print
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 12px)' }}
      >
        <div className="mx-auto w-full max-w-7xl px-3 pt-3">
          <div className="flex min-w-0 items-center gap-2">
            <Button
              type="button"
              variant="black"
              className="h-11 min-w-0 flex-1 rounded-2xl"
              onClick={onSubmitPay}
              disabled={!!errMsg || submitting || alreadyPaid}
            >
              {submitting ? 'Submitting...' : alreadyPaid ? 'Sudah Dibayar' : 'Submit Pay'}
            </Button>
          </div>

          {!files.length ? (
            <div className="mt-2 text-[11px] font-medium text-rose-600">
              Upload attachment wajib sebelum submit.
            </div>
          ) : null}
        </div>
      </div>

      {/* PRINT AREA */}
      <div className="print-area">
        <Card className="rounded-3xl border border-black/10 bg-white p-0 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
          <div className="bg-white px-4 py-6 sm:px-10 sm:py-10">
            <FormCetakSuratTugas draft={suratDraft as any} />
            <FormLampiranDinas
              draft={lampiranDraft as any}
              attachments={attachments}
              report={report}
              editableNotes={false}
            />
          </div>
        </Card>
      </div>

      <style jsx global>{`
        @media screen and (max-width: 1023px) {
          .print-area {
            display: none !important;
          }
        }

        @media print {
          header,
          nav,
          [data-hide-on-print] {
            display: none !important;
          }

          .print-area {
            display: block !important;
          }

          body {
            background: #fff !important;
          }

          .print-page {
            width: 210mm !important;
            min-height: 297mm !important;
            padding: 12mm !important;
            box-shadow: none !important;
            border: none !important;
          }
          .page-break {
            break-before: page !important;
            page-break-before: always !important;
          }
          .avoid-break {
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }
        }
      `}</style>
    </div>
  );
}
