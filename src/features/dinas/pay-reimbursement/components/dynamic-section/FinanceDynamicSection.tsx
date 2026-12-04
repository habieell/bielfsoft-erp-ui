// ui-hris/src/features/dinas/pay-reimbursement/components/dynamic-section/FinanceDynamicSection.tsx
'use client';

import { useEffect, useMemo, useState, useCallback } from 'react';
import useSWR from 'swr';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Upload,
  Wallet,
  CalendarDays,
  ReceiptText,
  Users,
  FileText,
  X,
} from 'lucide-react';

import axiosInstance, { endpoints } from '@/utils/axios';

import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import {
  usePayReimbursementAction,
  type PayReimbursementPayload,
} from '../../hooks/usePayReimbursementAction';
import type { PayTo } from '../../hooks/usePayReimbursementQueue';

/* ===================== Types ===================== */

type ApiResponse<T> = {
  status: number;
  message: string;
  data: T;
  meta?: any;
};

type UserLite = {
  id: string;
  nip?: string;
  first_name?: string;
  last_name?: string;
};

type TripMember = {
  id: string; // pay_to_member_id
  role: string;
  user: UserLite;
};

type TypeInfo = {
  id: string;
  name: string;
  code: string;
  kind: string;
};

type TripReimbursement = {
  id: string;
  request_id: string;
  total_amount: number;
  approved_amount: number;
  currency_code: string;
  pay_to: PayTo;
  status: string;
  note?: string;
};

type FinanceDetail = {
  id: string; // request_id
  kind: string;
  requester_id: string;
  status: string;

  requester?: UserLite;
  type_info?: TypeInfo;

  note?: string;
  created_at?: string;
  updated_at?: string;

  members?: TripMember[];
  trip_reimbursement?: TripReimbursement;
};

/* ===================== Helpers ===================== */

function safeText(v: unknown) {
  return String(v ?? '').trim();
}

function up(v: unknown) {
  return safeText(v).toUpperCase();
}

function fullName(u?: UserLite) {
  if (!u) return '—';
  const fn = safeText(u.first_name);
  const ln = safeText(u.last_name);
  const name = `${fn} ${ln}`.trim();
  return name || '—';
}

function fmtMoney(n?: number | null) {
  const x = Number(n);
  if (!Number.isFinite(x)) return '—';
  return new Intl.NumberFormat('id-ID').format(x);
}

function fmtDate(d?: string) {
  if (!d) return '—';
  const dt = new Date(d);
  if (Number.isNaN(+dt)) return '—';
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(dt);
}

function todayISO() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function pickDefaultMemberId(members?: TripMember[]) {
  const list = members || [];
  const pic = list.find((x) => up(x.role) === 'PIC');
  return (pic || list[0])?.id || '';
}

function memberLabel(m: TripMember) {
  const name = fullName(m.user);
  const nip = safeText(m.user?.nip) ? ` • ${safeText(m.user?.nip)}` : '';
  const role = safeText(m.role) ? ` (${safeText(m.role)})` : '';
  return `${name}${nip}${role}`;
}

/* ===================== Fetcher ===================== */

async function fetchDetail(url: string) {
  const res = await axiosInstance.get(url);
  return res.data as ApiResponse<FinanceDetail>;
}

/* ===================== Small UI helpers ===================== */

function PageShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="w-full overflow-x-hidden">
      <div className="mx-auto w-full max-w-[1040px] px-4 sm:px-0">{children}</div>
    </div>
  );
}

function StatChip({
  icon: Icon,
  label,
  value,
  title,
}: {
  icon: any;
  label: string;
  value: string;
  title?: string;
}) {
  return (
    <div className="flex min-w-0 items-start gap-2 rounded-2xl border border-black/10 bg-white px-3 py-2 shadow-[0_10px_30px_rgba(0,0,0,0.04)]">
      <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-2xl bg-black/[0.04]">
        <Icon className="h-4 w-4 text-black/60" />
      </span>
      <div className="min-w-0">
        <div className="text-[11px] font-semibold text-black/45">{label}</div>
        <div
          className="mt-0.5 min-w-0 text-[13px] leading-tight font-semibold break-words text-black tabular-nums"
          title={title ?? value}
        >
          {value}
        </div>
      </div>
    </div>
  );
}

function SegmentedPayTo({ value, onChange }: { value: PayTo; onChange: (v: PayTo) => void }) {
  return (
    <div className="inline-flex h-10 w-full overflow-hidden rounded-2xl border border-black/10 bg-white shadow-sm sm:w-auto">
      <button
        type="button"
        onClick={() => onChange('EMPLOYEE')}
        aria-pressed={value === 'EMPLOYEE'}
        className={[
          'inline-flex flex-1 items-center justify-center px-3 text-sm font-semibold transition',
          'focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:outline-none',
          value === 'EMPLOYEE' ? 'bg-black text-white' : 'text-black/70 hover:bg-black/[0.03]',
        ].join(' ')}
      >
        EMPLOYEE
      </button>
      <button
        type="button"
        onClick={() => onChange('COMPANY')}
        aria-pressed={value === 'COMPANY'}
        className={[
          'inline-flex flex-1 items-center justify-center border-l border-black/10 px-3 text-sm font-semibold transition',
          'focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:outline-none',
          value === 'COMPANY' ? 'bg-black text-white' : 'text-black/70 hover:bg-black/[0.03]',
        ].join(' ')}
      >
        COMPANY
      </button>
    </div>
  );
}

/* ===================== Component ===================== */

interface Props {
  requestId: string;
}
export default function FinanceDynamicSection({ requestId }: Props) {
  const router = useRouter();
  const detailUrl = useMemo(() => {
    if (!requestId) return null;
    return endpoints.dinas.finance.detail(requestId);
  }, [requestId]);

  const { data, error, mutate } = useSWR<ApiResponse<FinanceDetail>>(detailUrl, fetchDetail, {
    revalidateOnFocus: false,
  });

  const detail = data?.data;
  const loadingDetail = !detail && !error;

  const {
    pay,
    loading: actionLoading,
    success,
    reset,
    error: actionError,
  } = usePayReimbursementAction(requestId);

  const approvedAmount = detail?.trip_reimbursement?.approved_amount ?? 0;
  const currency = detail?.trip_reimbursement?.currency_code || 'IDR';
  const payToFromAPI = detail?.trip_reimbursement?.pay_to || 'EMPLOYEE';

  const members = useMemo<TripMember[]>(
    () => (detail?.members ? detail.members : []),
    [detail?.members]
  );

  const employeeOptions = useMemo(() => {
    return members.map((m) => ({ id: m.id, label: memberLabel(m) }));
  }, [members]);

  const [amount, setAmount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<string>('TRANSFER');
  const [paymentDate, setPaymentDate] = useState<string>(todayISO());
  const [paymentRef, setPaymentRef] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [payTo, setPayTo] = useState<PayTo>('EMPLOYEE');
  const [payToMemberId, setPayToMemberId] = useState<string>('');
  const [attachment, setAttachment] = useState<File | null>(null);

  const [submitError, setSubmitError] = useState<string>('');
  const [submitSuccess, setSubmitSuccess] = useState<string>('');

  const isRefRequired = useMemo(() => up(paymentMethod) === 'TRANSFER', [paymentMethod]);
  const isAttachmentRequired = true;

  // init form when detail loaded
  useEffect(() => {
    if (!detail) return;

    setAmount(approvedAmount || 0);
    setNote(detail.trip_reimbursement?.note || detail.note || '');
    setPayTo(payToFromAPI);
    setPayToMemberId(pickDefaultMemberId(detail.members));
  }, [detail, approvedAmount, payToFromAPI]);

  // keep pay_to_member_id consistent
  useEffect(() => {
    if (payTo === 'COMPANY') {
      if (payToMemberId) setPayToMemberId('');
      return;
    }
    if (!payToMemberId) {
      setPayToMemberId(pickDefaultMemberId(members));
    }
  }, [payTo, payToMemberId, members]);

  // show api action error
  useEffect(() => {
    if (actionError) setSubmitError(actionError);
  }, [actionError]);

  // auto redirect after success
  useEffect(() => {
    if (!success) return;

    const t = window.setTimeout(() => {
      router.replace('/dinas/pay-reimbursement');
      reset();
    }, 700);

    return () => window.clearTimeout(t);
  }, [success, router, reset]);

  const shortId = useMemo(() => {
    if (!requestId) return '—';
    return requestId.length <= 14 ? requestId : `${requestId.slice(0, 8)}…${requestId.slice(-4)}`;
  }, [requestId]);

  const requesterName = fullName(detail?.requester);
  const requesterNip = safeText(detail?.requester?.nip) || '—';

  const maxAmountLabel = `${fmtMoney(approvedAmount)} ${currency}`;

  const canSubmit = useMemo(() => {
    if (!detail) return false;
    if (actionLoading) return false;

    if (!amount || Number.isNaN(Number(amount)) || Number(amount) <= 0) return false;
    if (Number(amount) > Number(approvedAmount)) return false;

    if (!paymentMethod) return false;
    if (!paymentDate) return false;

    if (isRefRequired && !safeText(paymentRef)) return false;
    if (isAttachmentRequired && !attachment) return false;

    if (payTo === 'EMPLOYEE' && !payToMemberId) return false;

    return true;
  }, [
    detail,
    actionLoading,
    amount,
    approvedAmount,
    paymentMethod,
    paymentDate,
    isRefRequired,
    paymentRef,
    isAttachmentRequired,
    attachment,
    payTo,
    payToMemberId,
  ]);

  const onSubmit = useCallback(async () => {
    setSubmitError('');
    setSubmitSuccess('');

    if (!detail) return;

    if (!amount || Number.isNaN(Number(amount)) || Number(amount) <= 0) {
      setSubmitError('Amount wajib diisi.');
      return;
    }

    if (Number(amount) > Number(approvedAmount)) {
      setSubmitError(`Amount tidak boleh melebihi max approved: ${maxAmountLabel}`);
      return;
    }

    if (!paymentMethod) {
      setSubmitError('Payment method wajib diisi.');
      return;
    }

    if (!paymentDate) {
      setSubmitError('Payment date wajib diisi.');
      return;
    }

    // ✅ REQUIRED ONLY FOR TRANSFER
    if (isRefRequired && !safeText(paymentRef)) {
      setSubmitError('Payment Ref wajib diisi untuk metode TRANSFER.');
      return;
    }

    // ✅ ATTACHMENT ALWAYS REQUIRED
    if (!attachment) {
      setSubmitError('Attachment (bukti pembayaran) wajib diupload.');
      return;
    }

    if (payTo === 'EMPLOYEE' && !payToMemberId) {
      setSubmitError('Pay To Member wajib dipilih untuk EMPLOYEE.');
      return;
    }

    const payload: PayReimbursementPayload = {
      kind: 'REIMBURSEMENT',
      amount: Number(amount),
      payment_method: paymentMethod,
      payment_date: paymentDate,
      payment_ref: safeText(paymentRef) ? paymentRef : undefined,
      note: safeText(note) ? note : undefined,
      pay_to: payTo,
      pay_to_member_id: payTo === 'EMPLOYEE' ? payToMemberId : undefined,
      attachments: attachment, // required
    };

    try {
      await pay(payload);
      setSubmitSuccess('Payment berhasil disubmit. Redirecting…');
      mutate();
    } catch (e: any) {
      setSubmitError(e?.message || 'Gagal submit payment.');
    }
  }, [
    detail,
    amount,
    approvedAmount,
    maxAmountLabel,
    paymentMethod,
    paymentDate,
    isRefRequired,
    paymentRef,
    attachment,
    payTo,
    payToMemberId,
    note,
    pay,
    mutate,
  ]);

  /* ===================== States ===================== */

  if (error) {
    return (
      <PageShell>
        <Card className="rounded-3xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-700">
          <div className="font-semibold">Request failed</div>
          <div className="mt-2 text-xs font-medium break-all text-rose-700/80">{String(error)}</div>
        </Card>
      </PageShell>
    );
  }

  if (loadingDetail) {
    return (
      <PageShell>
        <Card className="rounded-3xl border border-black/10 bg-white px-4 py-6 text-sm font-semibold text-black/55 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
          Loading detail…
        </Card>
      </PageShell>
    );
  }

  if (!detail) {
    return (
      <PageShell>
        <Card className="rounded-3xl border border-black/10 bg-white px-4 py-6 text-sm font-semibold text-black/55 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
          Data tidak ditemukan / tidak bisa diakses.
        </Card>
      </PageShell>
    );
  }

  /* ===================== UI ===================== */

  return (
    <PageShell>
      <div className="space-y-5">
        {/* Header */}
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight text-black">Pay Reimbursement</h1>
            <p className="text-sm font-medium text-black/50">
              Requester: <span className="font-semibold text-black">{requesterName}</span> •{' '}
              {requesterNip} • ID: <span className="font-semibold text-black">{shortId}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline-general"
              size="small"
              className="h-10 w-24 rounded-2xl"
              onClick={() => router.back()}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
          </div>
        </div>

        {/* Summary */}
        <Card className="overflow-hidden rounded-3xl border border-black/10 bg-white p-0 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
          <div className="border-b border-black/10 bg-black/[0.04] px-4 py-3">
            <div className="flex items-start gap-3">
              <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full bg-black/10">
                <Image
                  src="/images/avatar.svg"
                  alt={requesterName}
                  width={44}
                  height={44}
                  className="h-11 w-11 object-cover"
                  unoptimized
                />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate text-[14px] font-semibold text-black">
                      {requesterName}
                    </div>
                    <div className="mt-1 text-[11px] font-medium text-black/45">
                      <span className="mr-1 font-semibold text-black/50">NIP:</span>
                      <span className="tabular-nums">{requesterNip}</span>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-[11px] font-semibold text-black/45">Max Approved</div>
                    <div className="text-[14px] font-bold text-black tabular-nums">
                      {fmtMoney(approvedAmount)} {currency}
                    </div>
                  </div>
                </div>

                <div className="mt-3 grid gap-2 sm:grid-cols-3">
                  <StatChip
                    icon={ReceiptText}
                    label="Jenis Dinas"
                    value={safeText(detail.type_info?.name) || '—'}
                  />
                  <StatChip
                    icon={Wallet}
                    label="Pay To (API)"
                    value={safeText(detail.trip_reimbursement?.pay_to) || '—'}
                  />
                  <StatChip
                    icon={CalendarDays}
                    label="Created"
                    value={fmtDate(detail.created_at)}
                    title={safeText(detail.created_at)}
                  />
                </div>
              </div>
            </div>
          </div>
        </Card>

        {/* Form */}
        <Card className="rounded-3xl border border-black/10 bg-white p-0 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
          <div className="border-b border-black/10 bg-black/[0.04] px-4 py-3">
            <div className="text-sm font-semibold text-black">Payment Form</div>
            <div className="text-xs font-medium text-black/45">
              Payment Ref wajib untuk <span className="font-semibold">TRANSFER</span>. Attachment
              wajib untuk semua metode.
            </div>
          </div>

          <div className="p-4">
            <div className="grid gap-4 lg:grid-cols-2">
              {/* LEFT */}
              <div className="space-y-4">
                <div className="rounded-3xl border border-black/10 bg-white p-4 shadow-sm">
                  <div className="text-sm font-semibold text-black">Payment Details</div>
                  <div className="mt-0.5 text-xs font-medium text-black/45">
                    Max approved:{' '}
                    <span className="font-semibold text-black/70">{maxAmountLabel}</span>
                  </div>

                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    {/* Amount */}
                    <div className="space-y-2 sm:col-span-2">
                      <div className="text-sm font-semibold text-black/80">Amount</div>
                      <div className="relative">
                        <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-xs font-semibold text-black/40">
                          IDR
                        </span>
                        <Input
                          type="number"
                          inputMode="numeric"
                          value={Number.isFinite(Number(amount)) ? String(amount) : '0'}
                          onChange={(e) => {
                            const v = e.target.value;
                            if (v === '') return setAmount(0);
                            setAmount(Number(v));
                          }}
                          min={0}
                          className="h-11 rounded-2xl border border-black/10 pl-12 text-sm font-semibold text-black shadow-sm focus-visible:ring-2 focus-visible:ring-black/20"
                        />
                      </div>
                      <div className="text-xs font-medium text-black/45">
                        Tidak boleh melebihi max approved.
                      </div>
                    </div>

                    {/* Method */}
                    <div className="space-y-2">
                      <div className="text-sm font-semibold text-black/80">Payment Method</div>
                      <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                        <SelectTrigger className="h-11 rounded-2xl border border-black/10 shadow-sm focus:ring-2 focus:ring-black/20">
                          <SelectValue placeholder="Pilih metode" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="TRANSFER">TRANSFER</SelectItem>
                          <SelectItem value="CASH">CASH</SelectItem>
                          <SelectItem value="OTHER">OTHER</SelectItem>
                        </SelectContent>
                      </Select>
                      <div className="text-xs font-medium text-black/45">
                        {isRefRequired
                          ? 'TRANSFER: Payment Ref wajib.'
                          : 'CASH/OTHER: Payment Ref opsional.'}
                      </div>
                    </div>

                    {/* Date */}
                    <div className="space-y-2">
                      <div className="text-sm font-semibold text-black/80">Payment Date</div>
                      <Input
                        type="date"
                        value={paymentDate}
                        onChange={(e) => setPaymentDate(e.target.value)}
                        className="h-11 rounded-2xl border border-black/10 shadow-sm focus-visible:ring-2 focus-visible:ring-black/20"
                      />
                    </div>

                    {/* Ref */}
                    <div className="space-y-2 sm:col-span-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-sm font-semibold text-black/80">
                          Payment Reference{' '}
                          {isRefRequired ? <span className="text-rose-600">*</span> : null}
                        </div>
                        <div className="text-xs font-semibold text-black/40">
                          {isRefRequired ? 'required' : 'optional'}
                        </div>
                      </div>

                      <Input
                        value={paymentRef}
                        onChange={(e) => setPaymentRef(e.target.value)}
                        placeholder="contoh: MBCA2143210XYZ"
                        className="h-11 rounded-2xl border border-black/10 shadow-sm focus-visible:ring-2 focus-visible:ring-black/20"
                      />

                      <div className="text-xs font-medium text-black/45">
                        {isRefRequired
                          ? 'Wajib diisi untuk metode TRANSFER.'
                          : 'Boleh dikosongkan untuk CASH / OTHER.'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Note */}
                <div className="rounded-3xl border border-black/10 bg-white p-4 shadow-sm">
                  <div className="text-sm font-semibold text-black">Catatan</div>
                  <div className="mt-3">
                    <Textarea
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Catatan pembayaran…"
                      className="min-h-[120px] rounded-2xl border border-black/10 shadow-sm focus-visible:ring-2 focus-visible:ring-black/20"
                    />
                    <div className="mt-2 text-xs font-medium text-black/45">Opsional.</div>
                  </div>
                </div>
              </div>

              {/* RIGHT */}
              <div className="space-y-4">
                <div className="rounded-3xl border border-black/10 bg-white p-4 shadow-sm">
                  <div className="flex items-center gap-2 text-sm font-semibold text-black">
                    <Users className="h-4 w-4 text-black/60" />
                    Receiver
                  </div>
                  <div className="mt-0.5 text-xs font-medium text-black/45">
                    Tentukan pembayaran ke employee atau company.
                  </div>

                  <div className="mt-4 space-y-3">
                    <div className="space-y-2">
                      <div className="text-sm font-semibold text-black/80">Pay To</div>
                      <SegmentedPayTo value={payTo} onChange={setPayTo} />
                      <div className="text-xs font-medium text-black/45">
                        Kalau <span className="font-semibold">COMPANY</span>, pay_to_member_id akan
                        dikosongkan.
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="text-sm font-semibold text-black/80">Pay To Member</div>

                      {payTo === 'EMPLOYEE' ? (
                        <Select value={payToMemberId} onValueChange={setPayToMemberId}>
                          <SelectTrigger className="h-11 rounded-2xl border border-black/10 shadow-sm focus:ring-2 focus:ring-black/20">
                            <SelectValue placeholder="Pilih member..." />
                          </SelectTrigger>
                          <SelectContent>
                            {employeeOptions.length ? (
                              employeeOptions.map((opt) => (
                                <SelectItem key={opt.id} value={opt.id}>
                                  {opt.label}
                                </SelectItem>
                              ))
                            ) : (
                              <SelectItem value="__none" disabled>
                                Tidak ada member
                              </SelectItem>
                            )}
                          </SelectContent>
                        </Select>
                      ) : (
                        <Input
                          value="(COMPANY) - tidak perlu member"
                          disabled
                          className="h-11 rounded-2xl border border-black/10 bg-black/[0.02]"
                        />
                      )}

                      <div className="text-xs font-medium text-black/45">
                        Default diambil dari member PIC / member pertama.
                      </div>
                    </div>
                  </div>
                </div>

                {/* Attachment (REQUIRED) */}
                <div className="rounded-3xl border border-black/10 bg-white p-4 shadow-sm">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-sm font-semibold text-black">
                      Attachment <span className="text-rose-600">*</span>
                    </div>
                    <div className="text-xs font-semibold text-black/40">required</div>
                  </div>

                  <div className="mt-0.5 text-xs font-medium text-black/45">
                    Wajib upload bukti pembayaran.
                  </div>

                  <div className="mt-4 space-y-3">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <Input
                        type="file"
                        onChange={(e) => setAttachment(e.target.files?.[0] || null)}
                        className="h-11 rounded-2xl border border-black/10 bg-white shadow-sm"
                      />

                      {attachment ? (
                        <Button
                          type="button"
                          variant="outline-black"
                          size="small"
                          className="h-11 rounded-2xl"
                          onClick={() => setAttachment(null)}
                          title="Remove attachment"
                        >
                          <X className="mr-2 h-4 w-4" />
                          Remove
                        </Button>
                      ) : null}
                    </div>

                    {attachment ? (
                      <div className="rounded-2xl border border-black/10 bg-white px-3 py-2 text-xs font-semibold text-black/70">
                        Selected: <span className="font-bold text-black">{attachment.name}</span>
                      </div>
                    ) : (
                      <div className="rounded-2xl border border-dashed border-black/10 bg-white px-3 py-2 text-xs font-medium text-black/45">
                        Belum ada file dipilih.
                      </div>
                    )}
                  </div>
                </div>

                {/* Alerts */}
                {submitError ? (
                  <div className="rounded-3xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-700">
                    {submitError}
                  </div>
                ) : null}

                {submitSuccess || success ? (
                  <div className="rounded-3xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-700">
                    {submitSuccess || 'Payment berhasil disubmit. Redirecting…'}
                  </div>
                ) : null}

                {/* Actions */}
                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <Button
                    type="button"
                    variant="outline-black"
                    size="small"
                    className="h-11 rounded-2xl"
                    onClick={() => router.push('/dinas/pay-reimbursement')}
                    disabled={actionLoading}
                  >
                    Cancel
                  </Button>

                  <Button
                    type="button"
                    variant="black"
                    size="small"
                    className="h-11 rounded-2xl"
                    onClick={onSubmit}
                    disabled={!canSubmit}
                    title={!canSubmit ? 'Lengkapi field wajib terlebih dahulu' : 'Submit payment'}
                  >
                    <Upload className="mr-2 h-4 w-4" />
                    {actionLoading ? 'Submitting…' : 'Submit Payment'}
                  </Button>
                </div>

                <div className="text-xs font-medium text-black/40">
                  Field wajib: Attachment. Payment Ref wajib hanya untuk TRANSFER.
                </div>
              </div>
            </div>

            {/* optional small hint block */}
            <div className="mt-4 rounded-2xl border border-black/10 bg-black/[0.02] p-3 text-xs font-medium text-black/55">
              <span className="inline-flex items-center gap-2">
                <FileText className="h-4 w-4 text-black/45" />
                Pastikan bukti pembayaran sesuai metode yang dipilih.
              </span>
            </div>
          </div>
        </Card>
      </div>
    </PageShell>
  );
}
