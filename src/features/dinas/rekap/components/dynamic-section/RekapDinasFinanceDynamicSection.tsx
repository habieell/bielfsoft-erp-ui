// src/features/dinas/rekap/components/dynamic-section/RekapDinasFinanceDynamicSection.tsx
'use client';
import { HRIS_CDN_BASE } from '@/config-global';

import type { ReactNode } from 'react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  RefreshCw,
  FileArchive,
  User2,
  BadgeCheck,
  Wallet,
  ReceiptText,
  Hash,
  Activity,
  ListChecks,
  Download,
} from 'lucide-react';

import { encodeId } from '@/utils/encode';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

import type { BusinessTrip } from '@/types/dinas';

// ✅ FIX path: dari components/dynamic-section -> hooks
import { useRekapDinasFinanceDetail } from '../../hooks/useRekapDinasFinanceDetail';
import FormCetakSuratTugas from '@/features/dinas/pengajuan/components/add/FormCetakSuratTugas';
import FormLampiranDinas from '@/features/dinas/pengajuan/components/add/FormLampiranDinas';
import { useRekapDinasFinanceSuratDraft } from '@/features/dinas/rekap/hooks/useRekapDinasFinanceSuratDraft';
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

const safeText = (v: any) => String(v ?? '').trim();
const up = (v: any) => safeText(v).toUpperCase();

function money(v: any) {
  const n = Number(v);
  if (!Number.isFinite(n)) return '-';
  return new Intl.NumberFormat('id-ID').format(n);
}

function badgeVariantFromStatus(status?: any) {
  const s = up(status);
  if (['APPROVED', 'PAID', 'REALIZED'].includes(s)) return 'success';
  if (s === 'REJECTED') return 'danger';
  if (['PENDING', 'SUBMITTED', 'PENDING_PAYMENT'].includes(s)) return 'pending';
  return 'outline';
}

function fullNameSimple(u: any) {
  const fn = safeText(u?.first_name);
  const ln = safeText(u?.last_name);
  const full = `${fn} ${ln}`.trim();
  return (
    full ||
    safeText(u?.full_name) ||
    safeText(u?.name) ||
    safeText(u?.email) ||
    safeText(u?.nip) ||
    '-'
  );
}

function getRequester(trip: BusinessTrip) {
  const t: any = trip as any;
  return (trip as any)?.requester || t?.user || t?.requester || null;
}

function pickAdvance(trip: BusinessTrip): any | null {
  const t: any = trip as any;
  return (
    t?.advance ||
    t?.trip_advance ||
    (Array.isArray(t?.trip_advances) ? t.trip_advances?.[0] : null) ||
    null
  );
}

function pickAdvanceItems(advance: any): any[] {
  if (!advance) return [];
  return (
    (Array.isArray(advance?.items) && advance.items) ||
    (Array.isArray(advance?.advance_items) && advance.advance_items) ||
    (Array.isArray(advance?.detail_items) && advance.detail_items) ||
    []
  ).filter(Boolean);
}

function pickReimbursements(trip: BusinessTrip): any[] {
  const t: any = trip as any;
  const arr =
    (Array.isArray(t?.reimbursements) && t.reimbursements) ||
    (Array.isArray(t?.trip_reimbursements) && t.trip_reimbursements) ||
    (t?.trip_reimbursement ? [t.trip_reimbursement] : []) ||
    (t?.reimbursement ? [t.reimbursement] : []) ||
    [];
  return arr.filter(Boolean);
}

function pickReimbursementItems(reimbursement: any): any[] {
  if (!reimbursement) return [];
  return (
    (Array.isArray(reimbursement?.items) && reimbursement.items) ||
    (Array.isArray(reimbursement?.expenses) && reimbursement.expenses) ||
    []
  ).filter(Boolean);
}

function statusLabel(obj: any, emptyLabel: string) {
  const s = safeText(obj?.status);
  if (s) return s;
  return obj ? 'Ada' : emptyLabel;
}

function sumNum(items: any[], key: string) {
  return (items || []).reduce((acc, it) => {
    const n = Number(it?.[key]);
    return acc + (Number.isFinite(n) ? n : 0);
  }, 0);
}

/* ───────────────── premium UI atoms ───────────────── */

function SectionTitle({
  icon: Icon,
  title,
  subtitle,
  right,
}: {
  icon: any;
  title: string;
  subtitle?: string;
  right?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="flex items-center gap-2">
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-black/[0.06]">
          <Icon className="h-4 w-4 text-black/70" />
        </span>
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold text-black">{title}</div>
          {subtitle ? (
            <div className="truncate text-[11px] font-semibold text-black/45">{subtitle}</div>
          ) : null}
        </div>
      </div>
      {right ? <div className="shrink-0">{right}</div> : null}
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

/* ───────────────── mobile hero ───────────────── */

function MobileHeroCard({
  title,
  requesterName,
  id,
  status,
  onBack,
  onRefresh,
  onOpenBerkas,
  isRefreshing,
  loadingProfiles,
}: {
  title: string;
  requesterName: string;
  id: string;
  status: string;
  onBack: () => void;
  onRefresh: () => void;
  onOpenBerkas: () => void;
  isRefreshing: boolean;
  loadingProfiles: boolean;
}) {
  return (
    <div className="space-y-3 lg:hidden" data-hide-on-print>
      <Card className="overflow-hidden rounded-3xl border border-black/10 bg-white p-0 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
        <div className="border-b border-black/10 bg-black/[0.04] px-4 py-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[15px] font-semibold text-black">{title}</div>
              <div className="mt-1 truncate text-[11px] font-semibold text-black/55">
                {requesterName}
              </div>
              <div className="mt-0.5 text-[11px] font-semibold text-black/45">
                ID: <span className="break-all">{id}</span>
              </div>
              {loadingProfiles ? (
                <div className="mt-1 text-[11px] font-semibold text-black/45">
                  Memuat profile pengaju/atasan...
                </div>
              ) : null}
            </div>

            <div className="shrink-0">
              <Badge variant={badgeVariantFromStatus(status) as any} size="small">
                {up(status)}
              </Badge>
            </div>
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
              variant="outline-general"
              className="h-11 rounded-2xl"
              onClick={onRefresh}
              disabled={isRefreshing}
              title="Refresh"
            >
              <RefreshCw className={`mr-2 h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>

          <div className="mt-2 hidden lg:block">
            <Button
              type="button"
              variant="black"
              className="h-11 w-full rounded-2xl"
              onClick={onOpenBerkas}
            >
              <FileArchive className="mr-2 h-4 w-4" />
              Lihat Berkas
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}

/* ───────────────── mobile premium detail cards ───────────────── */

function MobileQuickSummary({
  requesterName,
  tripId,
  tripStatus,
  advance,
  reimbursement,
}: {
  requesterName: string;
  tripId: string;
  tripStatus: string;
  advance: any | null;
  reimbursement: any | null;
}) {
  const advLabel = statusLabel(advance, '—');
  const rbLabel = statusLabel(reimbursement, 'Tidak Ada');

  return (
    <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)] lg:hidden">
      <SectionTitle icon={Activity} title="Ringkasan" subtitle="Info utama rekap finance" />

      <div className="mt-3 grid grid-cols-1 gap-2">
        <InfoRow icon={User2} label="Pengaju" value={requesterName} wrap />
        <InfoRow icon={Hash} label="Trip ID" value={tripId} wrap />

        <div className="rounded-2xl border border-black/10 bg-white p-3 shadow-[0_10px_30px_rgba(0,0,0,0.04)]">
          <div className="text-[11px] font-semibold text-black/45">Status Trip</div>
          <div className="mt-1">
            <Badge variant={badgeVariantFromStatus(tripStatus) as any} size="small">
              {up(tripStatus)}
            </Badge>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-2xl border border-black/10 bg-white p-3 shadow-[0_10px_30px_rgba(0,0,0,0.04)]">
            <div className="text-[11px] font-semibold text-black/45">Advance</div>
            <div className="mt-1">
              <Badge variant={badgeVariantFromStatus(advLabel) as any} size="small">
                {up(advLabel)}
              </Badge>
            </div>
          </div>
          <div className="rounded-2xl border border-black/10 bg-white p-3 shadow-[0_10px_30px_rgba(0,0,0,0.04)]">
            <div className="text-[11px] font-semibold text-black/45">Reimbursement</div>
            <div className="mt-1">
              <Badge variant={badgeVariantFromStatus(rbLabel) as any} size="small">
                {up(rbLabel)}
              </Badge>
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}

function MobileAdvanceCard({
  advance,
  items,
}: {
  advance: any | null;
  items: Array<{
    id: string;
    label: string;
    amount: number;
    approved_amount?: number;
    realized_amount?: number;
  }>;
}) {
  if (!advance) return null;

  const requestedTotal = sumNum(items, 'amount');
  const approvedTotal = sumNum(items, 'approved_amount');
  const realizedTotal = sumNum(items, 'realized_amount');

  const Line = ({ label, value }: { label: string; value: ReactNode }) => (
    <div className="flex items-start justify-between gap-3 text-[12px] font-semibold">
      <div className="text-black/55">{label}</div>
      <div className="text-right break-words whitespace-normal text-black tabular-nums">
        {value}
      </div>
    </div>
  );

  return (
    <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)] lg:hidden">
      <SectionTitle
        icon={Wallet}
        title="Cash Advance"
        subtitle="Ringkasan & item"
        right={
          <Badge variant={badgeVariantFromStatus(advance?.status) as any} size="small">
            {up(advance?.status || 'PENDING')}
          </Badge>
        }
      />

      {/* ✅ SUMMARY: 1 kolom biar gak ada yang kepotong */}
      <div className="mt-3 grid grid-cols-1 gap-2">
        <InfoRow
          icon={ReceiptText}
          label="Requested"
          value={`Rp ${money(requestedTotal)}`}
          wrap
          valueClassName="text-[12px]"
          titleText={`Rp ${money(requestedTotal)}`}
        />
        <InfoRow
          icon={BadgeCheck}
          label="Approved"
          value={`Rp ${money(approvedTotal)}`}
          wrap
          valueClassName="text-[12px]"
          titleText={`Rp ${money(approvedTotal)}`}
        />
        <InfoRow
          icon={ListChecks}
          label="Realized"
          value={`Rp ${money(realizedTotal)}`}
          wrap
          valueClassName="text-[12px]"
          titleText={`Rp ${money(realizedTotal)}`}
        />
        <InfoRow icon={Hash} label="Items" value={String(items.length)} />
      </div>

      {/* ✅ ITEMS: label + req/app/real per baris */}
      {items.length ? (
        <div className="mt-4 rounded-3xl border border-black/10 bg-black/[0.03] p-3">
          <div className="text-[11px] font-semibold text-black/45">Items</div>

          <div className="mt-3 space-y-2">
            {items.map((it) => (
              <div
                key={it.id}
                className="rounded-2xl border border-black/10 bg-white p-3 shadow-[0_10px_30px_rgba(0,0,0,0.04)]"
              >
                <div className="text-[13px] font-semibold break-words whitespace-normal text-black">
                  {safeText(it.label)}
                </div>

                <div className="mt-2 space-y-1.5">
                  <Line label="Requested" value={`Rp ${money(it.amount)}`} />
                  <Line label="Approved" value={`Rp ${money(it.approved_amount ?? 0)}`} />
                  <Line label="Realized" value={`Rp ${money(it.realized_amount ?? 0)}`} />
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="mt-4 rounded-2xl border border-black/10 bg-black/[0.03] p-3 text-[12px] font-semibold text-black/70">
          Tidak ada item advance.
        </div>
      )}
    </Card>
  );
}

function MobileReimbursementCard({
  reimbursement,
  items,
}: {
  reimbursement: any | null;
  items: any[];
}) {
  if (!reimbursement) return null;

  const Line = ({ label, value }: { label: string; value: ReactNode }) => (
    <div className="flex items-start justify-between gap-3 text-[12px] font-semibold">
      <div className="text-black/55">{label}</div>
      <div className="text-right break-words whitespace-normal text-black tabular-nums">
        {value}
      </div>
    </div>
  );

  return (
    <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)] lg:hidden">
      <SectionTitle
        icon={ReceiptText}
        title="Reimbursement"
        subtitle="Ringkasan & item"
        right={
          <Badge variant={badgeVariantFromStatus(reimbursement?.status) as any} size="small">
            {up(reimbursement?.status || 'PENDING')}
          </Badge>
        }
      />

      {/* ✅ SUMMARY: 1 kolom */}
      <div className="mt-3 grid grid-cols-1 gap-2">
        <InfoRow
          icon={ReceiptText}
          label="Total"
          value={`Rp ${money(reimbursement?.total_amount ?? reimbursement?.amount)}`}
          wrap
          valueClassName="text-[12px]"
          titleText={`Rp ${money(reimbursement?.total_amount ?? reimbursement?.amount)}`}
        />
        <InfoRow
          icon={BadgeCheck}
          label="Approved"
          value={`Rp ${money(reimbursement?.approved_amount ?? 0)}`}
          wrap
          valueClassName="text-[12px]"
          titleText={`Rp ${money(reimbursement?.approved_amount ?? 0)}`}
        />
        <InfoRow icon={Hash} label="Items" value={String(items?.length || 0)} />
      </div>

      {/* ✅ ITEMS: Amount & Approved per baris */}
      {items?.length ? (
        <div className="mt-4 rounded-3xl border border-black/10 bg-black/[0.03] p-3">
          <div className="text-[11px] font-semibold text-black/45">Items</div>

          <div className="mt-3 space-y-2">
            {items.map((it: any, idx: number) => {
              const key = safeText(it?.expense_id || it?.id || idx);
              const label = safeText(it?.note || it?.label || it?.name || `Item ${idx + 1}`);
              const amt = Number(it?.amount ?? it?.expense_amount ?? 0);
              const app = Number(it?.approved_amount ?? it?.approvedAmount ?? 0);

              return (
                <div
                  key={key}
                  className="rounded-2xl border border-black/10 bg-white p-3 shadow-[0_10px_30px_rgba(0,0,0,0.04)]"
                >
                  <div className="text-[13px] font-semibold break-words whitespace-normal text-black">
                    {label}
                  </div>
                  <div className="mt-2 space-y-1.5">
                    <Line label="Amount" value={`Rp ${money(amt)}`} />
                    <Line label="Approved" value={`Rp ${money(app)}`} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="mt-4 rounded-2xl border border-black/10 bg-black/[0.03] p-3 text-[12px] font-semibold text-black/70">
          Tidak ada item reimbursement.
        </div>
      )}
    </Card>
  );
}

/* ================= component ================= */
interface Props {
  id: string;
}
export default function RekapDinasFinanceDynamicSection({ id }: Props) {
  const router = useRouter();

  const isMobile = useIsMobile(1024);
  const rootPaddingBottom = isMobile ? 'pb-24' : '';
  const { businessTripOne, userByEmployee, businessTripOneError } =
    useGetOneBusinessTripFinance(id);
  const { data: trip, loading, error, mutate, isValidating } = useRekapDinasFinanceDetail(id);

  // draft surat (periode/jam sudah diformat di hook) + profile robust
  const { suratDraft, loadingProfiles } = useRekapDinasFinanceSuratDraft(trip as any);

  const handleBack = useCallback(() => router.back(), [router]);

  const onRefresh = useCallback(() => {
    if (typeof mutate === 'function') return mutate();
  }, [mutate]);

  const requester = useMemo(() => (trip ? getRequester(trip as any) : null), [trip]);
  const requesterName = useMemo(
    () =>
      fullNameSimple(
        (suratDraft as any)?.pengajuName ? { name: (suratDraft as any)?.pengajuName } : requester
      ),
    [suratDraft, requester]
  );

  const tripStatus = safeText((trip as any)?.status) || 'SUBMITTED';

  // finance blocks
  const advance = useMemo(() => (trip ? pickAdvance(trip as any) : null), [trip]);
  const advanceItems = useMemo(() => pickAdvanceItems(advance), [advance]);

  const reimbursements = useMemo(() => (trip ? pickReimbursements(trip as any) : []), [trip]);
  const reimbursement = reimbursements?.[0] || null;
  const reimbursementItems = useMemo(() => pickReimbursementItems(reimbursement), [reimbursement]);

  // needs cash advance (untuk lampiran estimasi biaya)
  const tripDetail: any = (trip as any)?.trip_detail ?? null;
  const needsCashAdvance =
    !!tripDetail?.needs_cash_advance ||
    !!tripDetail?.needsCashAdvance ||
    !!(trip as any)?.needs_cash_advance ||
    !!(trip as any)?.needsCashAdvance ||
    false;

  const advanceItemsForLampiran = useMemo(() => {
    const getNum = (...vals: any[]) => {
      for (const v of vals) {
        const n = Number(v);
        if (Number.isFinite(n)) return n;
      }
      return 0;
    };

    return (advanceItems || []).map((it: any, idx: number) => ({
      id: String(it?.id ?? it?.item_id ?? idx),
      label: safeText(it?.label || it?.name || '-'),
      amount: getNum(it?.amount, it?.value, it?.requested_amount, it?.requestedAmount),
      approved_amount: getNum(it?.approved_amount, it?.approvedAmount, it?.amount_approved),
      realized_amount: getNum(
        it?.realized_amount,
        it?.realizedAmount,
        it?.realization_amount,
        it?.realizationAmount
      ),
      paid_amount: getNum(it?.paid_amount),
      paid_by: safeText(it?.paid_by),
    }));
  }, [advanceItems]);

  const advanceTotalRaw = useMemo(() => {
    const sumRequested = advanceItemsForLampiran.reduce(
      (a, x: any) => a + Number(x?.amount || 0),
      0
    );
    const sumApproved = advanceItemsForLampiran.reduce(
      (a, x: any) => a + Number(x?.approved_amount || 0),
      0
    );
    const sumRealized = advanceItemsForLampiran.reduce(
      (a, x: any) => a + Number(x?.realized_amount || 0),
      0
    );

    if (sumRealized > 0) return sumRealized;
    if (sumApproved > 0) return sumApproved;
    return sumRequested;
  }, [advanceItemsForLampiran]);

  const lampiranDraft = useMemo(() => {
    return {
      needsCashAdvance,
      advanceItems: advanceItemsForLampiran,
      advanceTotal: `Rp ${money(advanceTotalRaw)}`,
    };
  }, [needsCashAdvance, advanceItemsForLampiran, advanceTotalRaw]);

  const attachments = useMemo(() => {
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

    // NOTE: forms disembunyikan di mobile, jadi attachments cuma dipakai desktop lampiran
    const SPACES_BASE = HRIS_CDN_BASE;
    const toPublicUrlMaybe = (url: string) => {
      const raw = safeText(url);
      if (!raw) return '';
      if (raw.startsWith('http://') || raw.startsWith('https://')) return raw;
      return `${SPACES_BASE}/${raw.replace(/^\/+/, '')}`;
    };
    const guessMime = (url?: string) => {
      const u = (url || '').toLowerCase();
      if (u.endsWith('.pdf')) return 'application/pdf';
      if (u.endsWith('.png')) return 'image/png';
      if (u.endsWith('.jpg') || u.endsWith('.jpeg')) return 'image/jpeg';
      if (u.endsWith('.webp')) return 'image/webp';
      return '';
    };

    return candidates
      .map((x: any, idx: number) => {
        const rawUrl = String(
          x?.url ?? x?.file_url ?? x?.fileUrl ?? x?.path ?? x?.public_url ?? ''
        );
        const url = toPublicUrlMaybe(rawUrl);
        return {
          url,
          name: x?.filename ?? x?.name ?? x?.original_name ?? `Lampiran ${idx + 1}`,
          mime: x?.mime ?? x?.mime_type ?? x?.content_type ?? x?.mimetype ?? guessMime(url),
        };
      })
      .filter((x: any) => !!x.url);
  }, [trip]);

  const report = useMemo(() => {
    const r = (trip as any)?.report ?? (trip as any)?.trip_report ?? null;
    if (!r) return undefined;
    return { summary: r?.summary ?? '', detail: r?.detail ?? r?.note ?? '' };
  }, [trip]);

  const openBerkas = useCallback(() => {
    if (typeof window === 'undefined') return;
    window.open(`/business-trip/finance/${encodeId(String(id))}`, '_blank');
  }, [id]);

  // IMPORTANT: jangan override periode/jam lagi di sini.
  const suratDraftFixed = suratDraft;

  /* ================= render states ================= */

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-6xl space-y-4">
        <Card className="border-slate-200 p-6">
          <div className="h-6 w-64 animate-pulse rounded bg-slate-200" />
          <div className="mt-3 h-4 w-96 animate-pulse rounded bg-slate-100" />
          <div className="mt-6 h-40 animate-pulse rounded bg-slate-100" />
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
        Gagal load detail rekap finance: {safeText((error as any)?.message) || safeText(error)}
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

  const subtitle = `${requesterName} • ${id}`;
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
  return (
    <div className={`mx-auto w-full max-w-6xl space-y-4 ${rootPaddingBottom}`}>
      {/* ───────────────── Desktop header ───────────────── */}
      <div className="hidden lg:block" data-hide-on-print>
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-semibold tracking-tight text-black">
                Detail Rekap Dinas (Finance)
              </h1>
              <Badge variant={badgeVariantFromStatus(tripStatus) as any} size="small">
                {up(tripStatus)}
              </Badge>
            </div>
            <div className="text-sm font-semibold text-black/55">{subtitle}</div>
            {loadingProfiles ? (
              <div className="text-xs font-semibold text-black/45">
                Memuat profile pengaju/atasan (by-employee)...
              </div>
            ) : null}
          </div>

          <div className="flex flex-wrap gap-2" data-hide-on-print>
            <Button variant="outline-general" onClick={handleBack}>
              <ArrowLeft className="mr-2 size-4" /> Kembali
            </Button>

            <Button variant="outline-general" onClick={openBerkas}>
              <FileArchive className="mr-2 h-4 w-4" />
              Lihat Berkas
            </Button>
            {userByEmployee && (
              <PDFDownloadLink
                document={
                  <BusinessTripPdfFinal user={userByEmployee} businessTrip={businessTripOne} />
                }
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
        </div>
      </div>

      {/* ───────────────── Mobile hero ───────────────── */}
      {isMobile ? (
        <MobileHeroCard
          title="Detail Rekap Dinas (Finance)"
          requesterName={requesterName}
          id={id}
          status={tripStatus}
          onBack={handleBack}
          onRefresh={onRefresh}
          onOpenBerkas={openBerkas}
          isRefreshing={!!isValidating}
          loadingProfiles={!!loadingProfiles}
        />
      ) : null}

      {/* ───────────────── Mobile: premium detail cards (NO forms) ───────────────── */}
      {isMobile ? (
        <div className="space-y-3 lg:hidden" data-hide-on-print>
          <MobileQuickSummary
            requesterName={requesterName}
            tripId={safeText((trip as any)?.id) || id}
            tripStatus={tripStatus}
            advance={advance}
            reimbursement={reimbursement}
          />

          <MobileAdvanceCard advance={advance} items={advanceItemsForLampiran} />

          <MobileReimbursementCard reimbursement={reimbursement} items={reimbursementItems} />

          {report?.summary || report?.detail ? (
            <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
              <SectionTitle icon={ReceiptText} title="Report" subtitle="Ringkasan perjalanan" />
              <div className="mt-3 space-y-2">
                {report?.summary ? (
                  <div className="rounded-2xl border border-black/10 bg-white p-3 shadow-[0_10px_30px_rgba(0,0,0,0.04)]">
                    <div className="text-[11px] font-semibold text-black/45">Summary</div>
                    <div className="mt-1 text-[12px] font-semibold whitespace-pre-wrap text-black/75">
                      {safeText(report.summary)}
                    </div>
                  </div>
                ) : null}

                {report?.detail ? (
                  <div className="rounded-2xl border border-black/10 bg-white p-3 shadow-[0_10px_30px_rgba(0,0,0,0.04)]">
                    <div className="text-[11px] font-semibold text-black/45">Detail</div>
                    <div className="mt-1 text-[12px] font-semibold whitespace-pre-wrap text-black/75">
                      {safeText(report.detail)}
                    </div>
                  </div>
                ) : null}
              </div>
            </Card>
          ) : null}
        </div>
      ) : null}

      {/* ───────────────── Desktop: summary + print preview (forms visible) ───────────────── */}
      {!isMobile ? (
        <>
          {/* Desktop ringkasan */}
          <Card className="border-slate-200 p-4 sm:p-6" data-hide-on-print>
            <div className="grid gap-3 md:grid-cols-2">
              <div className="rounded-2xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
                <div className="text-xs font-semibold text-black/45">Pengaju</div>
                <div className="mt-1 text-sm font-semibold text-black">{requesterName}</div>
                <div className="mt-1 text-xs font-semibold text-black/45">
                  ID: {safeText((trip as any)?.id) || id}
                </div>
              </div>

              <div className="rounded-2xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
                <div className="text-xs font-semibold text-black/45">Keuangan</div>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-sm font-semibold text-black/80">
                  <span>Advance:</span>
                  <Badge
                    variant={badgeVariantFromStatus(statusLabel(advance, '—')) as any}
                    size="small"
                  >
                    {up(statusLabel(advance, '—'))}
                  </Badge>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-sm font-semibold text-black/80">
                  <span>Reimbursement:</span>
                  <Badge
                    variant={badgeVariantFromStatus(statusLabel(reimbursement, 'Tidak Ada')) as any}
                    size="small"
                  >
                    {up(statusLabel(reimbursement, 'Tidak Ada'))}
                  </Badge>
                </div>
              </div>
            </div>
          </Card>

          {/* Desktop: forms untuk cetak & lampiran */}
          <Card className="border-slate-200 p-0">
            <div className="bg-white px-4 py-6 sm:px-10 sm:py-10">
              <FormCetakSuratTugas draft={suratDraftFixed as any} />
              <FormLampiranDinas
                draft={lampiranDraft as any}
                attachments={attachments}
                report={report}
                editableNotes={false}
              />
            </div>
          </Card>
        </>
      ) : null}

      {/* ───────────────── Mobile sticky bottom bar (UX) ───────────────── */}
      {isMobile ? (
        <div
          className="fixed inset-x-0 bottom-0 z-40 border-t border-black/10 bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/70 lg:hidden"
          data-hide-on-print
        >
          <div className="mx-auto w-full max-w-6xl px-4 py-3 pb-[calc(12px+env(safe-area-inset-bottom))]">
            {userByEmployee ? (
              <PDFDownloadLink
                document={
                  <BusinessTripPdfFinal user={userByEmployee} businessTrip={businessTripOne} />
                }
                fileName={`Dinas-${userByEmployee.nip}-${userByEmployee.first_name}${userByEmployee.last_name ? '-' + userByEmployee.last_name : ''}.pdf`}
              >
                {({ loading }) => (
                  <Button variant="black" disabled={loading} className="h-12 w-full rounded-2xl">
                    <Download className="mr-2 h-4 w-4" />
                    {loading ? 'Menyiapkan…' : 'Download PDF'}
                  </Button>
                )}
              </PDFDownloadLink>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
