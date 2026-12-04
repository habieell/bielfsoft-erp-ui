// ui-hris/src/features/dinas/pengajuan/components/dynamic-sections/EmployeeDynamicSection.tsx
'use client';

import { useEffect, useMemo, useState, useCallback, useRef, memo, useTransition } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Download,
  Upload,
  Loader2,
  Plus,
  Trash2,
  FileArchive,
  ExternalLink,
} from 'lucide-react';

import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';

import type { BusinessTrip, BusinessTripApproval } from '@/types/dinas';
import { readAttachmentUrl } from '@/types/dinas';
import { fmtLocalDateDDMMYYYY } from '@/utils/datetime';
import axiosInstance from '@/utils/axios';

import { usePengajuanDinasDetail } from '../../hooks/usePengajuanDinasDetail';
import { useResolvedManager } from '../../hooks/useResolvedManager';
import { useReimbursementQuick } from '../../hooks/useReimbursementQuick';

import FormLampiranDinas from '../add/FormLampiranDinas';
import { useGetUserById } from '@/api/employee';
import { encodeId } from '@/utils/encode';
import { PDFDownloadLink } from '@react-pdf/renderer';
import BusinessTripPdfFinal from '@/components/print-out/attendance/business-trip/BusinessTripFinal';
import { useGetOneBusinessTrip } from '@/api/attendance';
import BusinnessTripPreview from '@/components/print-out/attendance/business-trip/BusinessTripPreview';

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

function approvalVariant(ok: boolean, pending?: boolean) {
  if (ok) return 'green';
  if (pending) return 'orange';
  return 'red';
}

/* ===================== Badge status (use Badge component) ===================== */

function statusVariant(status?: string) {
  const s = up(status);
  if (s === 'APPROVED' || s === 'APPROVE' || s === 'DONE') return 'green';
  if (s === 'REJECTED' || s === 'REJECT' || s === 'CANCELLED') return 'red';
  if (s === 'PENDING' || s === 'SUBMITTED') return 'orange';
  return 'outline';
}

function StatusPill({ value }: { value?: string }) {
  const label = up(value) || '—';
  return (
    <Badge variant={statusVariant(value) as any} size="small">
      {label}
    </Badge>
  );
}

/* ===================== Date helpers (FIX ISO Z) ===================== */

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

/* ===================== Money ===================== */

function fmtIDR(n: number) {
  const x = Number.isFinite(n) ? n : 0;
  try {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(x);
  } catch {
    return `Rp ${x}`;
  }
}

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

/* ===================== Reimbursement helpers ===================== */

function sumReimbursementItems(reim: any) {
  const items = Array.isArray(reim?.items)
    ? reim.items
    : Array.isArray(reim?.expenses)
      ? reim.expenses
      : [];
  const requested = items.reduce(
    (acc: number, it: any) => acc + toNum(pickFirst(it?.amount, it?.requested_amount, it?.value)),
    0
  );
  const approved = items.reduce(
    (acc: number, it: any) =>
      acc + toNum(pickFirst(it?.approved_amount, it?.amount_approved, it?.approved)),
    0
  );
  return { requested, approved, count: items.length };
}

/* ===================== Time helper (FIX JAM) ===================== */

function extractTimeOnly(v?: string) {
  const s = safeText(v);
  if (!s) return '';

  if (s.includes('T')) {
    const t = s.split('T')[1] || '';
    const hhmmss = t.replace('Z', '').split(/[.+-]/)[0] || '';
    const hhmm = hhmmss.slice(0, 5);
    return /^\d{2}:\d{2}$/.test(hhmm) ? hhmm : '';
  }

  if (/^\d{2}:\d{2}/.test(s)) return s.slice(0, 5);

  return '';
}

function pickTripTimeParts(tripDetail: any, trip: any) {
  const td = tripDetail || {};
  const t = trip || {};

  const startRaw =
    safeText(td?.start_time) ||
    safeText(td?.time_start) ||
    safeText(td?.departure_time) ||
    safeText(td?.start_at) ||
    safeText(t?.start_time) ||
    safeText(t?.time_start) ||
    safeText(t?.start_at) ||
    '';

  const endRaw =
    safeText(td?.end_time) ||
    safeText(td?.time_end) ||
    safeText(td?.return_time) ||
    safeText(td?.end_at) ||
    safeText(t?.end_time) ||
    safeText(t?.time_end) ||
    safeText(t?.end_at) ||
    '';

  const start = extractTimeOnly(startRaw);
  const end = extractTimeOnly(endRaw);
  const range = start || end ? `${start || '-'} s/d ${end || '-'}` : '- s/d -';

  return { start, end, range, startRaw, endRaw };
}

/* ===================== Enrichment (by-employee) ===================== */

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

/* ===================== API actions ===================== */

async function postTripReport(tripId: string, payload: { summary: string; detail: string }) {
  const { data } = await axiosInstance.post(
    `/v1/business-trip/employee/${encodeURIComponent(tripId)}/report`,
    { summary: payload.summary, detail: payload.detail }
  );
  return data;
}

type ProofDraft = {
  visit_date: string; // YYYY-MM-DD
  filename: string;
  visit_image: File | null;
};

async function postTripProofs(tripId: string, proofs: ProofDraft[]) {
  const form = new FormData();

  proofs.forEach((p, idx) => {
    form.append(`proofs[${idx}].visit_date`, safeText(p.visit_date));
    form.append(`proofs[${idx}].filename`, safeText(p.filename));
    if (p.visit_image) {
      form.append(`proofs[${idx}].visit_image`, p.visit_image);
    }
  });

  const { data } = await axiosInstance.post(
    `/v1/business-trip/employee/${encodeURIComponent(tripId)}/proofs`,
    form,
    { headers: { 'Content-Type': 'multipart/form-data' } }
  );

  return data;
}

/* ===================== Utils ===================== */

function todayYYYYMMDD() {
  const d = new Date();
  const yyyy = String(d.getFullYear());
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function dedupeByKey<T>(items: T[], getKey: (x: T) => string) {
  const m = new Map<string, T>();
  items.forEach((x) => {
    const k = getKey(x);
    if (!k) return;
    if (!m.has(k)) m.set(k, x);
  });
  return Array.from(m.values());
}

type AttachmentItem = {
  id: string;
  url: string;
  name: string;
  mime?: string;
  dateText?: string;
};

/* ===================== Isolated report card (SAVE ONLY, NO PREVIEW ON TYPE) ===================== */

type ReportDraft = { summary: string; detail: string };

const AfterDinasReportCard = memo(function AfterDinasReportCard({
  initial,
  onSave,
}: {
  initial: ReportDraft;
  onSave: (payload: ReportDraft) => Promise<void>;
}) {
  const [summary, setSummary] = useState(initial.summary || '');
  const [detail, setDetail] = useState(initial.detail || '');

  // baseline = data terakhir yang dianggap "sudah tersimpan"
  const [baseline, setBaseline] = useState<ReportDraft>({
    summary: initial.summary || '',
    detail: initial.detail || '',
  });

  const [saving, setSaving] = useState(false);

  // tandain user udah mulai edit supaya auto-hydrate dari parent gak nimpa input
  const userEditedRef = useRef(false);

  // hydrate dari parent hanya kalau user belum edit (atau setelah save sukses baseline berubah)
  useEffect(() => {
    if (userEditedRef.current) return;

    const next = { summary: initial.summary || '', detail: initial.detail || '' };
    setSummary(next.summary);
    setDetail(next.detail);
    setBaseline(next);
  }, [initial.summary, initial.detail]);

  const isDirty =
    (summary || '').trim() !== (baseline.summary || '').trim() ||
    (detail || '').trim() !== (baseline.detail || '').trim();

  async function handleSave() {
    const payload = { summary: (summary || '').trim(), detail: (detail || '').trim() };

    try {
      setSaving(true);
      await onSave(payload);

      // setelah sukses save, baseline di-update → tombol langsung disable
      setBaseline(payload);
      userEditedRef.current = false;
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="rounded-3xl border border-black/10 bg-white p-5 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-[14px] font-semibold text-black">Laporan After Dinas</div>
          <div className="text-xs font-medium text-black/45">
            {isDirty ? 'Ada perubahan belum disimpan' : 'Sudah tersimpan'}
          </div>
        </div>
      </div>

      <div className="mt-4 grid gap-4">
        <div className="grid gap-2">
          <div className="text-xs font-semibold text-black/70">Summary</div>
          <Textarea
            value={summary}
            onChange={(e) => {
              userEditedRef.current = true;
              setSummary(e.target.value);
            }}
            placeholder="Ringkasan laporan..."
            className="min-h-[90px] rounded-2xl border-black/10"
          />
        </div>

        <div className="grid gap-2">
          <div className="text-xs font-semibold text-black/70">Detail</div>
          <Textarea
            value={detail}
            onChange={(e) => {
              userEditedRef.current = true;
              setDetail(e.target.value);
            }}
            placeholder="Detail kegiatan, hasil, catatan..."
            className="min-h-[160px] rounded-2xl border-black/10"
          />
        </div>

        <div className="flex justify-end">
          <Button type="button" variant="black" onClick={handleSave} disabled={saving || !isDirty}>
            {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            {saving ? 'Menyimpan…' : !isDirty ? 'Tersimpan' : 'Simpan Laporan'}
          </Button>
        </div>
      </div>
    </Card>
  );
});

/* ===================== Component ===================== */

type Props = { tripId: string };

export default function EmployeeDynamicSection({ tripId }: Props) {
  const router = useRouter();
  const params = useParams() as { id?: string };

  const rawId = String(tripId ?? params?.id ?? '').trim();
  const id = rawId && rawId !== 'undefined' && rawId !== 'null' ? rawId : '';

  const detail = usePengajuanDinasDetail({ id, mode: 'employee' });
  const data = (detail as any)?.data as BusinessTrip | null;
  const loading = (detail as any)?.loading as boolean;
  const error = (detail as any)?.error as any;
  const mutate = (detail as any)?.mutate as (() => Promise<any>) | undefined;

  const { atasanUser } = useResolvedManager(true);

  const rq = useReimbursementQuick({ tripId: id, enabled: !!id });
  const reimbursement = rq.reimbursement;
  const reimbursementLoading = rq.reimbursementLoading;

  const [_, setEnrichedMap] = useState<Record<string, EnrichedUser>>({});

  // reportPreview cuma berubah dari API / setelah Save (bukan tiap ketik)
  const [reportPreview, setReportPreview] = useState<ReportDraft>({ summary: '', detail: '' });
  const [, startTransition] = useTransition();

  const [proofDrafts, setProofDrafts] = useState<ProofDraft[]>([
    { visit_date: todayYYYYMMDD(), filename: '', visit_image: null },
  ]);
  const [uploadingProofs, setUploadingProofs] = useState(false);

  // UI toggles: hide form when proofs already exist
  const [showProofForm, setShowProofForm] = useState(false);

  const approvals: BusinessTripApproval[] = useMemo(
    () => ((data as any)?.approvals ?? []) as BusinessTripApproval[],
    [data]
  );

  const tripDetail = useMemo(() => (data as any)?.trip_detail ?? null, [data]);

  const requester = useMemo(() => (data as any)?.requester ?? (data as any)?.user ?? null, [data]);
  const requesterName = useMemo(() => fullNameSimple(requester), [requester]);

  const manager = useMemo(() => getApprovalFlag(approvals, 'MANAGER'), [approvals]);
  const hr = useMemo(() => getApprovalFlag(approvals, 'HR'), [approvals]);

  const hrName = useMemo(() => safeText(hr?.name), [hr?.name]);
  const managerApproved = useMemo(() => !!manager?.approved, [manager?.approved]);
  const hrApproved = useMemo(() => !!hr?.approved, [hr?.approved]);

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

  // ✅ FIX: finance approved + name dari field approved_by_*
  const financeApproval = useMemo(() => {
    const a: any = mainAdvance;
    if (!a) return { approved: false, approverId: '', approverName: '' };

    const st = up(a?.status);

    const approverId = safeText(a?.finance_verified_by) || safeText(a?.approved_by) || '';

    const approverName = safeText(
      [a?.approved_by_first_name, a?.approved_by_last_name].filter(Boolean).join(' ')
    );

    const approved =
      ['APPROVED', 'PAID', 'PENDING_PAYMENT', 'REALIZED', 'DISBURSED'].includes(st) ||
      !!safeText(a?.approved_at || a?.approvedAt) ||
      !!approverId ||
      !!approverName ||
      !!safeText(a?.finance_verified_at || a?.financeVerifiedAt);

    return { approved, approverId, approverName };
  }, [mainAdvance]);

  const approvedFinance = useMemo(() => financeApproval.approved, [financeApproval.approved]);

  const isPaid = useMemo(() => {
    return (tripFinancePayments || []).some(
      (p: any) => up(p?.kind) === 'ADVANCE' && Number(p?.amount || 0) > 0
    );
  }, [tripFinancePayments]);

  const financeApproverId = useMemo(
    () => safeText(financeApproval.approverId),
    [financeApproval.approverId]
  );

  const { user: financeApproverUser } = useGetUserById(financeApproverId || undefined);

  const financeName = useMemo(() => {
    if (financeApproverUser) return fullNameSimple(financeApproverUser);
    return safeText(financeApproval.approverName); // ✅ fallback untuk role employee
  }, [financeApproverUser, financeApproval.approverName]);

  const members = useMemo(() => {
    const list = (((data as any)?.members || []) as any[]).map((m) => m?.user).filter(Boolean);
    return list;
  }, [data]);

  const timeParts = useMemo(() => pickTripTimeParts(tripDetail, data), [tripDetail, data]);
  const timeRange = timeParts.range;
  const { businessTripOne, userByEmployee } = useGetOneBusinessTrip(id);

  /* ===================== Enrich users (by-employee) ===================== */

  const enrichKeys = useMemo(() => {
    if (!data) return [];
    const keys = new Set<string>();

    const kRequester = keyFromUser(requester);
    if (kRequester) keys.add(kRequester);

    const kAtasan = keyFromUser(atasanUser);
    if (kAtasan) keys.add(kAtasan);

    members.forEach((u: any) => {
      const k = keyFromUser(u);
      if (k) keys.add(k);
    });

    approvals.forEach((a: any) => {
      const k = keyFromUser(a?.approver);
      if (k) keys.add(k);
    });

    const driver = (data as any)?.trip_detail?.driver || null;
    const kDriver = keyFromUser(driver);
    if (kDriver) keys.add(kDriver);

    return Array.from(keys).filter(Boolean);
  }, [data, requester, atasanUser, members, approvals]);

  const fetchedKeysRef = useRef<Set<string>>(new Set());
  const inflightKeysRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!enrichKeys.length) return;

    const pending = enrichKeys.filter(
      (k) => !fetchedKeysRef.current.has(k) && !inflightKeysRef.current.has(k)
    );
    if (pending.length === 0) return;

    pending.forEach((k) => inflightKeysRef.current.add(k));

    let cancelled = false;

    (async () => {
      const results: Record<string, EnrichedUser> = {};

      await Promise.allSettled(
        pending.map(async (k) => {
          try {
            const u = await fetchByEmployeeOne(k);
            if (u) results[k] = u;
          } catch {
            // ignore
          }
        })
      );

      if (cancelled) return;

      if (Object.keys(results).length) {
        setEnrichedMap((prev) => ({ ...prev, ...results }));
      }

      pending.forEach((k) => {
        inflightKeysRef.current.delete(k);
        fetchedKeysRef.current.add(k);
      });
    })();

    return () => {
      cancelled = true;
    };
  }, [enrichKeys]);

  // hydrate report preview dari API (sekali) kalau ada trip_report
  useEffect(() => {
    if (!data) return;
    const r =
      (data as any)?.trip_report || (data as any)?.report || (data as any)?.tripReport || null;
    if (!r) return;

    startTransition(() => {
      setReportPreview((prev) => {
        // kalau sudah ada isi dari state (misal setelah save), jangan overwrite
        const has = safeText(prev.summary) || safeText(prev.detail);
        if (has) return prev;
        return { summary: safeText(r?.summary), detail: safeText(r?.detail || r?.note) };
      });
    });
  }, [data, startTransition]);

  const dinasAttachments: AttachmentItem[] = useMemo(() => {
    const raw = Array.isArray((data as any)?.attachments) ? (data as any)?.attachments : [];
    const items = raw
      .map((a: any, idx: number) => {
        const url = readAttachmentUrl(a) || safeText(a?.url) || '';
        const name = safeText(a?.filename || a?.name || `Lampiran Dinas ${idx + 1}`);
        if (!url) return null;
        return {
          id: safeText(a?.id ?? `${idx}`),
          url,
          name,
          mime: safeText(a?.mime || a?.mime_type || ''),
          dateText: safeText(a?.created_at || a?.createdAt || ''),
        } as AttachmentItem;
      })
      .filter(Boolean) as AttachmentItem[];

    return dedupeByKey(items, (x) => x.id || x.url || x.name);
  }, [data]);

  const proofAttachments: AttachmentItem[] = useMemo(() => {
    const raw =
      (Array.isArray((data as any)?.trip_proofs) && (data as any)?.trip_proofs) ||
      (Array.isArray((data as any)?.proofs) && (data as any)?.proofs) ||
      [];

    const items = raw
      .map((p: any, idx: number) => {
        const url = readAttachmentUrl(p) || safeText(p?.url) || safeText(p?.visit_image_url) || '';
        const name = safeText(p?.filename || p?.name || `Proof ${idx + 1}`);
        if (!url) return null;

        const dateText =
          safeText(p?.visit_date) ||
          safeText(p?.created_at || p?.createdAt || p?.updated_at || p?.updatedAt || '');

        return {
          id: safeText(p?.id ?? `${idx}`),
          url,
          name,
          mime: safeText(p?.mime || p?.mime_type || ''),
          dateText,
        } as AttachmentItem;
      })
      .filter(Boolean) as AttachmentItem[];

    return dedupeByKey(items, (x) => x.id || x.url || x.name);
  }, [data]);

  const hasProofs = proofAttachments.length > 0;

  useEffect(() => {
    if (hasProofs) setShowProofForm(false);
  }, [hasProofs]);

  /* ===================== Advances / totals ===================== */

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

  /* ===================== Vehicle info ===================== */

  const vehicleInfo = useMemo(() => {
    const td: any = tripDetail ?? {};

    const requiresCompanyVehicle = !!td?.requires_company_vehicle;
    const transport = safeText(td?.transport) || '-';
    const plate = safeText(td?.vehicle_plate) || '-';
    const driver = td?.driver || null;

    const rawDist = td?.trip_distance_km;
    const distanceKm =
      rawDist === null || rawDist === undefined || rawDist === '' ? null : Number(rawDist);

    const distanceStatus =
      distanceKm !== null && Number.isFinite(distanceKm) ? `${distanceKm} km` : '-';

    return {
      requiresCompanyVehicle,
      transport,
      plate,
      driver,
      distanceKm,
      distanceStatus,
    };
  }, [tripDetail]);

  /* ===================== Drafts ===================== */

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

  const reportForLampiran = useMemo(() => {
    const s = safeText(reportPreview.summary);
    const d = safeText(reportPreview.detail);
    if (!s && !d) return undefined;
    return { summary: s, detail: d };
  }, [reportPreview.summary, reportPreview.detail]);

  const attachmentsForLampiran = useMemo(() => {
    const a = dinasAttachments.map((x) => ({
      url: x.url,
      name: `[Lampiran Dinas] ${x.name}`,
      mime: x.mime,
    }));

    const p = proofAttachments.map((x) => ({
      url: x.url,
      name: `[Proof After Dinas] ${x.name}`,
      mime: x.mime,
    }));

    const merged = [...a, ...p].filter((x) => !!x.url);
    return dedupeByKey(merged, (x) => `${x.url}|${x.name}`);
  }, [dinasAttachments, proofAttachments]);

  /* ===================== Actions ===================== */

  const saveTripReport = useCallback(
    async (payload: ReportDraft) => {
      if (!id) return;

      try {
        await postTripReport(id, {
          summary: safeText(payload.summary),
          detail: safeText(payload.detail),
        });
        await mutate?.();

        // update preview hanya setelah save
        startTransition(() => {
          setReportPreview({
            summary: safeText(payload.summary),
            detail: safeText(payload.detail),
          });
        });
      } catch (e: any) {
        window.alert(e?.message || 'Gagal menyimpan laporan.');
      }
    },
    [id, mutate, startTransition]
  );

  function updateProofDraft(idx: number, patch: Partial<ProofDraft>) {
    setProofDrafts((prev) => prev.map((p, i) => (i === idx ? { ...p, ...patch } : p)));
  }

  function addProofRow() {
    setProofDrafts((prev) => [
      ...prev,
      { visit_date: todayYYYYMMDD(), filename: '', visit_image: null },
    ]);
    setShowProofForm(true);
  }

  function removeProofRow(idx: number) {
    setProofDrafts((prev) => prev.filter((_, i) => i !== idx));
  }

  async function onUploadProofs() {
    if (!id) return;

    const valid = proofDrafts
      .map((p) => ({
        visit_date: safeText(p.visit_date),
        filename: safeText(p.filename),
        visit_image: p.visit_image,
      }))
      .filter((p) => p.visit_image && p.visit_date && p.filename);

    if (valid.length === 0) {
      window.alert('Isi minimal 1 proof: tanggal, filename, dan file.');
      return;
    }

    try {
      setUploadingProofs(true);
      await postTripProofs(id, valid as ProofDraft[]);
      await mutate?.();

      setProofDrafts([{ visit_date: todayYYYYMMDD(), filename: '', visit_image: null }]);
      setShowProofForm(false);
    } catch (e: any) {
      window.alert(e?.message || 'Gagal upload proof.');
    } finally {
      setUploadingProofs(false);
    }
  }

  /* ===================== UI states ===================== */

  if (!id) {
    return (
      <div className="space-y-4">
        <div className="text-sm text-gray-500">Parameter ID tidak valid.</div>
        <Button
          type="button"
          variant="outline-general"
          onClick={() => router.push('/dinas/pengajuan')}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Kembali
        </Button>
      </div>
    );
  }

  if (loading) {
    return <Card className="p-6 text-sm text-gray-600">Memuat detail pengajuan dinas…</Card>;
  }

  if (error || !data) {
    return (
      <div className="space-y-4">
        <div className="rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          {error ? 'Gagal memuat detail pengajuan dinas.' : 'Data tidak ditemukan.'}
        </div>
        <Button
          type="button"
          variant="outline-general"
          onClick={() => router.push('/dinas/pengajuan')}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Kembali
        </Button>
      </div>
    );
  }

  const startDate = fmtDDMMYYYY((data as any)?.start_date);
  const endDate = fmtDDMMYYYY((data as any)?.end_date);

  const reimTotals = reimbursement
    ? sumReimbursementItems(reimbursement)
    : { requested: 0, approved: 0, count: 0 };

  if (!businessTripOne || !userByEmployee) {
    return <div>Data tidak ditemukan</div>;
  }

  return (
    <>
      {/* TOP BAR */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Button
          type="button"
          variant="outline-general"
          onClick={() => router.push('/dinas/pengajuan')}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Kembali
        </Button>

        <div className="flex items-center gap-2">
          <Button
            variant="outline-general"
            onClick={() => window.open(`/business-trip/${encodeId(String(data?.id))}`)}
            className="hidden h-10 w-full sm:w-auto md:inline-flex"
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
                <Button variant="black" disabled={loading} className="h-10 w-full sm:w-auto">
                  <Download className="mr-2 h-4 w-4" />
                  {loading ? 'Menyiapkan…' : 'Download PDF'}
                </Button>
              )}
            </PDFDownloadLink>
          )}
        </div>
      </div>

      {/* REIMBURSEMENT */}
      <div className="mx-auto mb-4 w-full max-w-[830px] print:hidden">
        <Card className="rounded-3xl border border-black/10 bg-white p-5 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-[14px] font-semibold text-black">Reimbursement</div>
              <div className="text-xs font-medium text-black/45">
                {reimbursementLoading ? (
                  'Memuat reimbursement…'
                ) : reimbursement ? (
                  <>
                    Sudah dibuat • Items: <b>{reimTotals.count}</b> • Total:{' '}
                    <b>{fmtIDR(reimTotals.requested)}</b>
                    {reimTotals.approved > 0 ? (
                      <>
                        {' '}
                        • Approved: <b>{fmtIDR(reimTotals.approved)}</b>
                      </>
                    ) : null}
                  </>
                ) : (
                  'Belum ada reimbursement untuk trip ini'
                )}
              </div>
            </div>

            {reimbursement ? (
              <Button
                type="button"
                variant="outline-general"
                onClick={() =>
                  router.push(
                    `/dinas/reimbursement/${encodeURIComponent(String((reimbursement as any).id))}`
                  )
                }
              >
                Lihat Detail
              </Button>
            ) : (
              <Button
                type="button"
                variant="black"
                onClick={() =>
                  router.push(`/dinas/reimbursement/add?tripId=${encodeURIComponent(id)}`)
                }
              >
                Buat Reimbursement
              </Button>
            )}
          </div>
        </Card>
      </div>

      {/* MOBILE: RINGKASAN */}
      <div className="mx-auto mb-4 w-full max-w-[830px] md:hidden">
        <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-[15px] font-semibold text-black">Ringkasan Dinas</div>
              <div className="text-xs font-medium text-black/45">
                View only • sebagian diubah oleh Admin/HC/Finance.
              </div>
            </div>

            <StatusPill value={(data as any)?.status} />
          </div>

          <div className="mt-4 grid gap-2">
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-2xl border border-black/10 bg-white p-3">
                <div className="text-[11px] font-semibold text-black/45">Pengaju</div>
                <div className="mt-1 text-[13px] font-semibold text-black">{requesterName}</div>
              </div>

              <div className="rounded-2xl border border-black/10 bg-white p-3">
                <div className="text-[11px] font-semibold text-black/45">Periode</div>
                <div className="mt-1 text-[13px] font-semibold text-black">
                  {startDate} s/d {endDate}
                </div>
              </div>

              <div className="rounded-2xl border border-black/10 bg-white p-3">
                <div className="text-[11px] font-semibold text-black/45">Jam</div>
                <div className="mt-1 text-[13px] font-semibold text-black">{timeRange}</div>
              </div>

              <div className="rounded-2xl border border-black/10 bg-white p-3">
                <div className="text-[11px] font-semibold text-black/45">Tujuan</div>
                <div className="mt-1 text-[13px] font-semibold text-black">
                  {safeText((tripDetail as any)?.trip_destination) || '-'}
                </div>
              </div>

              <div className="col-span-2 rounded-2xl border border-black/10 bg-white p-3">
                <div className="text-[11px] font-semibold text-black/45">Catatan</div>
                <div className="mt-1 text-[13px] font-semibold text-black">
                  {safeText((data as any)?.note) || '-'}
                </div>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* MOBILE: APPROVAL */}
      <div className="mx-auto mb-4 w-full max-w-[830px] md:hidden">
        <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
          <div className="text-[13px] font-semibold text-black">Approval</div>

          <div className="mt-3 space-y-3">
            <div className="flex flex-wrap gap-2">
              <Badge
                variant={approvalVariant(managerApproved, !managerApproved) as any}
                size="small"
              >
                Manager: {managerApproved ? 'Approved' : 'Pending'}
              </Badge>

              <Badge variant={approvalVariant(hrApproved, !hrApproved) as any} size="small">
                HC: {hrApproved ? 'Approved' : 'Pending'}
              </Badge>

              <Badge
                variant={approvalVariant(approvedFinance, !approvedFinance) as any}
                size="small"
              >
                Finance: {approvedFinance ? 'Approved' : 'Pending'}
              </Badge>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-2xl border border-black/10 bg-white p-3">
                <div className="text-[11px] font-semibold text-black/45">Approved (HC)</div>
                <div className="mt-1 text-[13px] font-semibold text-black">
                  {hrApproved ? `YES • ${hrName || '-'}` : 'NO'}
                </div>
              </div>

              <div className="rounded-2xl border border-black/10 bg-white p-3">
                <div className="text-[11px] font-semibold text-black/45">Paid</div>
                <div className="mt-1 text-[13px] font-semibold text-black">
                  {isPaid ? 'YES' : 'NO'}
                </div>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* BIAYA */}
      <div className="mx-auto mb-4 w-full max-w-[830px]">
        <Card className="rounded-3xl border border-black/10 bg-white p-5 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-[14px] font-semibold text-black">Biaya</div>
              <div className="text-xs font-medium text-black/45">
                Estimasi/advance items yang diajukan.
              </div>
            </div>
          </div>

          {advanceItems.length ? (
            <div className="mt-4 overflow-hidden rounded-2xl border border-black/10">
              <div className="grid grid-cols-[1fr_auto] gap-2 bg-black/[0.03] px-3 py-2 text-[11px] font-semibold text-black/55">
                <div>Label</div>
                <div className="text-right">Requested</div>
              </div>

              <div className="divide-y divide-black/10">
                {advanceItems.slice(0, 10).map((it) => (
                  <div key={it.id} className="grid grid-cols-[1fr_auto] gap-2 px-3 py-2">
                    <div className="min-w-0">
                      <div className="truncate text-[13px] font-semibold text-black">
                        {safeText(it.label) || '-'}
                      </div>
                      <div className="mt-0.5 text-[11px] font-medium text-black/45">
                        Approved: {it.approved_amount == null ? '-' : fmtIDR(it.approved_amount)} •
                        Realized:{' '}
                        {it.realization_amount == null ? '-' : fmtIDR(it.realization_amount)}
                      </div>
                    </div>
                    <div className="text-right text-[13px] font-semibold text-black">
                      {fmtIDR(it.amount)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="mt-4 rounded-2xl border border-black/10 bg-black/[0.03] p-3 text-sm font-medium text-black/60">
              Tidak ada rincian item biaya.
            </div>
          )}

          <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-black/10 bg-white p-3">
              <div className="text-[11px] font-semibold text-black/45">Requested</div>
              <div className="mt-1 text-[14px] font-semibold text-black">
                {fmtIDR(totals.requested)}
              </div>
            </div>
            <div className="rounded-2xl border border-black/10 bg-white p-3">
              <div className="text-[11px] font-semibold text-black/45">Approved</div>
              <div className="mt-1 text-[14px] font-semibold text-black">
                {fmtIDR(totals.approved)}
              </div>
            </div>
            <div className="rounded-2xl border border-black/10 bg-white p-3">
              <div className="text-[11px] font-semibold text-black/45">Realized</div>
              <div className="mt-1 text-[14px] font-semibold text-black">
                {fmtIDR(totals.realized)}
              </div>
            </div>
            <div className="rounded-2xl border border-black/10 bg-white p-3">
              <div className="text-[11px] font-semibold text-black/45">Paid</div>
              <div className="mt-1 text-[14px] font-semibold text-black">{fmtIDR(totals.paid)}</div>
            </div>
          </div>
        </Card>
      </div>

      {/* VEHICLE */}
      <div className="mx-auto mb-4 w-full max-w-[830px]">
        <Card className="rounded-3xl border border-black/10 bg-white p-5 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-[14px] font-semibold text-black">Vehicle Usage</div>
              <div className="text-xs font-medium text-black/45">
                View only • diubah oleh Admin/HC/Finance
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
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

          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <div className="rounded-2xl border border-black/10 bg-white p-4">
              <div className="text-[11px] font-semibold text-black/45">Kendaraan</div>
              <div className="mt-1 text-sm font-semibold text-black">{vehicleInfo.transport}</div>
            </div>

            <div className="rounded-2xl border border-black/10 bg-white p-4">
              <div className="text-[11px] font-semibold text-black/45">Plat Nomor Kendaraan</div>
              <div className="mt-1 text-sm font-semibold text-black">{vehicleInfo.plate}</div>
            </div>

            <div className="rounded-2xl border border-black/10 bg-white p-4 md:col-span-2">
              <div className="text-[11px] font-semibold text-black/45">Driver</div>
              <div className="mt-1 text-sm font-semibold text-black">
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
      </div>

      {/* PRINT PREVIEW (DESKTOP) */}
      <div className="hidden md:block">
        <div className="space-y-6">
          <BusinnessTripPreview user={userByEmployee} businessTrip={businessTripOne} />

          <FormLampiranDinas
            draft={lampiranDraft as any}
            attachments={attachmentsForLampiran}
            report={reportForLampiran}
            editableNotes={false}
            onChangeReport={() => {}}
          />
        </div>
      </div>

      {/* AFTER DINAS (SCREEN ONLY) */}
      <div className="mx-auto mt-6 w-full max-w-[830px] space-y-4 print:hidden">
        <AfterDinasReportCard initial={reportPreview} onSave={saveTripReport} />

        {/* Lampiran Dinas */}
        <Card className="rounded-3xl border border-black/10 bg-white p-5 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-[14px] font-semibold text-black">Lampiran Dinas</div>
              <div className="text-xs font-medium text-black/45">
                Lampiran awal saat pengajuan dinas.
              </div>
            </div>

            <div className="text-xs font-medium text-black/45">
              Total: <b>{dinasAttachments.length}</b>
            </div>
          </div>

          <div className="mt-4 space-y-2">
            {dinasAttachments.length ? (
              dinasAttachments.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-black/10 bg-white px-4 py-3"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-black">{a.name}</div>
                    <div className="mt-0.5 text-[11px] font-medium text-black/45">
                      {a.mime || 'File'}
                      {a.dateText ? ` • ${a.dateText}` : ''}
                    </div>
                  </div>

                  <Button
                    type="button"
                    asChild
                    size="small"
                    variant="outline-general"
                    className="shrink-0 rounded-full px-3 text-xs"
                  >
                    <a href={a.url} target="_blank" rel="noopener noreferrer">
                      Lihat <ExternalLink className="ml-1 h-3.5 w-3.5" />
                    </a>
                  </Button>
                </div>
              ))
            ) : (
              <div className="rounded-2xl border border-black/10 bg-black/[0.03] p-3 text-sm font-medium text-black/60">
                Tidak ada lampiran dinas.
              </div>
            )}
          </div>
        </Card>

        {/* Proof After Dinas */}
        <Card className="rounded-3xl border border-black/10 bg-white p-5 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-[14px] font-semibold text-black">
                Upload Lampiran After Dinas (Proof)
              </div>
              <div className="text-xs font-medium text-black/45">
                Bukti perjalanan / nota / foto / dokumen setelah dinas.
              </div>
            </div>

            <Button type="button" variant="black" onClick={() => setShowProofForm((v) => !v)}>
              <Plus className="mr-2 h-4 w-4" />
              {showProofForm ? 'Tutup' : 'Tambah Bukti'}
            </Button>
          </div>

          <div className="mt-4 space-y-2">
            <div className="text-xs font-medium text-black/55">
              Proof tersimpan: <b>{proofAttachments.length}</b>
            </div>

            {proofAttachments.length ? (
              proofAttachments.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-black/10 bg-white px-4 py-3"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-black">{p.name}</div>
                    <div className="mt-0.5 text-[11px] font-medium text-black/45">
                      {p.dateText || '—'}
                    </div>
                  </div>

                  <Button
                    type="button"
                    asChild
                    size="small"
                    variant="outline-general"
                    className="shrink-0 rounded-full px-3 text-xs"
                  >
                    <a href={p.url} target="_blank" rel="noopener noreferrer">
                      Lihat <ExternalLink className="ml-1 h-3.5 w-3.5" />
                    </a>
                  </Button>
                </div>
              ))
            ) : (
              <div className="rounded-2xl border border-black/10 bg-black/[0.03] p-3 text-sm font-medium text-black/60">
                Belum ada proof after dinas.
              </div>
            )}
          </div>

          {showProofForm ? (
            <div className="mt-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-sm font-semibold text-black">Form Upload Proof</div>
                <Button
                  type="button"
                  variant="black"
                  onClick={onUploadProofs}
                  disabled={uploadingProofs}
                >
                  {uploadingProofs ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Upload className="mr-2 h-4 w-4" />
                  )}
                  {uploadingProofs ? 'Uploading…' : 'Upload Bukti'}
                </Button>
              </div>

              {proofDrafts.map((d, idx) => (
                <div key={idx} className="rounded-2xl border border-black/10 bg-white p-4">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <div className="text-sm font-semibold text-black">Proof Draft #{idx + 1}</div>

                    {proofDrafts.length > 1 ? (
                      <Button
                        type="button"
                        variant="outline-general"
                        onClick={() => removeProofRow(idx)}
                        className="h-9 px-3 text-xs"
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        Hapus
                      </Button>
                    ) : null}
                  </div>

                  <div className="grid gap-3 md:grid-cols-3">
                    <div className="grid gap-1.5">
                      <div className="text-xs font-semibold text-black/70">Visit Date</div>
                      <Input
                        type="date"
                        value={d.visit_date}
                        onChange={(e) => updateProofDraft(idx, { visit_date: e.target.value })}
                        className="h-11 rounded-2xl border-black/10"
                      />
                    </div>

                    <div className="grid gap-1.5">
                      <div className="text-xs font-semibold text-black/70">Filename</div>
                      <Input
                        value={d.filename}
                        onChange={(e) => updateProofDraft(idx, { filename: e.target.value })}
                        placeholder="Outlet A / Nota Tol / Foto Lokasi..."
                        className="h-11 rounded-2xl border-black/10"
                      />
                    </div>

                    <div className="grid gap-1.5">
                      <div className="text-xs font-semibold text-black/70">File</div>
                      <input
                        type="file"
                        accept="image/*,application/pdf"
                        onChange={(e) =>
                          updateProofDraft(idx, { visit_image: e.target.files?.[0] ?? null })
                        }
                        className="block w-full text-sm"
                      />
                      <div className="text-[11px] font-medium text-black/45">
                        {d.visit_image ? d.visit_image.name : 'Belum ada file.'}
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <Button type="button" variant="outline-general" onClick={addProofRow}>
                  <Plus className="mr-2 h-4 w-4" />
                  Tambah Proof Row
                </Button>

                <div className="text-xs font-medium text-black/45">
                  Lampiran dinas: <b>{dinasAttachments.length}</b> • Proof:{' '}
                  <b>{proofAttachments.length}</b>
                </div>
              </div>
            </div>
          ) : null}
        </Card>
      </div>
    </>
  );
}
