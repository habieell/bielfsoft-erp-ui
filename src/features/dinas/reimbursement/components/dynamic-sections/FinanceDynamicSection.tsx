// ui-hris/src/features/dinas/reimbursement/components/dynamic-sections/FinanceDynamicSection.tsx
'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Loader2,
  CheckCircle2,
  XCircle,
  Wallet,
  ReceiptText,
  FileText,
  ClipboardList,
  BadgeCheck,
} from 'lucide-react';

import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';

import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
} from '@/components/ui/alert-dialog';

import axios from '@/utils/axios';

/* ===================== Types ===================== */

type ReimItem = {
  expense_id: string;
  amount: number;
  approved_amount: number | null;
  note?: string | null;
  status?: string | null;
};

type TripReimbursement = {
  id: string;
  total_amount: number;
  approved_amount: number | null;
  status?: string | null;
  note?: string | null;
  items: ReimItem[];
};

type TripDetailResponse = {
  id: string; // REQUEST ID
  note?: string | null;
  status?: string | null;
  trip_reimbursement?: TripReimbursement | null;
};

/* ===================== Helpers ===================== */

function safeText(v: unknown) {
  return String(v ?? '').trim();
}

function up(v: unknown) {
  return safeText(v).toUpperCase();
}

function digitsOnlyString(v: string) {
  return v.replace(/[^\d]/g, '');
}

function fmtIDR(n: number) {
  if (!Number.isFinite(n)) return '-';
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(n);
}

function badgeForStatus(status?: string | null) {
  const s = up(status);
  if (!s) return { variant: 'outline' as const, label: '—' };

  if (s === 'APPROVED') return { variant: 'success' as const, label: 'APPROVED' };
  if (s === 'PAID') return { variant: 'success' as const, label: 'PAID' };
  if (s === 'VERIFIED') return { variant: 'blue' as const, label: 'VERIFIED' };
  if (s === 'REJECTED') return { variant: 'danger' as const, label: 'REJECTED' };
  if (s === 'CANCELED') return { variant: 'grey-500' as const, label: 'CANCELED' };
  if (s === 'DRAFT') return { variant: 'outline' as const, label: 'DRAFT' };
  if (s === 'SUBMITTED' || s === 'PENDING' || s === 'PENDING_APPROVAL')
    return { variant: 'pending' as const, label: s };
  return { variant: 'outline' as const, label: s };
}

/* ===================== API ===================== */

async function apiGetTripFinanceDetail(requestId: string) {
  const res = await axios.get(`/v1/business-trip/finance/${requestId}`);
  return res.data?.data as TripDetailResponse;
}

async function apiGetReimbursementQueue() {
  const res = await axios.get(`/v1/business-trip/finance`, {
    params: { type: 'reimbursement_queue', page: 1, per_page: 50 },
  });
  return res.data?.data || [];
}

/* ===================== UI atoms ===================== */

function PageShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="w-full overflow-x-hidden">
      <div className="mx-auto w-full max-w-[1040px] px-4 pb-28 sm:pb-8">{children}</div>
    </div>
  );
}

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
    <div className="flex items-start gap-3">
      <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-black/[0.05]">
        <Icon className="h-4 w-4 text-black/60" />
      </span>
      <div className="min-w-0">
        <div className="text-sm font-semibold text-black">{title}</div>
        {subtitle ? <div className="text-xs font-medium text-black/45">{subtitle}</div> : null}
      </div>
    </div>
  );
}

function StatChip({
  icon: Icon,
  label,
  value,
  mono,
}: {
  icon: any;
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex min-w-0 items-start gap-2 rounded-2xl border border-black/10 bg-white px-3 py-2 shadow-sm">
      <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-2xl bg-black/[0.04]">
        <Icon className="h-4 w-4 text-black/55" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-[11px] font-semibold text-black/45">{label}</div>
        <div
          className={[
            'mt-0.5 min-w-0 text-[13px] font-semibold break-words text-black tabular-nums',
            mono ? 'font-mono text-[12px] font-medium' : '',
          ].join(' ')}
          title={value}
        >
          {value}
        </div>
      </div>
    </div>
  );
}

function BannerError({ msg }: { msg: string }) {
  return (
    <Card className="rounded-3xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-700 shadow-sm">
      <div className="flex items-start gap-2">
        <XCircle className="mt-0.5 h-5 w-5" />
        <div className="min-w-0">{msg}</div>
      </div>
    </Card>
  );
}

function Skeleton() {
  return (
    <PageShell>
      <div className="space-y-4">
        <div className="h-8 w-56 rounded-2xl bg-black/10" />
        <div className="h-24 rounded-3xl bg-black/5" />
        <div className="h-56 rounded-3xl bg-black/5" />
      </div>
    </PageShell>
  );
}

/* ===================== Component ===================== */

export default function FinanceDynamicSection() {
  const router = useRouter();
  const params = useParams();
  const rawId = safeText((params as any)?.id);

  const [loading, setLoading] = useState(true);
  const [errMsg, setErrMsg] = useState('');
  const [data, setData] = useState<TripDetailResponse | null>(null);

  const [approveOpen, setApproveOpen] = useState(false);
  const [approveSubmitting, setApproveSubmitting] = useState(false);
  const [approveNote, setApproveNote] = useState('');
  const [itemsInput, setItemsInput] = useState<Record<string, string>>({});

  const reim = data?.trip_reimbursement ?? null;

  const requestedTotal = useMemo(() => {
    return reim?.items.reduce((a, b) => a + Number(b.amount || 0), 0) || 0;
  }, [reim]);

  const approvedPreviewTotal = useMemo(() => {
    return (
      reim?.items.reduce((a, it) => {
        const v = itemsInput[it.expense_id];
        return a + Number(v || it.amount || 0);
      }, 0) || 0
    );
  }, [reim, itemsInput]);

  const hydrateInputs = useCallback((d: TripDetailResponse | null) => {
    const map: Record<string, string> = {};
    d?.trip_reimbursement?.items.forEach((it) => {
      map[it.expense_id] = String(Math.trunc(it.amount));
    });
    setItemsInput(map);
  }, []);

  const loadDetail = useCallback(async () => {
    if (!rawId) return;

    setLoading(true);
    setErrMsg('');

    try {
      const detail = await apiGetTripFinanceDetail(rawId);
      setData(detail);
      hydrateInputs(detail);
    } catch (e: any) {
      if (e?.response?.status === 404) {
        try {
          const queue = await apiGetReimbursementQueue();
          const found = queue.find(
            (r: any) => r.id === rawId || r.trip_reimbursement?.id === rawId
          );

          if (!found?.id) throw new Error();
          const detail = await apiGetTripFinanceDetail(found.id);
          setData(detail);
          hydrateInputs(detail);
        } catch {
          setErrMsg('Data reimbursement tidak ditemukan.');
        }
      } else if (e?.response?.status === 401) {
        setErrMsg('Please login first');
      } else {
        setErrMsg(e?.message || 'Terjadi error');
      }
    } finally {
      setLoading(false);
    }
  }, [rawId, hydrateInputs]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  /* ===================== APPROVE (PAKAI trip_reimbursement.id) ===================== */

  const onSubmitApprove = async () => {
    const local = reim;
    const reimbursementId = local?.id;

    if (!reimbursementId || !local) {
      setErrMsg('Reimbursement ID tidak ditemukan.');
      return;
    }

    setApproveSubmitting(true);
    setErrMsg('');

    try {
      const items = local.items.map((it) => ({
        expense_id: it.expense_id,
        approved_amount: digitsOnlyString(itemsInput[it.expense_id] ?? String(it.amount)),
      }));

      await axios.post(`/v1/business-trip/finance/${reimbursementId}/reimbursement/approve`, {
        note: approveNote || '',
        items,
      });

      setApproveOpen(false);
      setApproveNote('');
      await loadDetail();
    } catch (e: any) {
      setErrMsg(e?.response?.data?.message || e?.message || 'Approve gagal');
    } finally {
      setApproveSubmitting(false);
    }
  };

  /* ===================== Derived labels ===================== */

  const tripBadge = badgeForStatus(data?.status);
  const reimBadge = badgeForStatus(reim?.status);

  const canApprove = !!reim && !loading && !errMsg;

  /* ===================== Render ===================== */

  if (loading) return <Skeleton />;

  return (
    <PageShell>
      <div className="space-y-4">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <h2 className="text-2xl font-semibold tracking-tight text-black">
              Reimbursement Review
            </h2>
            <p className="text-sm font-medium text-black/50">
              Finance approval untuk reimbursement (per item).
            </p>
          </div>

          <div className="hidden items-center gap-2 sm:flex">
            <Button
              variant="outline-general"
              className="h-10 rounded-2xl"
              onClick={() => router.back()}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>

            <AlertDialog open={approveOpen} onOpenChange={setApproveOpen}>
              <AlertDialogTrigger asChild>
                <Button variant="black" className="h-10 rounded-2xl" disabled={!canApprove}>
                  Approve
                </Button>
              </AlertDialogTrigger>

              {/* MODAL: full-width + scrollable on mobile, sticky footer */}
              <AlertDialogContent className="w-[calc(100vw-1.5rem)] max-w-4xl rounded-3xl p-0 sm:w-full">
                <div className="flex max-h-[85dvh] flex-col overflow-hidden sm:max-h-[85vh]">
                  {/* modal header */}
                  <div className="border-b border-black/10 bg-black/[0.03] px-4 py-3">
                    <AlertDialogHeader className="space-y-1">
                      <AlertDialogTitle className="text-base">
                        Approve Reimbursement
                      </AlertDialogTitle>
                      <AlertDialogDescription className="text-xs">
                        Approved amount harus berupa <b>string angka</b> (tanpa titik/koma).
                      </AlertDialogDescription>
                    </AlertDialogHeader>

                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      <StatChip
                        icon={ReceiptText}
                        label="Total Requested"
                        value={fmtIDR(requestedTotal)}
                      />
                      <StatChip
                        icon={BadgeCheck}
                        label="Total Approved (preview)"
                        value={fmtIDR(approvedPreviewTotal)}
                      />
                    </div>
                  </div>

                  {/* modal body (scroll) */}
                  <div className="flex-1 overflow-y-auto px-4 py-4">
                    <div className="space-y-3">
                      <div className="rounded-3xl border border-black/10 bg-white p-3 shadow-sm">
                        <div className="text-xs font-semibold text-black/60">Catatan approval</div>
                        <Textarea
                          className="mt-2 min-h-[92px] rounded-2xl border-black/10 bg-white text-sm"
                          placeholder="Optional: alasan approval / catatan perbaikan…"
                          value={approveNote}
                          onChange={(e) => setApproveNote(e.target.value)}
                        />
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="text-sm font-semibold text-black">Items</div>
                        <Button
                          type="button"
                          variant="outline-general"
                          className="h-9 rounded-2xl"
                          onClick={() => {
                            // reset semua approved = requested
                            const map: Record<string, string> = {};
                            (reim?.items || []).forEach(
                              (it) => (map[it.expense_id] = String(Math.trunc(it.amount)))
                            );
                            setItemsInput(map);
                          }}
                        >
                          Reset ke Requested
                        </Button>
                      </div>

                      <div className="space-y-3">
                        {(reim?.items || []).map((it) => {
                          const approvedStr = itemsInput[it.expense_id] ?? '';
                          return (
                            <Card
                              key={it.expense_id}
                              className="rounded-3xl border border-black/10 bg-white p-4 shadow-sm"
                            >
                              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                <div className="min-w-0 flex-1 space-y-2">
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0">
                                      <div className="text-xs font-semibold text-black/55">
                                        Expense ID
                                      </div>
                                      <div className="truncate font-mono text-[12px] text-black/80">
                                        {it.expense_id}
                                      </div>
                                    </div>
                                    <Badge
                                      {...(badgeForStatus(it.status) as any)}
                                      variant={(badgeForStatus(it.status) as any).variant}
                                      size="small"
                                    >
                                      {(badgeForStatus(it.status) as any).label}
                                    </Badge>
                                  </div>

                                  {safeText(it.note) ? (
                                    <div className="rounded-2xl border border-black/10 bg-black/[0.02] px-3 py-2 text-sm text-black/80">
                                      <div className="text-[11px] font-semibold text-black/50">
                                        Note
                                      </div>
                                      <div className="mt-0.5 whitespace-pre-wrap">
                                        {safeText(it.note)}
                                      </div>
                                    </div>
                                  ) : null}

                                  <div className="grid gap-2 sm:grid-cols-2">
                                    <StatChip
                                      icon={Wallet}
                                      label="Requested"
                                      value={fmtIDR(Number(it.amount || 0))}
                                    />
                                    <StatChip
                                      icon={BadgeCheck}
                                      label="Approved (current)"
                                      value={
                                        it.approved_amount == null
                                          ? '—'
                                          : fmtIDR(Number(it.approved_amount || 0))
                                      }
                                    />
                                  </div>
                                </div>

                                <div className="w-full sm:max-w-[320px]">
                                  <div className="flex items-center justify-between">
                                    <div className="text-xs font-semibold text-black/70">
                                      Approved Amount
                                    </div>
                                    <Button
                                      type="button"
                                      variant="outline-general"
                                      className="h-8 rounded-2xl px-3 text-xs"
                                      onClick={() =>
                                        setItemsInput((prev) => ({
                                          ...prev,
                                          [it.expense_id]: String(Math.trunc(it.amount)),
                                        }))
                                      }
                                    >
                                      Use Requested
                                    </Button>
                                  </div>

                                  <Input
                                    value={approvedStr}
                                    onChange={(e) =>
                                      setItemsInput((prev) => ({
                                        ...prev,
                                        [it.expense_id]: digitsOnlyString(e.target.value),
                                      }))
                                    }
                                    inputMode="numeric"
                                    placeholder="contoh: 25000"
                                    className="mt-2 h-11 rounded-2xl border-black/10"
                                  />
                                  <div className="mt-1 text-[11px] font-medium text-black/45">
                                    angka saja (tanpa titik/koma)
                                  </div>
                                </div>
                              </div>
                            </Card>
                          );
                        })}
                      </div>

                      {!reim?.items?.length ? (
                        <Card className="rounded-3xl border border-black/10 bg-white p-6 text-center text-sm font-semibold text-black/55 shadow-sm">
                          Belum ada item reimbursement.
                        </Card>
                      ) : null}
                    </div>
                  </div>

                  {/* modal footer (sticky) */}
                  <div className="border-t border-black/10 bg-white px-4 py-3">
                    <AlertDialogFooter className="gap-2 sm:gap-2">
                      <Button
                        variant="outline-general"
                        className="h-10 w-full rounded-2xl sm:w-auto"
                        onClick={() => setApproveOpen(false)}
                      >
                        Cancel
                      </Button>

                      <Button
                        variant="black"
                        className="h-10 w-full rounded-2xl sm:w-auto"
                        onClick={onSubmitApprove}
                        disabled={approveSubmitting}
                      >
                        {approveSubmitting ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Submitting...
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="mr-2 h-4 w-4" />
                            Confirm Approve
                          </>
                        )}
                      </Button>
                    </AlertDialogFooter>
                  </div>
                </div>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>

        {/* Error */}
        {errMsg ? <BannerError msg={errMsg} /> : null}

        {/* Summary */}
        {data ? (
          <Card className="overflow-hidden rounded-3xl border border-black/10 bg-white p-0 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
            <div className="border-b border-black/10 bg-black/[0.03] px-4 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <SectionTitle
                  icon={FileText}
                  title="Request Summary"
                  subtitle="Informasi request & reimbursement."
                />

                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={tripBadge.variant as any} size="small">
                    TRIP: {tripBadge.label}
                  </Badge>
                  <Badge variant={reimBadge.variant as any} size="small">
                    REIM: {reimBadge.label}
                  </Badge>
                </div>
              </div>
            </div>

            <div className="grid gap-3 p-4 sm:grid-cols-2">
              <StatChip
                icon={ClipboardList}
                label="Request ID"
                value={safeText(data.id) || '—'}
                mono
              />
              <StatChip
                icon={ReceiptText}
                label="Reimbursement ID"
                value={safeText(reim?.id) || '—'}
                mono
              />

              <StatChip icon={Wallet} label="Total Requested" value={fmtIDR(requestedTotal)} />
              <StatChip
                icon={BadgeCheck}
                label="Approved Amount"
                value={fmtIDR(Number(reim?.approved_amount || 0))}
              />

              {safeText(data.note) ? (
                <div className="sm:col-span-2">
                  <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-sm">
                    <div className="text-xs font-semibold text-black/60">Trip Note</div>
                    <div className="mt-1 text-sm font-medium whitespace-pre-wrap text-black/80">
                      {safeText(data.note)}
                    </div>
                  </Card>
                </div>
              ) : null}

              {safeText(reim?.note) ? (
                <div className="sm:col-span-2">
                  <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-sm">
                    <div className="text-xs font-semibold text-black/60">Reimbursement Note</div>
                    <div className="mt-1 text-sm font-medium whitespace-pre-wrap text-black/80">
                      {safeText(reim?.note)}
                    </div>
                  </Card>
                </div>
              ) : null}
            </div>
          </Card>
        ) : (
          <Card className="rounded-3xl border border-black/10 bg-white p-6 text-sm font-semibold text-black/55 shadow-sm">
            Data reimbursement tidak ditemukan / tidak bisa diakses.
          </Card>
        )}

        {/* Items list */}
        {data && reim ? (
          <Card className="overflow-hidden rounded-3xl border border-black/10 bg-white p-0 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
            <div className="border-b border-black/10 bg-black/[0.03] px-4 py-3">
              <SectionTitle
                icon={ReceiptText}
                title="Items"
                subtitle="Rincian item pengeluaran yang direimburse."
              />
            </div>

            {/* Mobile cards */}
            <div className="space-y-3 p-4 sm:hidden">
              {(reim.items || []).map((it) => (
                <Card
                  key={it.expense_id}
                  className="rounded-3xl border border-black/10 bg-white p-4 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-black/50">Expense ID</div>
                      <div className="truncate font-mono text-[12px] text-black/80">
                        {it.expense_id}
                      </div>
                    </div>
                    <Badge variant={(badgeForStatus(it.status) as any).variant} size="small">
                      {(badgeForStatus(it.status) as any).label}
                    </Badge>
                  </div>

                  {safeText(it.note) ? (
                    <div className="mt-3 rounded-2xl border border-black/10 bg-black/[0.02] px-3 py-2 text-sm text-black/80">
                      <div className="text-[11px] font-semibold text-black/50">Note</div>
                      <div className="mt-0.5 whitespace-pre-wrap">{safeText(it.note)}</div>
                    </div>
                  ) : null}

                  <div className="mt-3 grid gap-2">
                    <StatChip
                      icon={Wallet}
                      label="Requested"
                      value={fmtIDR(Number(it.amount || 0))}
                    />
                    <StatChip
                      icon={BadgeCheck}
                      label="Approved"
                      value={
                        it.approved_amount == null ? '—' : fmtIDR(Number(it.approved_amount || 0))
                      }
                    />
                  </div>
                </Card>
              ))}

              {!reim.items?.length ? (
                <Card className="rounded-3xl border border-black/10 bg-white p-6 text-center text-sm font-semibold text-black/55 shadow-sm">
                  Belum ada item reimbursement.
                </Card>
              ) : null}
            </div>

            {/* Desktop table */}
            <div className="hidden sm:block">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[980px] border-separate border-spacing-0">
                  <thead className="sticky top-0 z-10">
                    <tr className="bg-black text-left text-xs font-semibold tracking-wide text-white uppercase">
                      <th className="px-4 py-3">Expense ID</th>
                      <th className="px-4 py-3">Note</th>
                      <th className="px-4 py-3">Requested</th>
                      <th className="px-4 py-3">Approved</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="text-sm">
                    {(reim.items || []).map((it) => (
                      <tr
                        key={it.expense_id}
                        className="border-t border-black/10 hover:bg-black/[0.02]"
                      >
                        <td className="px-4 py-3 font-mono text-[12px] text-black/75">
                          {it.expense_id}
                        </td>
                        <td className="px-4 py-3 text-black/80">{safeText(it.note) || '—'}</td>
                        <td className="px-4 py-3 font-semibold text-black tabular-nums">
                          {fmtIDR(Number(it.amount || 0))}
                        </td>
                        <td className="px-4 py-3 font-semibold text-black tabular-nums">
                          {it.approved_amount == null
                            ? '—'
                            : fmtIDR(Number(it.approved_amount || 0))}
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={(badgeForStatus(it.status) as any).variant} size="small">
                            {(badgeForStatus(it.status) as any).label}
                          </Badge>
                        </td>
                      </tr>
                    ))}

                    {!reim.items?.length ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-4 py-8 text-center text-sm font-semibold text-black/45"
                        >
                          Belum ada item reimbursement.
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
            </div>
          </Card>
        ) : null}
      </div>

      {/* Mobile sticky action bar (UX) */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-black/10 bg-white/95 backdrop-blur sm:hidden">
        <div className="mx-auto w-full max-w-[1040px] px-4 py-3">
          <div className="flex items-center gap-2">
            <Button
              variant="outline-general"
              className="h-11 flex-1 rounded-2xl"
              onClick={() => router.back()}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>

            <AlertDialog open={approveOpen} onOpenChange={setApproveOpen}>
              <AlertDialogTrigger asChild>
                <Button variant="black" className="h-11 flex-1 rounded-2xl" disabled={!canApprove}>
                  Approve
                </Button>
              </AlertDialogTrigger>
              {/* reuse same modal */}
              <AlertDialogContent className="w-[calc(100vw-1.5rem)] max-w-4xl rounded-3xl p-0 sm:w-full">
                <div className="flex max-h-[85dvh] flex-col overflow-hidden sm:max-h-[85vh]">
                  <div className="border-b border-black/10 bg-black/[0.03] px-4 py-3">
                    <AlertDialogHeader className="space-y-1">
                      <AlertDialogTitle className="text-base">
                        Approve Reimbursement
                      </AlertDialogTitle>
                      <AlertDialogDescription className="text-xs">
                        Approved amount harus berupa <b>string angka</b> (tanpa titik/koma).
                      </AlertDialogDescription>
                    </AlertDialogHeader>

                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      <StatChip
                        icon={ReceiptText}
                        label="Total Requested"
                        value={fmtIDR(requestedTotal)}
                      />
                      <StatChip
                        icon={BadgeCheck}
                        label="Total Approved (preview)"
                        value={fmtIDR(approvedPreviewTotal)}
                      />
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto px-4 py-4">
                    <div className="space-y-3">
                      <div className="rounded-3xl border border-black/10 bg-white p-3 shadow-sm">
                        <div className="text-xs font-semibold text-black/60">Catatan approval</div>
                        <Textarea
                          className="mt-2 min-h-[92px] rounded-2xl border-black/10 bg-white text-sm"
                          placeholder="Optional: alasan approval / catatan perbaikan…"
                          value={approveNote}
                          onChange={(e) => setApproveNote(e.target.value)}
                        />
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="text-sm font-semibold text-black">Items</div>
                        <Button
                          type="button"
                          variant="outline-general"
                          className="h-9 rounded-2xl"
                          onClick={() => {
                            const map: Record<string, string> = {};
                            (reim?.items || []).forEach(
                              (it) => (map[it.expense_id] = String(Math.trunc(it.amount)))
                            );
                            setItemsInput(map);
                          }}
                        >
                          Reset
                        </Button>
                      </div>

                      <div className="space-y-3">
                        {(reim?.items || []).map((it) => (
                          <Card
                            key={it.expense_id}
                            className="rounded-3xl border border-black/10 bg-white p-4 shadow-sm"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <div className="text-xs font-semibold text-black/55">
                                  Expense ID
                                </div>
                                <div className="truncate font-mono text-[12px] text-black/80">
                                  {it.expense_id}
                                </div>
                              </div>
                              <Badge
                                variant={(badgeForStatus(it.status) as any).variant}
                                size="small"
                              >
                                {(badgeForStatus(it.status) as any).label}
                              </Badge>
                            </div>

                            {safeText(it.note) ? (
                              <div className="mt-3 rounded-2xl border border-black/10 bg-black/[0.02] px-3 py-2 text-sm text-black/80">
                                <div className="text-[11px] font-semibold text-black/50">Note</div>
                                <div className="mt-0.5 whitespace-pre-wrap">
                                  {safeText(it.note)}
                                </div>
                              </div>
                            ) : null}

                            <div className="mt-3 grid gap-2">
                              <StatChip
                                icon={Wallet}
                                label="Requested"
                                value={fmtIDR(Number(it.amount || 0))}
                              />
                              <div className="rounded-2xl border border-black/10 bg-white px-3 py-2 shadow-sm">
                                <div className="flex items-center justify-between">
                                  <div className="text-[11px] font-semibold text-black/45">
                                    Approved Amount
                                  </div>
                                  <Button
                                    type="button"
                                    variant="outline-general"
                                    className="h-8 rounded-2xl px-3 text-xs"
                                    onClick={() =>
                                      setItemsInput((prev) => ({
                                        ...prev,
                                        [it.expense_id]: String(Math.trunc(it.amount)),
                                      }))
                                    }
                                  >
                                    Use Requested
                                  </Button>
                                </div>
                                <Input
                                  value={itemsInput[it.expense_id] ?? ''}
                                  onChange={(e) =>
                                    setItemsInput((prev) => ({
                                      ...prev,
                                      [it.expense_id]: digitsOnlyString(e.target.value),
                                    }))
                                  }
                                  inputMode="numeric"
                                  placeholder="contoh: 25000"
                                  className="mt-2 h-11 rounded-2xl border-black/10"
                                />
                                <div className="mt-1 text-[11px] font-medium text-black/45">
                                  angka saja (tanpa titik/koma)
                                </div>
                              </div>
                            </div>
                          </Card>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-black/10 bg-white px-4 py-3">
                    <AlertDialogFooter className="gap-2 sm:gap-2">
                      <Button
                        variant="outline-general"
                        className="h-10 w-full rounded-2xl sm:w-auto"
                        onClick={() => setApproveOpen(false)}
                      >
                        Cancel
                      </Button>
                      <Button
                        variant="black"
                        className="h-10 w-full rounded-2xl sm:w-auto"
                        onClick={onSubmitApprove}
                        disabled={approveSubmitting}
                      >
                        {approveSubmitting ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Submitting...
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="mr-2 h-4 w-4" />
                            Confirm Approve
                          </>
                        )}
                      </Button>
                    </AlertDialogFooter>
                  </div>
                </div>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>
      </div>
    </PageShell>
  );
}
