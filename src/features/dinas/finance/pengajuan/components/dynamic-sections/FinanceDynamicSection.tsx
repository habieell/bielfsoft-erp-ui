// ui-hris/src/features/dinas/finance/pengajuan/components/dynamic-sections/FinanceDynamicSection.tsx
'use client';
import { HRIS_CDN_BASE } from '@/config-global';

import type { ReactNode } from 'react';
import { useMemo, useState, useCallback, useEffect, useRef, useLayoutEffect } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  ArrowLeft,
  RefreshCw,
  FileArchive,
  ExternalLink,
  CheckCircle2,
  CreditCard,
  Wallet,
  ReceiptText,
  Paperclip,
  Building2,
  Users2,
  CalendarDays,
  Clock3,
  BadgeCheck,
  Download,
} from 'lucide-react';

import { encodeId } from '@/utils/encode';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';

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

import type { BusinessTrip } from '@/types/dinas';

import FinancePengajuanSkeleton from '../FinancePengajuanSkeleton';
import { useFinancePengajuanDetail } from '../../hooks/useFinancePengajuanDetail';
import { useFinancePengajuanAction } from '../../hooks/useFinancePengajuanAction';

import FormCetakSuratTugas from '@/features/dinas/pengajuan/components/add/FormCetakSuratTugas';
import FormLampiranDinas from '@/features/dinas/pengajuan/components/add/FormLampiranDinas';
import {
  mapTripToSuratTugasDraft,
  pickAdvanceApprovedById,
} from '@/features/dinas/pengajuan/hooks/mapTripToSuratTugasDraft';

import { getMe, getUserByEmployeeId, getUserById } from '@/api/employee';
import { useEmployeeLookup } from '@/features/dinas/pengajuan/hooks/useEmployeeLookup';
import { useGetOneBusinessTripFinance } from '@/api/attendance';
import { PDFDownloadLink } from '@react-pdf/renderer';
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
  if (!Number.isFinite(n)) return '-';
  return new Intl.NumberFormat('id-ID').format(n);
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

function fmtTimeHHmm(input: any) {
  const raw = safeText(input);
  if (!raw) return '';
  if (/^\d{1,2}:\d{2}$/.test(raw)) return raw;
  const d = toDateSafe(raw);
  if (!d) return raw;
  return new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Jakarta',
  }).format(d);
}

function todayYYYYMMDD() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}

function guessMime(url?: string) {
  const u = (url || '').toLowerCase();
  if (u.endsWith('.pdf')) return 'application/pdf';
  if (u.endsWith('.png')) return 'image/png';
  if (u.endsWith('.jpg') || u.endsWith('.jpeg')) return 'image/jpeg';
  if (u.endsWith('.webp')) return 'image/webp';
  return '';
}

function toIntString(v: any) {
  const raw = safeText(v).replace(/[^\d]/g, '');
  const n = Number(raw);
  if (!Number.isFinite(n)) return '0';
  return String(n);
}

const SPACES_BASE = HRIS_CDN_BASE;
function toPublicUrlMaybe(url: string) {
  const raw = safeText(url);
  if (!raw) return '';
  if (raw.startsWith('http://') || raw.startsWith('https://')) return raw;
  return `${SPACES_BASE}/${raw.replace(/^\/+/, '')}`;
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

function getRequester(trip: BusinessTrip) {
  const t: any = trip as any;
  return (trip?.requester as any) || t?.user || t?.requester || null;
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

function pickEmployeeId(u: any): string {
  return (
    safeText(u?.employee_id) ||
    safeText(u?.employeeId) ||
    safeText(u?.employee?.id) ||
    safeText(u?.employee?.employee_id) ||
    safeText(u?.employee?.employeeId) ||
    safeText(u?.employee?.uuid) ||
    ''
  );
}

function pickTripEmployeeId(trip: any, key: string): string {
  return (
    safeText(trip?.[key]) ||
    safeText(trip?.trip_detail?.[key]) ||
    safeText(trip?.trip_detail?.[key.replace('_employee_id', 'EmployeeId')]) ||
    safeText(trip?.[key.replace('_employee_id', 'EmployeeId')]) ||
    ''
  );
}

function firstContract(u: any) {
  return (
    (Array.isArray(u?.contracts) ? u.contracts[0] : null) ||
    u?.contract ||
    u?.current_contract ||
    null
  );
}

function pickDeptRobust(u: any) {
  const c0 = firstContract(u);
  return (
    safeText(u?.department?.name) ||
    safeText(u?.division?.name) ||
    safeText(u?.department_name) ||
    safeText(u?.division_name) ||
    safeText(c0?.department?.name) ||
    safeText(c0?.division?.name) ||
    safeText(c0?.department_name) ||
    safeText(c0?.division_name) ||
    '-'
  );
}

function pickPosRobust(u: any) {
  const c0 = firstContract(u);
  return (
    safeText(u?.position?.name) ||
    safeText(u?.job_title) ||
    safeText(u?.position_name) ||
    safeText(c0?.position?.name) ||
    safeText(c0?.job_title) ||
    safeText(c0?.position_name) ||
    '-'
  );
}

function pickCompanyRobust(u: any) {
  const c0 = firstContract(u);
  return (
    safeText(u?.company?.name) ||
    safeText(u?.business_unit?.name) ||
    safeText(u?.business_unit_name) ||
    safeText(u?.company_name) ||
    safeText(c0?.company?.name) ||
    safeText(c0?.business_unit?.name) ||
    safeText(c0?.business_unit_name) ||
    safeText(c0?.company_name) ||
    '-'
  );
}

function userKey(u: any): string {
  if (!u) return '';
  if (typeof u === 'string') return safeText(u);

  return (
    safeText(u?.nip) ||
    safeText(u?.employee_id) ||
    safeText(u?.employeeId) ||
    safeText(u?.uuid) ||
    safeText(u?.user_id) ||
    safeText(u?.userId) ||
    safeText(u?.id) ||
    safeText(u?.employee?.uuid) ||
    safeText(u?.employee?.id) ||
    safeText(u?.employee?.employee_id) ||
    ''
  );
}

function pickManagerApproverIdFromApprovals(trip: any): string {
  const approvals = Array.isArray(trip?.approvals) ? trip.approvals : [];
  const mgr = approvals.find((a: any) => up(a?.approver_level) === 'MANAGER');
  return safeText(mgr?.approver_id || mgr?.approver?.id || '');
}
function pickManagerApproverObjectFromApprovals(trip: any): any | null {
  const approvals = Array.isArray(trip?.approvals) ? trip.approvals : [];
  const mgr = approvals.find((a: any) => up(a?.approver_level) === 'MANAGER');
  return mgr?.approver || null;
}

/* ───────────────── Rupiah Input (Rp 000.000) ───────────────── */

function onlyDigits(v: string) {
  return String(v ?? '').replace(/[^\d]/g, '');
}

function formatRupiah(digitsRaw: string, withPrefix = true) {
  const digits = onlyDigits(digitsRaw);
  if (digits === '') return '';

  const normalized = digits.replace(/^0+(?=\d)/, ''); // keep single 0
  const grouped = normalized.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  return withPrefix ? `Rp ${grouped}` : grouped;
}

function caretPosFromDigitsCount(formatted: string, digitsBeforeCaret: number) {
  const minPos = formatted.startsWith('Rp ') ? 3 : 0;
  if (digitsBeforeCaret <= 0) return minPos;

  let count = 0;
  for (let i = 0; i < formatted.length; i++) {
    if (/\d/.test(formatted[i])) count++;
    if (count >= digitsBeforeCaret) return Math.max(i + 1, minPos);
  }
  return formatted.length;
}

function RupiahInput({
  valueDigits,
  onChangeDigits,
  disabled,
  placeholder = 'Rp 0',
  className,
}: {
  valueDigits: string; // digits-only
  onChangeDigits: (digits: string) => void;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const display = useMemo(() => formatRupiah(valueDigits, true), [valueDigits]);

  const pendingCaret = useRef<number | null>(null);

  useLayoutEffect(() => {
    if (!inputRef.current) return;
    if (pendingCaret.current == null) return;

    const pos = pendingCaret.current;
    pendingCaret.current = null;
    try {
      inputRef.current.setSelectionRange(pos, pos);
    } catch {
      // ignore
    }
  }, [display]);

  return (
    <Input
      ref={inputRef as any}
      type="text"
      inputMode="numeric"
      pattern="\d*"
      value={display}
      placeholder={placeholder}
      disabled={disabled}
      className={className}
      onChange={(e) => {
        const raw = e.target.value;
        const caret = e.target.selectionStart ?? raw.length;

        const digitsBefore = onlyDigits(raw.slice(0, caret)).length;
        const nextDigits = onlyDigits(raw);

        onChangeDigits(nextDigits);

        const nextDisplay = formatRupiah(nextDigits, true);
        pendingCaret.current = caretPosFromDigitsCount(nextDisplay, digitsBefore);
      }}
    />
  );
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

/* ───────────────── Mobile premium header card ───────────────── */

function MobileHeroCard({
  title,
  requesterName,
  requesterNip,
  id,
  statusLabel,
  onBack,
  onRefresh,
  onOpenBerkas,
  onOpenDraft,
  company,
  division,
  position,
  periodeLabel,
  jamLabel,
  attachmentsCount,
}: {
  title: string;
  requesterName: string;
  requesterNip: string;
  id: string;
  statusLabel: string;
  onBack: () => void;
  onRefresh: () => void;
  onOpenBerkas: () => void;
  onOpenDraft: () => void;
  company: string;
  division: string;
  position: string;
  periodeLabel: string;
  jamLabel: string;
  attachmentsCount: number;
}) {
  const statusUpper = up(statusLabel || 'SUBMITTED');

  const badgeVariant =
    statusUpper === 'APPROVED'
      ? ('success' as const)
      : statusUpper === 'REJECTED'
        ? ('danger' as const)
        : ('pending' as const);

  return (
    <div className="space-y-3 lg:hidden">
      <Card className="overflow-hidden rounded-3xl border border-black/10 bg-white p-0 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
        <div className="border-b border-black/10 bg-black/[0.04] px-4 py-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[15px] font-semibold text-black">{title}</div>
              <div className="mt-1 text-[11px] font-semibold text-black/55">{requesterName}</div>
              <div className="mt-0.5 text-[11px] font-semibold text-black/45">
                NIP: {requesterNip}
              </div>

              <div className="mt-0.5 text-[11px] font-semibold text-black/45">
                ID: <span className="break-all">{id}</span>
              </div>
            </div>

            <div className="shrink-0">
              <Badge variant={badgeVariant as any} size="small">
                {statusUpper}
              </Badge>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Badge variant="outline" size="small">
              <Paperclip className="h-3.5 w-3.5" />
              Lampiran: {attachmentsCount}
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
              variant="outline-general"
              className="h-11 rounded-2xl"
              onClick={onRefresh}
            >
              <RefreshCw className="mr-2 h-4 w-4" />
              Refresh
            </Button>
          </div>
        </div>

        <div className="space-y-3 p-4">
          <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
            <SectionTitle icon={Users2} title="Ringkasan Cepat" subtitle="Info utama pengajuan" />

            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <InfoRow icon={Building2} label="Company" value={company} wrap />
              <InfoRow icon={Users2} label="Division" value={division} wrap />

              <div className="sm:col-span-2">
                <InfoRow icon={BadgeCheck} label="Position" value={position} wrap />
              </div>

              <div className="sm:col-span-2">
                <InfoRow icon={CalendarDays} label="Periode" value={periodeLabel} wrap />
              </div>

              <div className="sm:col-span-2">
                <InfoRow icon={Clock3} label="Jam" value={jamLabel} wrap />
              </div>
            </div>
          </Card>

          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="outline-general"
              className="h-11 rounded-2xl"
              onClick={onOpenBerkas}
            >
              <FileArchive className="mr-2 h-4 w-4" />
              Berkas
            </Button>
            <Button
              type="button"
              variant="black"
              className="h-11 rounded-2xl"
              onClick={onOpenDraft}
            >
              <ExternalLink className="mr-2 h-4 w-4" />
              Draft
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}

/* ───────────────── Premium finance cards ───────────────── */

function sumNum(items: any[], key: string) {
  return (items || []).reduce((acc, it) => {
    const n = Number(it?.[key]);
    return acc + (Number.isFinite(n) ? n : 0);
  }, 0);
}

function Pill({ label, className }: { label: string; className: string }) {
  return <span className={className}>{label}</span>;
}

function FinanceAdvancePremiumCard({
  exists,
  status,
  items,
  approvedInput,
  onChangeApprovedInput,
  disabled,
  canApprove,
  canPay,
  canSubmitRealization,
  canPayRealization,
  onApprove,
  onPay,
  onSubmitRealization,
  onPayRealization,
}: {
  exists: boolean;
  status: string;
  items: Array<{
    id: string;
    label: string;
    amount: number;
    approved_amount?: number | null;
    realized_amount?: number | null;
    paid_amount?: number | null;
  }>;
  approvedInput: Record<string, string>;
  onChangeApprovedInput: (id: string, val: string) => void; // digits-only
  disabled: boolean;
  canApprove: boolean;
  canPay: boolean;
  canSubmitRealization: boolean;
  canPayRealization: boolean;
  onApprove: () => void;
  onPay: () => void;
  onSubmitRealization: () => void;
  onPayRealization: () => void;
}) {
  const requestedTotal = sumNum(items, 'amount');
  const approvedTotal = sumNum(items, 'approved_amount');
  const realizedTotal = sumNum(items, 'realized_amount');
  const paidTotal = sumNum(items, 'paid_amount');

  return (
    <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
      <div className="flex items-start justify-between gap-3">
        <SectionTitle icon={Wallet} title="Cash Advance" subtitle="Approve / Pay / Realization" />
        <Pill
          label={exists ? up(status || 'PENDING') : 'NO ADVANCE'}
          className={statusChipClass(status)}
        />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <InfoRow
          icon={ReceiptText}
          label="Requested"
          value={`Rp ${money(requestedTotal)}`}
          titleText={`Rp ${money(requestedTotal)}`}
          wrap
          valueClassName="text-[12px] sm:text-[13px]"
        />
        <InfoRow
          icon={ReceiptText}
          label="Approved"
          value={`Rp ${money(approvedTotal)}`}
          titleText={`Rp ${money(approvedTotal)}`}
          wrap
          valueClassName="text-[12px] sm:text-[13px]"
        />
        <InfoRow
          icon={ReceiptText}
          label="Realized"
          value={`Rp ${money(realizedTotal)}`}
          titleText={`Rp ${money(realizedTotal)}`}
          wrap
          valueClassName="text-[12px] sm:text-[13px]"
        />
        <InfoRow
          icon={ReceiptText}
          label="Paid"
          value={`Rp ${money(paidTotal)}`}
          titleText={`Rp ${money(paidTotal)}`}
          wrap
          valueClassName="text-[12px] sm:text-[13px]"
        />
      </div>

      {exists && items.length ? (
        <div className="mt-4 rounded-3xl border border-black/10 bg-black/[0.03] p-3">
          <div className="text-[11px] font-semibold text-black/45">Items</div>

          <div className="mt-3 space-y-2">
            {items.map((it) => {
              const id = safeText(it.id);
              return (
                <div
                  key={id}
                  className="rounded-2xl border border-black/10 bg-white p-3 shadow-[0_10px_30px_rgba(0,0,0,0.04)]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate text-[13px] font-semibold text-black">
                        {it.label}
                      </div>
                      <div className="mt-1 text-[11px] font-semibold text-black/55">
                        Requested: <span className="text-black">Rp {money(it.amount)}</span>
                      </div>
                    </div>
                    <Badge variant="outline" size="small">
                      <ReceiptText className="h-3.5 w-3.5" />
                      Item
                    </Badge>
                  </div>

                  {canApprove ? (
                    <div className="mt-3">
                      <div className="text-[11px] font-semibold text-black/45">Approved Amount</div>

                      {/* ✅ formatted rupiah input (Rp 100.000) */}
                      <RupiahInput
                        valueDigits={approvedInput[id] ?? ''}
                        onChangeDigits={(digits) => onChangeApprovedInput(id, digits)}
                        placeholder="Rp 0"
                        className="mt-1 h-11 rounded-2xl border border-black/10 bg-white shadow-sm"
                        disabled={disabled}
                      />
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      <div className="mt-4 hidden flex-wrap gap-2 lg:flex">
        <Button
          type="button"
          variant="black"
          className="h-11 rounded-2xl"
          onClick={onApprove}
          disabled={disabled || !canApprove}
        >
          <CheckCircle2 className="mr-2 h-4 w-4" />
          Approve
        </Button>

        <Button
          type="button"
          variant="outline-general"
          className="h-11 rounded-2xl"
          onClick={onPay}
          disabled={disabled || !canPay}
        >
          <CreditCard className="mr-2 h-4 w-4" />
          Pay Advance
        </Button>

        <Button
          type="button"
          variant="outline-general"
          className="h-11 rounded-2xl"
          onClick={onSubmitRealization}
          disabled={disabled || !canSubmitRealization}
        >
          <ReceiptText className="mr-2 h-4 w-4" />
          Submit Realization
        </Button>

        <Button
          type="button"
          variant="outline-general"
          className="h-11 rounded-2xl"
          onClick={onPayRealization}
          disabled={disabled || !canPayRealization}
        >
          <CreditCard className="mr-2 h-4 w-4" />
          Pay Realization
        </Button>
      </div>
    </Card>
  );
}

function FinanceReimbursementPremiumCard({
  exists,
  status,
  items,
  disabled,
  canApprove,
  canPay,
  onApprove,
  onPay,
}: {
  exists: boolean;
  status: string;
  items: any[];
  disabled: boolean;
  canApprove: boolean;
  canPay: boolean;
  onApprove: () => void;
  onPay: () => void;
}) {
  if (!exists) return null;

  return (
    <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
      <div className="flex items-start justify-between gap-3">
        <SectionTitle icon={ReceiptText} title="Reimbursement" subtitle="Approve & Payment" />
        <Pill label={up(status || 'PENDING')} className={statusChipClass(status)} />
      </div>

      {items?.length ? (
        <div className="mt-4 space-y-2">
          {items.slice(0, 6).map((it: any, idx: number) => {
            const label = safeText(it?.label || it?.name || it?.title || `Item ${idx + 1}`);
            const amt = Number(it?.amount ?? it?.value ?? it?.cost ?? 0);

            return (
              <div
                key={idx}
                className="flex items-center justify-between gap-2 rounded-2xl border border-black/10 bg-white p-3 text-[12px] font-semibold shadow-[0_10px_30px_rgba(0,0,0,0.04)]"
              >
                <div className="min-w-0 truncate text-black">{label}</div>
                <div className="shrink-0 text-black/70">Rp {money(amt)}</div>
              </div>
            );
          })}

          {items.length > 6 ? (
            <div className="text-[11px] font-semibold text-black/45">
              +{items.length - 6} item lainnya…
            </div>
          ) : null}
        </div>
      ) : (
        <div className="mt-4 rounded-2xl border border-black/10 bg-black/[0.03] p-3 text-[12px] font-semibold text-black/70">
          Tidak ada item reimbursement.
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <Button
          type="button"
          variant="black"
          className="h-11 rounded-2xl"
          onClick={onApprove}
          disabled={disabled || !canApprove}
        >
          <CheckCircle2 className="mr-2 h-4 w-4" />
          Approve
        </Button>

        <Button
          type="button"
          variant="outline-general"
          className="h-11 rounded-2xl"
          onClick={onPay}
          disabled={disabled || !canPay}
        >
          <CreditCard className="mr-2 h-4 w-4" />
          Pay
        </Button>
      </div>
    </Card>
  );
}

/* ================= component ================= */

type PaymentMethod = 'CASH' | 'TRANSFER';

interface Props {
  id: string;
}
export default function EmployeeContractDetail({ id }: Props) {
  const router = useRouter();

  const isMobile = useIsMobile(1024);
  const rootPaddingBottom = isMobile ? 'pb-28' : '';
  const { businessTripOne, userByEmployee, businessTripOneError } =
    useGetOneBusinessTripFinance(id);
  const { data: trip, loading, error, mutate, isValidating } = useFinancePengajuanDetail(id);
  const actions = useFinancePengajuanAction();
  const employeeLookup = useEmployeeLookup();

  useEffect(() => {
    if (actions?.error) toast.error(safeText(actions.error));
  }, [actions?.error]);

  useEffect(() => {
    if (actions?.success) toast.success(safeText(actions.success));
  }, [actions?.success]);

  const [note] = useState('');
  const [_paymentRef] = useState('');
  const [_paymentDate] = useState<string>(todayYYYYMMDD());
  const [_paymentMethod] = useState<PaymentMethod>('TRANSFER');
  const [_amount] = useState('');

  const [payToMemberId, setPayToMemberId] = useState<string>('');
  const [uploadingProof] = useState(false);

  const requester = useMemo(() => (trip ? getRequester(trip) : null), [trip]);

  const advance = useMemo(() => (trip ? pickAdvance(trip) : null), [trip]);
  const advanceItemsRaw = useMemo(() => pickAdvanceItems(advance), [advance]);

  const reimbursements = useMemo(() => (trip ? pickReimbursements(trip) : []), [trip]);
  const reimbursement = reimbursements?.[0] || null;
  const reimbursementItems = useMemo(() => pickReimbursementItems(reimbursement), [reimbursement]);

  const hasReimbursement = !!reimbursement;

  const tripDetail: any = (trip as any)?.trip_detail ?? null;

  // ====== ME ======
  const [me, setMe] = useState<any>(null);
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const m = await getMe();
        if (!mounted) return;
        setMe(m);

        const empId = pickEmployeeId(m);
        if (empId && !payToMemberId) setPayToMemberId(empId);
      } catch {
        // ignore
      }
    })();
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [requesterProfile, setRequesterProfile] = useState<any>(null);
  const [managerProfile, setManagerProfile] = useState<any>(null);
  const [hcProfile, setHcProfile] = useState<any>(null);
  const [financeProfile, setFinanceProfile] = useState<any>(null);

  const [enrichedMap, setEnrichedMap] = useState<Record<string, any>>({});

  // hydrate base profiles
  useEffect(() => {
    let mounted = true;

    (async () => {
      if (!trip) return;
      const t: any = trip as any;

      const requesterEmpId =
        pickEmployeeId(getRequester(trip)) ||
        pickTripEmployeeId(t, 'requester_employee_id') ||
        pickTripEmployeeId(t, 'employee_id');

      const hcEmpId =
        pickTripEmployeeId(t, 'hc_employee_id') ||
        pickEmployeeId(t?.hc) ||
        pickEmployeeId(t?.human_capital);

      const managerUserIdFromApprovals = pickManagerApproverIdFromApprovals(t);
      const managerObjFromApprovals = pickManagerApproverObjectFromApprovals(t);

      const financeApprovedByUuid = pickAdvanceApprovedById(trip);

      const financeEmpId =
        pickTripEmployeeId(t, 'finance_employee_id') ||
        pickTripEmployeeId(t, 'finance_approved_by_employee_id') ||
        pickEmployeeId(t?.finance) ||
        pickEmployeeId(t?.finance_approver) ||
        pickEmployeeId(me);

      const [reqU, hcU, mgrById] = await Promise.all([
        requesterEmpId ? getUserByEmployeeId(requesterEmpId) : Promise.resolve(null),
        hcEmpId ? getUserByEmployeeId(hcEmpId) : Promise.resolve(null),
        managerUserIdFromApprovals
          ? getUserById(managerUserIdFromApprovals)
          : Promise.resolve(null),
      ]);

      let mgrFinal = mgrById || managerObjFromApprovals || null;
      if (!mgrFinal && managerUserIdFromApprovals) {
        mgrFinal = await employeeLookup.first(managerUserIdFromApprovals);
      }

      let finU: any = null;
      if (financeEmpId) {
        finU = await getUserByEmployeeId(financeEmpId);
      } else if (financeApprovedByUuid) {
        finU = await employeeLookup.first(financeApprovedByUuid);
      } else if (me) {
        finU = me;
      }

      if (!mounted) return;
      setRequesterProfile(reqU);
      setManagerProfile(mgrFinal);
      setHcProfile(hcU);
      setFinanceProfile(finU);
    })();

    return () => {
      mounted = false;
    };
  }, [trip, me, employeeLookup]);

  // enrich map
  useEffect(() => {
    if (!trip) return;

    const t: any = trip as any;
    const keys = new Set<string>();

    const req = getRequester(trip);
    const kReq = userKey(req);
    if (kReq) keys.add(kReq);

    const mgrObj = pickManagerApproverObjectFromApprovals(t) || t?.manager || t?.superior || null;
    const kMgrObj = userKey(mgrObj);
    if (kMgrObj) keys.add(kMgrObj);

    const kMgrApproval = pickManagerApproverIdFromApprovals(t);
    if (kMgrApproval) keys.add(kMgrApproval);

    const hc = t?.hc || t?.human_capital || t?.hr || null;
    const kHc = userKey(hc);
    if (kHc) keys.add(kHc);

    const members = Array.isArray(t?.members) ? t.members : [];
    members.forEach((m: any) => {
      const u = m?.user || m;
      const k = userKey(u);
      if (k) keys.add(k);
    });

    const approvals = Array.isArray(t?.approvals) ? t.approvals : [];
    approvals.forEach((a: any) => {
      const ap = a?.approver;
      const k = userKey(ap);
      if (k) keys.add(k);
      const k2 = safeText(a?.approver_id);
      if (k2) keys.add(k2);
    });

    const finUuid = pickAdvanceApprovedById(trip);
    if (finUuid) keys.add(finUuid);

    const pending = Array.from(keys).filter((k) => k && !enrichedMap[k]);
    if (pending.length === 0) return;

    let cancelled = false;
    (async () => {
      const patch: Record<string, any> = {};
      for (const k of pending) {
        let u: any = null;
        try {
          u = await getUserById(k);
        } catch {
          // ignore
        }
        if (!u) u = await employeeLookup.first(k);
        if (u) patch[k] = u;
      }
      if (!cancelled && Object.keys(patch).length) {
        setEnrichedMap((prev) => ({ ...prev, ...patch }));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [trip, employeeLookup, enrichedMap]);

  const deptOf = useCallback(
    (u: any, fallbackKey?: string) => {
      const k = userKey(u) || safeText(fallbackKey);
      const e = (k && enrichedMap[k]) || null;
      return pickDeptRobust(e || u);
    },
    [enrichedMap]
  );

  const posOf = useCallback(
    (u: any, fallbackKey?: string) => {
      const k = userKey(u) || safeText(fallbackKey);
      const e = (k && enrichedMap[k]) || null;
      return pickPosRobust(e || u);
    },
    [enrichedMap]
  );

  const companyOf = useCallback(
    (u: any, fallbackKey?: string) => {
      const k = userKey(u) || safeText(fallbackKey);
      const e = (k && enrichedMap[k]) || null;
      return pickCompanyRobust(e || u);
    },
    [enrichedMap]
  );

  const suratDraft = useMemo(() => {
    if (!trip) return null;

    const t: any = trip as any;
    let draft: any = mapTripToSuratTugasDraft(trip as any);

    const startISO =
      t?.trip_detail?.start_date ||
      t?.trip_detail?.startDate ||
      t?.start_date ||
      t?.startDate ||
      draft?.periodStart ||
      draft?.startDate ||
      draft?.start_date ||
      '';

    const endISO =
      t?.trip_detail?.end_date ||
      t?.trip_detail?.endDate ||
      t?.end_date ||
      t?.endDate ||
      draft?.periodEnd ||
      draft?.endDate ||
      draft?.end_date ||
      '';

    const periodeLabel = `${fmtDateIDLong(startISO)} s/d ${fmtDateIDLong(endISO)}`;

    const startTime =
      t?.trip_detail?.start_time ||
      t?.trip_detail?.startTime ||
      t?.start_time ||
      t?.startTime ||
      draft?.startTime ||
      draft?.start_time ||
      '';

    const endTime =
      t?.trip_detail?.end_time ||
      t?.trip_detail?.endTime ||
      t?.end_time ||
      t?.endTime ||
      draft?.endTime ||
      draft?.end_time ||
      '';

    const jamLabel =
      startTime || endTime
        ? `${fmtTimeHHmm(startTime) || '-'} s/d ${fmtTimeHHmm(endTime) || '-'}`
        : safeText(draft?.jam || draft?.timeLabel || '');

    draft = {
      ...draft,
      periode: periodeLabel,
      periodLabel: periodeLabel,
      period: periodeLabel,
      jam: jamLabel,
      timeLabel: jamLabel,
      periodStart: fmtDateIDLong(startISO),
      periodEnd: fmtDateIDLong(endISO),
      periodStartRaw: safeText(startISO),
      periodEndRaw: safeText(endISO),
    };

    const req = requesterProfile || getRequester(trip);
    if (req) {
      draft = {
        ...draft,
        pengajuName: fullNameSimple(req),
        pengajuDivision: deptOf(req),
        pengajuPosition: posOf(req),
        pengajuBusinessUnit: companyOf(req),
      };
    }

    const mgrKey = pickManagerApproverIdFromApprovals(t);
    const mgr =
      managerProfile ||
      pickManagerApproverObjectFromApprovals(t) ||
      t?.manager ||
      t?.superior ||
      null;

    if (mgr || mgrKey) {
      draft = {
        ...draft,
        atasanName: mgr ? fullNameSimple(mgr) : draft?.atasanName,
        atasanDivision: deptOf(mgr, mgrKey),
        atasanPosition: posOf(mgr, mgrKey),
        atasanBusinessUnit: companyOf(mgr, mgrKey),
      };
    }

    const hc = hcProfile || t?.hc || t?.human_capital || null;
    if (hc) {
      draft = {
        ...draft,
        hcName: fullNameSimple(hc),
        hcDivision: deptOf(hc),
        hcPosition: posOf(hc),
        hcBusinessUnit: companyOf(hc),
      };
    }

    const members = Array.isArray(t?.members) ? t.members : [];
    const memberUsers = members.map((m: any) => m?.user).filter(Boolean);
    const memberNames = memberUsers.map((u: any) => fullNameSimple(u)).filter(Boolean);
    const assigneeNames = memberNames.length ? memberNames.join(', ') : fullNameSimple(req);

    draft = {
      ...draft,
      assigneeNames,
      assigneeDivision: req ? deptOf(req) : draft?.assigneeDivision,
      assigneePosition: req ? posOf(req) : draft?.assigneePosition,
      assigneeBusinessUnit: req ? companyOf(req) : draft?.assigneeBusinessUnit,
    };

    const a = pickAdvance(trip as any);
    const advStatus = up(a?.status);
    const financeApprovedByUuid = pickAdvanceApprovedById(trip as any);

    const financeShouldShow =
      ['APPROVED', 'PAID', 'PENDING_PAYMENT', 'REALIZED'].includes(advStatus) ||
      !!a?.approved_at ||
      !!a?.approvedAt ||
      !!financeApprovedByUuid ||
      up((trip as any)?.finance_status) === 'APPROVED' ||
      !!(trip as any)?.finance_approved_at;

    if (financeShouldShow) {
      draft = { ...draft, approvedFinance: true };

      const fin = financeProfile || me || null;
      if (fin) {
        draft = {
          ...draft,
          financeName: fullNameSimple(fin),
          financeDivision: deptOf(fin),
          financePosition: posOf(fin),
          financeBusinessUnit: companyOf(fin),
        };
      }
    }

    return draft;
  }, [
    trip,
    requesterProfile,
    managerProfile,
    hcProfile,
    financeProfile,
    me,
    deptOf,
    posOf,
    companyOf,
  ]);

  const needsCashAdvance =
    !!tripDetail?.needs_cash_advance ||
    !!tripDetail?.needsCashAdvance ||
    !!(trip as any)?.needs_cash_advance ||
    !!(trip as any)?.needsCashAdvance ||
    false;

  const advanceItemsPreview = useMemo(() => {
    return (advanceItemsRaw || []).map((it: any, idx: number) => {
      const getNum = (...vals: any[]) => {
        for (const v of vals) {
          const n = Number(v);
          if (Number.isFinite(n)) return n;
        }
        return null;
      };

      return {
        id: String(it?.id ?? it?.item_id ?? idx),
        label: safeText(it?.label || it?.name || '-'),
        amount: getNum(it?.amount, it?.value, it?.requested_amount, it?.requestedAmount) ?? 0,
        approved_amount: getNum(
          it?.approved_amount,
          it?.approvedAmount,
          it?.amount_approved,
          it?.approved_value
        ),
        realized_amount: getNum(
          it?.realized_amount,
          it?.realizedAmount,
          it?.realization_amount,
          it?.realizationAmount
        ),
        paid_amount: getNum(it?.paid_amount, it?.paidAmount, it?.payment_amount, it?.paymentAmount),
      };
    });
  }, [advanceItemsRaw]);

  const advanceTotalRaw = useMemo(() => {
    if (typeof advance?.grand_total === 'number') return Number(advance.grand_total || 0);
    if (typeof tripDetail?.grand_total === 'number') return Number(tripDetail.grand_total || 0);
    if (advanceItemsPreview.length)
      return advanceItemsPreview.reduce((acc, it) => acc + Number(it?.amount || 0), 0);
    return 0;
  }, [advance, tripDetail, advanceItemsPreview]);

  const lampiranDraft = useMemo(() => {
    return {
      needsCashAdvance,
      advanceItems: advanceItemsPreview,
      advanceTotal: `Rp ${money(advanceTotalRaw)}`,
    };
  }, [needsCashAdvance, advanceItemsPreview, advanceTotalRaw]);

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

  // permissions
  const advanceStatus = up(advance?.status);
  const canApproveAdvance =
    !!advance && (advanceStatus === 'PENDING' || advanceStatus === 'SUBMITTED');
  const canPayAdvance =
    !!advance && (advanceStatus === 'APPROVED' || advanceStatus === 'PENDING_PAYMENT');

  const canSubmitRealization =
    !!advance &&
    (advanceStatus === 'PAID' || advanceStatus === 'APPROVED') &&
    up(advance?.realization_status) !== 'VERIFIED' &&
    up(advance?.realization_status) !== 'REALIZED';

  const canPayRealization =
    !!advance &&
    (up(advance?.realization_status) === 'SUBMITTED' ||
      up(advance?.realization_status) === 'VERIFIED' ||
      up(advance?.realization_status) === 'APPROVED') &&
    up(advance?.realization_payment_status) !== 'PAID';

  const reimbursementStatus = up(reimbursement?.status);
  const canApproveReimbursement =
    !!reimbursement && (reimbursementStatus === 'PENDING' || reimbursementStatus === 'SUBMITTED');
  const canPayReimbursement = !!reimbursement && reimbursementStatus === 'APPROVED';

  const handleBack = useCallback(() => router.back(), [router]);

  const onRefresh = useCallback(() => {
    mutate?.();
  }, [mutate]);

  // approve map (digits-only)
  const approvedMap = useMemo(() => {
    const map: Record<string, string> = {};
    (advanceItemsRaw || []).forEach((it: any, idx: number) => {
      const itemId = safeText(it?.id || it?.item_id || idx);
      const v = it?.approved_amount ?? it?.amount ?? it?.requested_amount ?? 0;
      map[itemId] = onlyDigits(String(Number(v) || 0));
    });
    return map;
  }, [advanceItemsRaw]);

  const [approvedInput, setApprovedInput] = useState<Record<string, string>>({});
  useEffect(() => {
    setApprovedInput(approvedMap);
  }, [approvedMap]);

  // ✅ digits-only (RupiahInput already sends digits, but keep safe)
  const updateApproved = (itemId: string, digits: string) => {
    setApprovedInput((p) => ({ ...p, [itemId]: onlyDigits(digits) }));
  };

  const [approveOpen, setApproveOpen] = useState(false);

  const doApproveAdvanceConfirmed = async () => {
    if (!advance?.id) return toast.error('Advance tidak ditemukan');

    const items = (advanceItemsRaw || [])
      .map((it: any, idx: number) => {
        const itemId = safeText(it?.id || it?.item_id || idx);
        return {
          item_id: itemId,
          approved_amount: toIntString(approvedInput[itemId] ?? '0'), // backend: number string
        };
      })
      .filter((x) => !!x.item_id);

    const fn =
      (actions as any)?.approveAdvance ||
      (actions as any)?.approveCashAdvance ||
      (actions as any)?.approveTripAdvance;

    if (typeof fn !== 'function') {
      toast.error('Method approveAdvance tidak ada di useFinancePengajuanAction');
      return;
    }

    try {
      await fn(safeText(advance.id), { note: safeText(note) || null, items });
      await mutate?.();
      toast.success('Approve cash advance berhasil');
      setApproveOpen(false);
      router.push('/dinas/finance/pembayaran');
    } catch (e: any) {
      toast.error(safeText(e?.message) || 'Gagal approve cash advance');
    }
  };

  // Placeholder handlers (wire sesuai hook lu)
  const doPayAdvance = async () => toast.message('Hook payAdvance belum diwire');
  const doSubmitRealization = async () => toast.message('Hook submitRealization belum diwire');
  const doPayRealization = async () => toast.message('Hook payRealization belum diwire');
  const doApproveReimbursement = async () =>
    toast.message('Hook approveReimbursement belum diwire');
  const doPayReimbursement = async () => toast.message('Hook payReimbursement belum diwire');

  // Draft/Berkas
  const openBerkas = useCallback(() => {
    if (typeof window === 'undefined') return;
    window.open(`/business-trip/finance/${encodeId(String(id))}`, '_blank');
  }, [id]);

  const openDraft = useCallback(() => {
    if (typeof window === 'undefined') return;
    window.open(`/business-trip/finance/${encodeId(String(id))}`, '_blank');
  }, [id]);

  if (loading) return <FinancePengajuanSkeleton />;

  if (error) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
        Gagal load detail finance:{' '}
        {safeText((error as any)?.message) || safeText(error) || 'Unknown error'}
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

  const tripStatus = safeText((trip as any)?.status) || 'SUBMITTED';
  const requesterName = fullNameSimple(requesterProfile || requester);
  const requesterNip = safeText((requesterProfile || requester)?.nip) || '-';

  const company =
    safeText((requesterProfile || requester)?.company?.name) ||
    companyOf(requesterProfile || requester);
  const division = deptOf(requesterProfile || requester);
  const position = posOf(requesterProfile || requester);

  const startISO = (trip as any)?.trip_detail?.start_date || (trip as any)?.start_date || '';
  const endISO = (trip as any)?.trip_detail?.end_date || (trip as any)?.end_date || '';
  const periodeLabel = `${fmtDateIDLong(startISO)} s/d ${fmtDateIDLong(endISO)}`;

  const startTime = (trip as any)?.trip_detail?.start_time || (trip as any)?.start_time || '';
  const endTime = (trip as any)?.trip_detail?.end_time || (trip as any)?.end_time || '';
  const jamLabel =
    startTime || endTime
      ? `${fmtTimeHHmm(startTime) || '-'} s/d ${fmtTimeHHmm(endTime) || '-'}`
      : '-';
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

      <Button
        type="button"
        variant="outline-general"
        size="small"
        onClick={openBerkas}
        className="hidden lg:inline-flex"
      >
        <RefreshCw className={`mr-2 h-4 w-4 ${isValidating ? 'animate-spin' : ''}`} />
        Refresh
      </Button>

      <Button variant="outline-general" onClick={openBerkas}>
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
      {/* Desktop header */}
      <div className="hidden lg:block" data-hide-on-print>
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-semibold tracking-tight text-black">
                Detail Pengajuan Dinas (Finance)
              </h1>
              <span className={statusChipClass(tripStatus)}>{up(tripStatus)}</span>
            </div>
            <div className="text-sm font-semibold text-black/55">
              {requesterName} • {id}
            </div>
          </div>

          {desktopActions}
        </div>
      </div>

      {/* Mobile hero (premium) */}
      {isMobile ? (
        <MobileHeroCard
          title="Detail Pengajuan Dinas (Finance)"
          requesterName={requesterName}
          requesterNip={requesterNip}
          id={id}
          statusLabel={tripStatus}
          onBack={handleBack}
          onRefresh={onRefresh}
          onOpenBerkas={openBerkas}
          onOpenDraft={openDraft}
          company={company}
          division={division}
          position={position}
          periodeLabel={periodeLabel}
          jamLabel={jamLabel}
          attachmentsCount={attachments?.length || 0}
        />
      ) : null}

      {/* CONFIRM DIALOG (Approve Advance) */}
      <AlertDialog open={approveOpen} onOpenChange={setApproveOpen}>
        <AlertDialogContent className="rounded-3xl border border-black/10 bg-white shadow-[0_18px_55px_rgba(0,0,0,0.12)] sm:max-w-[760px]">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-black">Approve Cash Advance?</AlertDialogTitle>
            <AlertDialogDescription className="text-black/55">
              Setelah approve, status advance berubah menjadi <b className="text-black">APPROVED</b>{' '}
              dan kamu akan diarahkan ke halaman <b className="text-black">Pembayaran</b>.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              className="rounded-2xl border border-black/10 bg-white font-semibold text-black hover:bg-black/[0.03]"
              disabled={actions.loading || uploadingProof}
            >
              Batal
            </AlertDialogCancel>
            <AlertDialogAction
              className="rounded-2xl bg-black font-semibold text-white hover:bg-[#3C3C3D]"
              disabled={actions.loading || uploadingProof}
              onClick={doApproveAdvanceConfirmed}
            >
              Ya, Approve
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <div
        className={['grid gap-3', hasReimbursement ? 'lg:grid-cols-2' : 'lg:grid-cols-1'].join(' ')}
        data-hide-on-print
      >
        <FinanceAdvancePremiumCard
          exists={!!advance}
          status={safeText(advance?.status) || 'PENDING'}
          items={advanceItemsPreview}
          approvedInput={approvedInput}
          onChangeApprovedInput={updateApproved}
          disabled={actions.loading || uploadingProof}
          canApprove={canApproveAdvance}
          canPay={canPayAdvance}
          canSubmitRealization={canSubmitRealization}
          canPayRealization={canPayRealization}
          onApprove={() => setApproveOpen(true)}
          onPay={doPayAdvance}
          onSubmitRealization={doSubmitRealization}
          onPayRealization={doPayRealization}
        />

        <FinanceReimbursementPremiumCard
          exists={!!reimbursement}
          status={safeText(reimbursement?.status) || 'PENDING'}
          items={reimbursementItems}
          disabled={actions.loading}
          canApprove={canApproveReimbursement}
          canPay={canPayReimbursement}
          onApprove={doApproveReimbursement}
          onPay={doPayReimbursement}
        />
      </div>

      {/* Desktop only: preview forms */}
      {!isMobile ? (
        <Card className="border-slate-200 p-0">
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
      ) : null}

      {isMobile ? (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-black/10 bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/70 lg:hidden">
          <div className="mx-auto w-full max-w-6xl px-4 py-3 pb-[calc(12px+env(safe-area-inset-bottom))]">
            <div className="grid grid-cols-2 gap-3">
              {/* APPROVE */}
              <Button
                type="button"
                variant="black"
                className="h-12 w-full rounded-2xl"
                onClick={() => setApproveOpen(true)}
                disabled={actions.loading || !canApproveAdvance}
              >
                <CheckCircle2 className="mr-2 h-4 w-4" />
                Approve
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
