'use client';

import type { ReactNode } from 'react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Printer, RefreshCw, MapPin, CalendarDays, User2, ShieldCheck, Wallet } from 'lucide-react';

import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

import type { BusinessTrip, BusinessTripApproval } from '@/types/dinas';
import { fmtLocalDateDDMMYYYY } from '@/utils/datetime';
import axiosInstance from '@/utils/axios';

import { usePengajuanDinasDetail } from '@/features/dinas/pengajuan/hooks/usePengajuanDinasDetail';
import { useResolvedManager } from '@/features/dinas/pengajuan/hooks/useResolvedManager';
import { useGetUserById } from '@/api/employee';

import FormCetakSuratTugas from '@/features/dinas/pengajuan/components/add/FormCetakSuratTugas';
import FormLampiranDinas from '@/features/dinas/pengajuan/components/add/FormLampiranDinas';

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
    safeText(u?.id) ||
    '-'
  );
}

function formatPrintedDate(date: Date): string {
  return date.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
}

function isApprovedStatus(v?: string | null) {
  const s = String(v || '').toUpperCase();
  return s === 'APPROVE' || s === 'APPROVED';
}

function getApprovalFlag(approvals: BusinessTripApproval[], level: string) {
  const key = String(level || '').toUpperCase();

  const hit = (approvals || []).find((a: any) => {
    const lvl = String(a?.approver_level || '').toUpperCase();
    return lvl === key || lvl.includes(key);
  });

  const approver = (hit as any)?.approver;

  return {
    approved: !!hit && isApprovedStatus((hit as any)?.status),
    name: approver ? fullNameSimple(approver) : '',
    note: (hit as any)?.note || '',
    actionAt: (hit as any)?.action_at || (hit as any)?.actionAt || null,
    approver: approver || null,
  };
}

function toDateOrNull(v: any): Date | null {
  const s = safeText(v);
  if (!s) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const d = new Date(`${s}T00:00:00Z`);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

function fmtDDMMYYYY(v: any) {
  const d = toDateOrNull(v);
  if (!d) return '-';
  try {
    return fmtLocalDateDDMMYYYY(d.toISOString());
  } catch {
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yy = String(d.getFullYear());
    return `${dd}/${mm}/${yy}`;
  }
}

function toNum(v: any) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function fmtIDR(n: number) {
  const x = Number.isFinite(n) ? n : 0;
  try {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(x);
  } catch {
    return `Rp ${x}`;
  }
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

/* ===================== Enrichment ===================== */

type EnrichedUser = any;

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

  const res = await axiosInstance.get('/v1/user/by-employee', {
    params: { search: q, page: 1, per_page: 1 },
  });

  const list = parseByEmployeeList(res.data);
  return list?.[0] ?? null;
}

/* ===================== UI helpers ===================== */

function KV({ icon, label, value }: { icon: ReactNode; label: string; value: ReactNode }) {
  return (
    <div className="flex min-w-0 items-center justify-between gap-3 rounded-2xl border border-black/10 bg-white px-3 py-2 shadow-sm">
      <div className="flex min-w-0 flex-1 items-center gap-2 text-[12px] font-medium text-black/45">
        <span className="shrink-0">{icon}</span>
        <span className="min-w-0 truncate">{label}</span>
      </div>

      <div className="max-w-[55%] min-w-0 truncate text-right text-[13px] font-semibold text-black tabular-nums sm:max-w-[65%]">
        {value}
      </div>
    </div>
  );
}

/* ===================== Component ===================== */

export default function AddReimbursementTripSection({ tripId }: { tripId?: string }) {
  const id = safeText(tripId);
  const enabled = !!id;

  const detail = usePengajuanDinasDetail({ id, mode: 'employee' });
  const data = (detail as any)?.data as BusinessTrip | null;
  const loading = (detail as any)?.loading as boolean;
  const error = (detail as any)?.error as any;
  const mutate = (detail as any)?.mutate as (() => Promise<any>) | undefined;

  const { atasanUser } = useResolvedManager(true);

  const [enrichedMap, setEnrichedMap] = useState<Record<string, EnrichedUser>>({});

  const approvals: BusinessTripApproval[] = useMemo(
    () => ((data as any)?.approvals ?? []) as BusinessTripApproval[],
    [data]
  );

  const tripDetail = useMemo(() => (data as any)?.trip_detail ?? null, [data]);
  const requester = useMemo(() => (data as any)?.requester ?? (data as any)?.user ?? null, [data]);

  const startDate = useMemo(() => fmtDDMMYYYY((data as any)?.start_date), [data]);
  const endDate = useMemo(() => fmtDDMMYYYY((data as any)?.end_date), [data]);

  const manager = useMemo(() => getApprovalFlag(approvals, 'MANAGER'), [approvals]);
  const hr = useMemo(() => getApprovalFlag(approvals, 'HR'), [approvals]);

  const tripAdvances = useMemo(() => {
    const arr =
      (Array.isArray((data as any)?.trip_advances) && (data as any)?.trip_advances) ||
      (Array.isArray((data as any)?.advances) && (data as any)?.advances) ||
      [];
    return arr;
  }, [data]);

  const mainAdvance = useMemo(() => tripAdvances?.[0] ?? null, [tripAdvances]);

  const tripFinancePayments = useMemo(() => {
    const arr =
      (Array.isArray((data as any)?.trip_finance_payments) &&
        (data as any)?.trip_finance_payments) ||
      (Array.isArray((data as any)?.finance_payments) && (data as any)?.finance_payments) ||
      [];
    return arr;
  }, [data]);

  const approvedFinance = useMemo(() => {
    const a: any = mainAdvance;
    if (!a) return false;
    return (
      !!safeText(a?.finance_verified_by) ||
      !!safeText(a?.finance_verified_at) ||
      up(a?.status) === 'DISBURSED'
    );
  }, [mainAdvance]);

  const isPaid = useMemo(() => {
    return (tripFinancePayments || []).some(
      (p: any) => up(p?.kind) === 'ADVANCE' && Number(p?.amount || 0) > 0
    );
  }, [tripFinancePayments]);

  const financeApproverId = useMemo(() => {
    const a: any = mainAdvance;
    if (!a) return '';
    return safeText(a?.finance_verified_by) || safeText(a?.approved_by) || '';
  }, [mainAdvance]);

  const { user: financeApproverUser } = useGetUserById(financeApproverId || undefined);

  const financeName = useMemo(() => {
    return financeApproverUser ? fullNameSimple(financeApproverUser) : '';
  }, [financeApproverUser]);

  const members = useMemo(() => {
    const list = (((data as any)?.members || []) as any[]).map((m) => m?.user).filter(Boolean);
    return list;
  }, [data]);

  const memberNames = useMemo(
    () => members.map((u: any) => fullNameSimple(u)).filter(Boolean),
    [members]
  );

  const dataId = safeText((data as any)?.id);
  const requesterKey = useMemo(() => keyFromUser(requester), [requester]);
  const atasanKey = useMemo(() => keyFromUser(atasanUser), [atasanUser]);

  const memberKeys = useMemo(
    () => members.map((u: any) => keyFromUser(u)).filter(Boolean) as string[],
    [members]
  );
  const memberKeysKey = useMemo(() => memberKeys.join('|'), [memberKeys]);

  const approvalKeys = useMemo(
    () => approvals.map((a: any) => keyFromUser(a?.approver)).filter(Boolean) as string[],
    [approvals]
  );
  const approvalKeysKey = useMemo(() => approvalKeys.join('|'), [approvalKeys]);

  const driverUser = useMemo(() => (tripDetail as any)?.driver ?? null, [tripDetail]);
  const driverKey = useMemo(() => keyFromUser(driverUser), [driverUser]);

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

  useEffect(() => {
    if (!dataId) return;

    const keys = new Set<string>();
    if (requesterKey) keys.add(requesterKey);
    if (atasanKey) keys.add(atasanKey);
    if (driverKey) keys.add(driverKey);
    memberKeys.forEach((k) => keys.add(k));
    approvalKeys.forEach((k) => keys.add(k));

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
  }, [
    dataId,
    requesterKey,
    atasanKey,
    driverKey,
    memberKeysKey,
    approvalKeysKey,
    enrichedMap,
    memberKeys,
    approvalKeys,
  ]);

  const advanceItems = useMemo(() => {
    const items = (mainAdvance as any)?.items || [];
    return normalizeAdvanceItems(items as any[]);
  }, [mainAdvance]);

  const totals = useMemo(() => {
    return {
      requested: sumCol(advanceItems, 'amount'),
      approved: sumCol(advanceItems, 'approved_amount'),
      realized: sumCol(advanceItems, 'realization_amount'),
      paid: sumCol(advanceItems, 'paid_amount'),
    };
  }, [advanceItems]);

  const suratDraft = useMemo(() => {
    if (!data) return null;

    const requesterName = fullNameSimple(requester);
    const assigneesName = memberNames.length ? memberNames.join(', ') : requesterName;
    const assigneeUser = members?.[0] || requester || null;

    return {
      tripId: safeText((data as any)?.id),
      printedDate: formatPrintedDate(new Date()),

      typeName:
        safeText((data as any)?.type?.name) ||
        safeText((data as any)?.type_info?.name) ||
        safeText((data as any)?.trip_type?.name) ||
        '-',

      pengajuName: requesterName,
      pengajuDivision: getDeptName(requester),
      pengajuPosition: getPosName(requester),
      pengajuBusinessUnit: getCompanyName(requester),

      atasanName: atasanUser
        ? fullNameSimple(atasanUser)
        : '........................................',
      atasanDivision: getDeptName(atasanUser),
      atasanPosition: getPosName(atasanUser),
      atasanBusinessUnit: getCompanyName(atasanUser),

      memberNames,
      assigneeNames: assigneesName,
      assigneeDivision: getDeptName(assigneeUser),
      assigneePosition: getPosName(assigneeUser),
      assigneeBusinessUnit: getCompanyName(assigneeUser),

      startDate,
      endDate,

      destination: safeText((tripDetail as any)?.trip_destination) || '-',
      note: safeText((data as any)?.note) || '-',

      needsVehicle: !!(tripDetail as any)?.requires_company_vehicle,
      needsCashAdvance: !!(tripDetail as any)?.needs_cash_advance,

      hcName: hr.name || '',
      financeName: financeName || '',

      approvedManager: !!manager.approved,
      approvedHC: !!hr.approved,
      approvedFinance: approvedFinance,
      isPaid: isPaid,
    } as any;
  }, [
    data,
    requester,
    atasanUser,
    members,
    memberNames,
    startDate,
    endDate,
    tripDetail,
    hr.name,
    manager.approved,
    hr.approved,
    approvedFinance,
    isPaid,
    financeName,
    getDeptName,
    getPosName,
    getCompanyName,
  ]);

  const lampiranDraft = useMemo(() => {
    if (!data) return null;

    const needsCashAdvance = !!(tripDetail as any)?.needs_cash_advance;

    return {
      needsCashAdvance,
      advanceItems,
      advanceTotal: needsCashAdvance ? fmtIDR(totals.requested) : undefined,
      advanceApprovedTotal: fmtIDR(totals.approved),
      advanceRealizedTotal: fmtIDR(totals.realized),
      advancePaidTotal: fmtIDR(totals.paid),
      financeApprovedByName: financeName || undefined,
      financeApprovedById: financeApproverId || undefined,
      paid: isPaid,
    } as any;
  }, [data, tripDetail, advanceItems, totals, financeName, financeApproverId, isPaid]);

  /* ===================== Render ===================== */

  const shell = 'mx-auto w-full max-w-[920px] min-w-0 overflow-x-hidden px-3 sm:px-4 lg:px-0';

  if (!enabled) {
    return (
      <div className={shell}>
        <Card className="w-full min-w-0 rounded-3xl border border-black/10 bg-white p-5 shadow-sm">
          <div className="text-sm font-semibold text-black">Info Dinas</div>
          <div className="mt-1 text-sm text-black/55">
            Trip ID belum ada. URL harus pakai <b>?tripId=...</b>
          </div>
        </Card>
      </div>
    );
  }

  if (loading) {
    return (
      <div className={shell}>
        <Card className="w-full min-w-0 rounded-3xl border border-black/10 bg-white p-5 shadow-sm">
          <div className="text-sm text-black/60">Memuat detail dinas…</div>
        </Card>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className={shell}>
        <Card className="w-full min-w-0 rounded-3xl border border-rose-200 bg-rose-50 p-5">
          <div className="text-sm font-semibold text-rose-700">Gagal memuat detail dinas</div>
          <div className="mt-1 text-sm text-rose-700">
            {safeText(error?.message) || 'Trip tidak ditemukan.'}
          </div>
          <div className="mt-3">
            <Button
              variant="outline-general"
              onClick={() => mutate?.()}
              className="w-full rounded-2xl sm:w-auto"
            >
              <RefreshCw className="mr-2 h-4 w-4" />
              Coba Refresh
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const destination = safeText((tripDetail as any)?.trip_destination) || '-';
  const requesterName = fullNameSimple(requester);

  return (
    <div className={shell + ' space-y-4'}>
      {/* Preview (screen only) */}
      <Card className="w-full min-w-0 rounded-3xl border border-black/10 bg-white p-5 shadow-[0_14px_40px_rgba(0,0,0,0.06)] print:hidden">
        <div className="flex min-w-0 flex-col gap-4">
          <div className="min-w-0 space-y-2">
            <div className="text-sm font-semibold text-black">Ringkasan Dinas</div>

            <div className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              <KV
                icon={<CalendarDays className="h-4 w-4" />}
                label="Periode"
                value={`${startDate} – ${endDate}`}
              />
              <KV icon={<MapPin className="h-4 w-4" />} label="Tujuan" value={destination} />
              <KV icon={<User2 className="h-4 w-4" />} label="Pengaju" value={requesterName} />
              <KV
                icon={<ShieldCheck className="h-4 w-4" />}
                label="Approval"
                value={`${manager.approved ? 'Manager OK' : 'Manager -'} • ${hr.approved ? 'HC OK' : 'HC -'} • ${
                  approvedFinance ? 'Finance OK' : 'Finance -'
                }`}
              />
              <KV
                icon={<Wallet className="h-4 w-4" />}
                label="Uang muka"
                value={fmtIDR(totals.requested)}
              />
              <KV
                icon={<Wallet className="h-4 w-4" />}
                label="Paid"
                value={isPaid ? 'YES' : 'NO'}
              />
            </div>

            <div className="text-[11px] text-black/45">
              Trip: <span className="font-mono">{safeText((data as any)?.id)}</span>
            </div>
          </div>

          {/* ✅ ACTIONS: full width pada mobile, row pada desktop */}
          <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:justify-end">
            <Button
              variant="outline-general"
              onClick={() => mutate?.()}
              className="h-10 w-full rounded-2xl sm:w-auto"
            >
              <RefreshCw className="mr-2 h-4 w-4" />
              Refresh
            </Button>
            <Button
              variant="outline-general"
              onClick={() => window.print()}
              className="h-10 w-full rounded-2xl sm:w-auto"
            >
              <Printer className="mr-2 h-4 w-4" />
              Print
            </Button>
          </div>
        </div>
      </Card>

      {/* PRINT FORMS:
          - HIDE on mobile screen
          - SHOW on desktop screen
          - SHOW on print
      */}
      <div className="hidden space-y-6 md:block print:block">
        <FormCetakSuratTugas draft={suratDraft as any} />
        <FormLampiranDinas draft={lampiranDraft as any} attachments={[]} editableNotes={true} />
      </div>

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
    </div>
  );
}
