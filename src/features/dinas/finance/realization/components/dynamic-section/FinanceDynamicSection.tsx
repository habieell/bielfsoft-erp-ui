// ui-hris/src/features/dinas/finance/realization/components/dynamic-section/FinanceDynamicSection.tsx

'use client';
import { HRIS_CDN_BASE } from '@/config-global';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import { toast } from 'sonner';
import { Wallet, ClipboardList, Paperclip } from 'lucide-react';

import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import FinanceRealizationSkeleton from '../FinanceRealizationSkeleton';
import FinanceHeader from '@/features/dinas/finance/pengajuan/components/FinanceHeader';

import FormCetakSuratTugas from '@/features/dinas/pengajuan/components/add/FormCetakSuratTugas';
import FormLampiranDinas from '@/features/dinas/pengajuan/components/add/FormLampiranDinas';
import { mapTripToSuratTugasDraft } from '@/features/dinas/pengajuan/hooks/mapTripToSuratTugasDraft';

import { getMe } from '@/api/employee';

// enrichment (reuse)
import { useEmployeesByEmployee } from '@/features/dinas/finance/pembayaran/hooks/useEmployeesByEmployee';
import {
  buildUserMap,
  enrichLiteUser,
  fullName as fullNameEnrich,
  pickCompany,
  pickDepartment,
  pickPosition,
} from '@/features/dinas/finance/pembayaran/utils/user-enrich';

import {
  useFinanceRealizationDetail,
  type FinanceQueueType,
} from '../../hooks/useFinanceRealizationDetail';

import { useSubmitRealization, type SubmitRealizationItem } from '../../hooks/useSubmitRealization';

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

/** ISO/Date => dd/mm/yyyy */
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

type AttachmentLite = { url: string; name: string; mime?: string };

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

function StatTile({ icon: Icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <div className="flex min-w-0 items-start gap-2 rounded-3xl border border-black/10 bg-white px-3 py-2 shadow-[0_10px_30px_rgba(0,0,0,0.04)]">
      <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-black/[0.04]">
        <Icon className="h-4 w-4 text-black/60" />
      </span>
      <div className="min-w-0">
        <div className="text-[11px] font-semibold text-black/45">{label}</div>
        <div className="mt-0.5 truncate text-[14px] font-semibold text-black tabular-nums">
          {value}
        </div>
      </div>
    </div>
  );
}

/* ================= component ================= */

type RealizationRow = {
  itemId: string;
  label: string;
  requested: number;
  approved: number;
  realized: number;
};

export default function FinanceDynamicSection() {
  const router = useRouter();
  const params = useParams();

  const id = useMemo(() => {
    const p: any = params as any;
    return safeText(p?.id || p?.dataId || p?.requestId || p?.tripId);
  }, [params]);

  const type: FinanceQueueType = 'realization_queue';
  const detail = useFinanceRealizationDetail(id, type);
  const realization = useSubmitRealization();

  const trip = useMemo(() => detail.data ?? null, [detail.data]);
  const tripStatus = useMemo(() => safeText((trip as any)?.status) || '-', [trip]);

  const requesterLite = useMemo(() => (trip ? getRequester(trip) : null), [trip]);
  const advance = useMemo(() => (trip ? pickAdvance(trip) : null), [trip]);
  const advanceId = useMemo(() => safeText((advance as any)?.id), [advance]);

  const advanceItems = useMemo(() => pickAdvanceItems(advance), [advance]);
  const attachments = useMemo(() => (trip ? pickAttachments(trip) : []), [trip]);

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

  const report = useMemo(() => {
    const r = (trip as any)?.report ?? (trip as any)?.trip_report ?? null;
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

  /* ===================== Enrichment ===================== */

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

  /* ===================== UI local state ===================== */

  const [realizedMap, setRealizedMap] = useState<Record<string, string>>({});
  const [note, setNote] = useState<string>('');
  const [files, setFiles] = useState<File[]>([]);

  useEffect(() => {
    if (!realization?.error) return;
    const msg =
      safeText((realization.error as any)?.response?.data?.message) ||
      safeText((realization.error as any)?.message) ||
      safeText(realization.error);
    if (msg) toast.error(msg);
  }, [realization?.error]);

  /* ===================== print drafts ===================== */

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
    const fin = meFull || financeFull;
    if (fin) {
      draft = {
        ...draft,
        financeName: fullNameEnrich(fin),
        financeDivision: deptName(fin),
        financePosition: posName(fin),
        financeBusinessUnit: companyName(fin),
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
      (advanceItems as any[]).reduce((acc: number, it: any) => acc + Number(it?.amount || 0), 0);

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

  /* ===================== rows + payload ===================== */

  const rows: RealizationRow[] = useMemo(() => {
    return (advanceItems || []).map((it: any, idx: number) => {
      const itemId = safeText(it?.id);
      const label = safeText(it?.label || it?.name || `Item ${idx + 1}`);

      const requested =
        Number(it?.requested_amount ?? it?.requestedAmount ?? it?.amount ?? it?.value ?? 0) || 0;

      const approved =
        Number(it?.approved_amount ?? it?.approvedAmount ?? it?.amount_approved ?? requested) || 0;

      const realized = toIntFromInput(realizedMap[itemId] ?? '');

      return { itemId, label, requested, approved, realized };
    });
  }, [advanceItems, realizedMap]);

  const totalRealized = useMemo(
    () => rows.reduce((acc: number, r: RealizationRow) => acc + Number(r.realized || 0), 0),
    [rows]
  );

  const itemsPayload: SubmitRealizationItem[] = useMemo(() => {
    return rows
      .map((r: RealizationRow) => ({
        advance_item_id: r.itemId,
        realized_amount: Number(r.realized || 0),
      }))
      .filter((x: SubmitRealizationItem) => !!x.advance_item_id && Number(x.realized_amount) > 0);
  }, [rows]);

  const canSubmitRealization = useMemo(() => {
    const s = up(tripStatus);
    return s !== 'REJECTED';
  }, [tripStatus]);

  /* ===================== Cash advance derived ===================== */

  const requestedAmount = useMemo(() => {
    const a: any = advance as any;
    return Number(a?.requested_amount ?? a?.amount ?? 0) || 0;
  }, [advance]);

  const approvedAmount = useMemo(() => {
    const a: any = advance as any;
    return Number(a?.approved_amount ?? 0) || 0;
  }, [advance]);

  const realizedAmount = useMemo(() => {
    const a: any = advance as any;
    return Number(a?.realized_amount ?? 0) || 0;
  }, [advance]);

  const advanceStatus = useMemo(() => {
    const a: any = advance as any;
    return safeText(a?.status || '—') || '—';
  }, [advance]);

  /* ===================== actions ===================== */

  const subtitle = useMemo(() => `${fullNameEnrich(requesterFull)} • ${id}`, [requesterFull, id]);

  const handleBack = useCallback(() => router.back(), [router]);
  const onRefresh = useCallback(() => detail.mutate?.(), [detail]);

  const validateSubmit = useCallback(() => {
    if (!id) return 'ID request tidak ditemukan.';
    if (!advanceId) return 'Advance ID tidak ditemukan di detail.';
    if (itemsPayload.length === 0) return 'Isi minimal 1 nominal realisasi item.';
    if (!files.length) return 'Upload minimal 1 attachment bukti realisasi.';
    return '';
  }, [id, advanceId, itemsPayload, files.length]);

  const doSubmitRealization = useCallback(async () => {
    const err = validateSubmit();
    if (err) return toast.error(err);

    try {
      await realization.submitRealization({
        advanceId,
        items: itemsPayload,
        note: safeText(note) || undefined,
        attachments: files,
      });

      toast.success('Berhasil submit realisasi.');
      router.push(`/dinas/finance/realization-payment/${id}?type=realization_payment_queue`);
    } catch (e: any) {
      const msg =
        safeText(e?.response?.data?.message) || safeText(e?.message) || 'Gagal submit realisasi';
      toast.error(msg);
    }
  }, [validateSubmit, realization, advanceId, itemsPayload, note, files, router, id]);

  /* ===================== render states ===================== */

  if (!id) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm font-semibold text-amber-700">
        Param ID route tidak ditemukan. Pastikan segment route <b>[id]</b> benar.
      </div>
    );
  }

  if (detail.loading) return <FinanceRealizationSkeleton />;

  if (detail.error) {
    const msg =
      safeText((detail.error as any)?.response?.data?.message) ||
      safeText((detail.error as any)?.message) ||
      safeText(detail.error) ||
      'Unknown error';

    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-700">
        Gagal load detail realisasi: {msg}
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

  /* ===================== UI ===================== */

  const requesterAvatar =
    (requesterFull as any)?.photo_url ||
    (requesterFull as any)?.avatar_url ||
    (requesterFull as any)?.avatar ||
    (requesterFull as any)?.profile_photo ||
    undefined;

  return (
    <div className="mx-auto w-full max-w-7xl min-w-0 space-y-4 px-3 sm:px-4 lg:px-0">
      <FinanceHeader
        id={id}
        title="Detail Realisasi Dinas (Finance)"
        subtitle={subtitle}
        statusLabel={tripStatus}
        statusVariant={statusVariant(tripStatus) as any}
        onBack={handleBack}
        onRefresh={onRefresh}
        disableRefresh={detail.isValidating || realization.loading}
        isRefreshing={detail.isValidating}
      />

      {/* RESPONSIVE LAYOUT */}
      <div className="flex min-w-0 flex-col gap-4 2xl:flex-row" data-hide-on-print>
        {/* LEFT */}
        <div className="order-2 min-w-0 flex-1 space-y-4 lg:order-1">
          {/* CASH ADVANCE */}
          <Card className="overflow-hidden rounded-3xl border border-black/10 bg-white p-0 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
            <div className="border-b border-black/10 bg-black/[0.03] px-4 py-4 sm:px-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-black">
                    <Wallet className="h-5 w-5 text-white" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[15px] font-semibold tracking-tight text-black">
                      Cash Advance
                    </div>
                    <div className="mt-0.5 text-xs font-medium text-black/45">
                      Ringkasan advance + item estimasi
                    </div>
                  </div>
                </div>

                <Badge variant={statusVariant(advanceStatus) as any} size="small">
                  {safeText(advanceStatus) || '—'}
                </Badge>
              </div>

              <div className="mt-4 grid gap-2 sm:grid-cols-3">
                <StatTile
                  icon={ClipboardList}
                  label="Requested"
                  value={`Rp ${money(requestedAmount)}`}
                />
                <StatTile icon={Wallet} label="Approved" value={`Rp ${money(approvedAmount)}`} />
                <StatTile icon={Wallet} label="Realized" value={`Rp ${money(realizedAmount)}`} />
              </div>
            </div>

            <div className="px-4 py-4 sm:px-6">
              <div className="text-sm font-semibold text-black">Items</div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {(advanceItems || []).length === 0 ? (
                  <div className="rounded-2xl border border-black/10 bg-white px-4 py-4 text-sm font-semibold text-black/45">
                    Item advance kosong.
                  </div>
                ) : (
                  (advanceItems || []).map((it: any, idx: number) => {
                    const label = safeText(it?.label || it?.name || `Item ${idx + 1}`);
                    const req =
                      Number(
                        it?.requested_amount ?? it?.requestedAmount ?? it?.amount ?? it?.value ?? 0
                      ) || 0;
                    const appr =
                      Number(
                        it?.approved_amount ?? it?.approvedAmount ?? it?.amount_approved ?? req
                      ) || 0;

                    return (
                      <div
                        key={safeText(it?.id) || idx}
                        className="min-w-0 rounded-3xl border border-black/10 bg-white p-4 shadow-[0_10px_30px_rgba(0,0,0,0.04)]"
                      >
                        <div className="truncate text-[14px] font-semibold text-black">{label}</div>

                        <div className="mt-3 grid grid-cols-2 gap-2">
                          <div className="rounded-2xl bg-black/[0.03] p-3">
                            <div className="text-[11px] font-semibold text-black/45">Requested</div>
                            <div className="mt-1 text-sm font-semibold text-black tabular-nums">
                              Rp {money(req)}
                            </div>
                          </div>
                          <div className="rounded-2xl bg-black/[0.03] p-3">
                            <div className="text-[11px] font-semibold text-black/45">Approved</div>
                            <div className="mt-1 text-sm font-semibold text-black tabular-nums">
                              Rp {money(appr)}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </Card>

          {/* REALIZATION INPUT */}
          <Card className="overflow-hidden rounded-3xl border border-black/10 bg-white p-0 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
            <div className="border-b border-black/10 bg-black/[0.03] px-4 py-4 sm:px-6">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[15px] font-semibold tracking-tight text-black">
                    Realisasi Item
                  </div>
                  <div className="mt-0.5 text-xs font-medium text-black/45">
                    Isi nominal realisasi. Upload attachment <b>wajib</b>.
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <div className="text-[11px] font-semibold text-black/45">Total</div>
                  <div className="mt-1 text-[18px] font-semibold text-black tabular-nums">
                    Rp {money(totalRealized)}
                  </div>
                </div>
              </div>
            </div>

            <div className="px-4 py-4 sm:px-6">
              {/* MOBILE + TABLET: cards */}
              <div className="space-y-3 2xl:hidden">
                {rows.length === 0 ? (
                  <div className="rounded-2xl border border-black/10 bg-white px-4 py-4 text-sm font-semibold text-black/45">
                    Item advance kosong.
                  </div>
                ) : (
                  rows.map((r) => (
                    <div
                      key={r.itemId}
                      className="min-w-0 rounded-3xl border border-black/10 bg-white p-4 shadow-[0_10px_30px_rgba(0,0,0,0.04)]"
                    >
                      <div className="truncate text-[14px] font-semibold text-black">{r.label}</div>

                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <div className="rounded-2xl bg-black/[0.03] p-3">
                          <div className="text-[11px] font-semibold text-black/45">Pengajuan</div>
                          <div className="mt-1 text-sm font-semibold text-black tabular-nums">
                            Rp {money(r.requested)}
                          </div>
                        </div>
                        <div className="rounded-2xl bg-black/[0.03] p-3">
                          <div className="text-[11px] font-semibold text-black/45">Disetujui</div>
                          <div className="mt-1 text-sm font-semibold text-black tabular-nums">
                            Rp {money(r.approved)}
                          </div>
                        </div>
                      </div>

                      <div className="mt-3">
                        <div className="text-[11px] font-semibold text-black/45">Realisasi</div>
                        <Input
                          value={realizedMap[r.itemId] ?? ''}
                          onChange={(e) =>
                            setRealizedMap((p) => ({
                              ...p,
                              [r.itemId]: e.target.value.replace(/[^\d]/g, ''),
                            }))
                          }
                          placeholder="0"
                          inputMode="numeric"
                          className="mt-1 h-11 rounded-2xl text-right font-semibold tabular-nums"
                          disabled={!r.itemId || realization.loading}
                        />
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* DESKTOP WIDE: table (only 2xl) */}
              <div className="hidden 2xl:block">
                <div className="overflow-hidden rounded-3xl border border-black/10">
                  <div className="grid grid-cols-12 bg-black px-4 py-3 text-xs font-semibold tracking-wide text-white uppercase">
                    <div className="col-span-4">Label</div>
                    <div className="col-span-2 text-right">Pengajuan</div>
                    <div className="col-span-2 text-right">Disetujui</div>
                    <div className="col-span-4 text-right">Realisasi</div>
                  </div>

                  <div className="divide-y divide-black/5 bg-white">
                    {rows.length === 0 ? (
                      <div className="px-4 py-6 text-sm font-semibold text-black/45">
                        Item advance kosong.
                      </div>
                    ) : (
                      rows.map((r) => (
                        <div
                          key={r.itemId}
                          className="grid grid-cols-12 items-center px-4 py-4 hover:bg-black/[0.02]"
                        >
                          <div className="col-span-4 min-w-0">
                            <div className="truncate text-sm font-semibold text-black">
                              {r.label}
                            </div>
                          </div>

                          <div className="col-span-2 text-right text-sm font-semibold text-black tabular-nums">
                            Rp {money(r.requested)}
                          </div>

                          <div className="col-span-2 text-right text-sm font-semibold text-black tabular-nums">
                            Rp {money(r.approved)}
                          </div>

                          <div className="col-span-4 min-w-0">
                            <div className="flex justify-end">
                              <div className="w-full max-w-[180px] min-w-0">
                                <Input
                                  value={realizedMap[r.itemId] ?? ''}
                                  onChange={(e) =>
                                    setRealizedMap((p) => ({
                                      ...p,
                                      [r.itemId]: e.target.value.replace(/[^\d]/g, ''),
                                    }))
                                  }
                                  placeholder="0"
                                  inputMode="numeric"
                                  className="h-11 w-full rounded-2xl text-right font-semibold tabular-nums"
                                  disabled={!r.itemId || realization.loading}
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      ))
                    )}

                    <div className="grid grid-cols-12 items-center px-4 py-4">
                      <div className="col-span-6 text-xs font-medium text-black/45">
                        * Total dihitung dari input realisasi.
                      </div>
                      <div className="col-span-3 text-right text-sm font-semibold text-black">
                        Grand Total
                      </div>
                      <div className="col-span-3 text-right text-[18px] font-semibold text-black tabular-nums">
                        Rp {money(totalRealized)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* notes + attachments */}
              <div className="mt-4 grid min-w-0 gap-4 lg:grid-cols-2">
                <Card className="min-w-0 rounded-3xl border border-black/10 bg-white p-4 shadow-[0_10px_30px_rgba(0,0,0,0.04)]">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-black">
                      <ClipboardList className="h-4 w-4 text-white" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-black">Notes (Opsional)</div>
                      <div className="text-xs font-medium text-black/45">
                        Catatan internal finance
                      </div>
                    </div>
                  </div>

                  <Textarea
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className="mt-3 min-h-[120px] rounded-2xl"
                    placeholder="Tulis catatan..."
                    disabled={realization.loading}
                  />
                </Card>

                <Card className="min-w-0 rounded-3xl border border-black/10 bg-white p-4 shadow-[0_10px_30px_rgba(0,0,0,0.04)]">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-black">
                        <Paperclip className="h-4 w-4 text-white" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-black">Upload Attachment</div>
                        <div className="text-xs font-medium text-black/45">Wajib</div>
                      </div>
                    </div>
                    <Badge variant="danger" size="small">
                      Required
                    </Badge>
                  </div>

                  <div className="mt-3 space-y-3">
                    <input
                      type="file"
                      multiple
                      className="block w-full max-w-full text-sm"
                      onChange={(e) => {
                        const list = Array.from(e.target.files || []);
                        setFiles(list);
                      }}
                      disabled={realization.loading}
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
                              <span className="min-w-0 truncate">{f.name}</span>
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
                            disabled={realization.loading}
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

              {/* ACTIONS (DESKTOP) */}
              <div className="mt-4 hidden flex-row items-center justify-between gap-2 sm:flex">
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="black"
                    onClick={doSubmitRealization}
                    disabled={!canSubmitRealization || realization.loading}
                  >
                    {realization.loading ? 'Submitting...' : 'Submit Realisasi'}
                  </Button>
                </div>
              </div>

              {/* spacer biar konten gak ketutup sticky (MOBILE) */}
              <div className="h-24 sm:hidden" />

              {!advanceId && (
                <div className="mt-3 rounded-2xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
                  <b>Advance ID</b> tidak ditemukan. Pastikan detail mengandung{' '}
                  <b>trip_advances[0].id</b>.
                </div>
              )}
            </div>
          </Card>
        </div>

        {/* RIGHT SIDEBAR (mobile: muncul duluan) */}
        <div className="w-full min-w-0 lg:order-2 2xl:sticky 2xl:top-4 2xl:w-[420px] 2xl:shrink-0 2xl:self-start">
          <Card className="w-full min-w-0 rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)] sm:p-6">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-black">Info Request</div>
                <div className="mt-0.5 text-xs font-medium text-black/45">
                  Ringkasan karyawan & identitas request
                </div>
              </div>
              <Badge variant={statusVariant(tripStatus) as any} size="small">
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
              <div className="rounded-3xl border border-black/10 bg-black/[0.02] p-4">
                <div className="grid min-w-0 grid-cols-3 gap-2 text-sm">
                  <div className="whitespace-nowrap text-black/45">Company</div>
                  <div className="col-span-2 min-w-0 font-semibold break-all text-black">
                    {companyName(requesterFull)}
                  </div>

                  <div className="whitespace-nowrap text-black/45">PIC</div>
                  <div className="col-span-2 min-w-0 font-semibold break-all text-black">
                    {fullNameEnrich(assigneeUser)}
                  </div>

                  <div className="whitespace-nowrap text-black/45">Atasan</div>
                  <div className="col-span-2 min-w-0 font-semibold break-all text-black">
                    {managerFull ? fullNameEnrich(managerFull) : '-'}
                  </div>

                  <div className="whitespace-nowrap text-black/45">HR</div>
                  <div className="col-span-2 min-w-0 font-semibold break-all text-black">
                    {hrFull ? fullNameEnrich(hrFull) : '-'}
                  </div>
                </div>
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
              </div>

              <div className="min-w-0 rounded-3xl border border-black/10 bg-white p-4">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-black">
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
                        className="flex w-full min-w-0 items-start gap-3 overflow-hidden rounded-2xl border border-black/10 bg-white px-3 py-2 text-sm font-semibold text-black/70 hover:bg-black/[0.02]"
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
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="black"
              className="h-11 flex-1 rounded-2xl"
              onClick={doSubmitRealization}
              disabled={!canSubmitRealization || realization.loading}
            >
              {realization.loading ? 'Submitting...' : 'Submit Realisasi'}
            </Button>
          </div>

          {!files.length ? (
            <div className="mt-2 text-[11px] font-medium text-rose-600">
              Upload attachment wajib sebelum submit.
            </div>
          ) : null}
        </div>
      </div>

      {/* PRINT AREA (hide on mobile screen, show on print) */}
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
        /* HIDE print forms on mobile/tablet screen */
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

          /* force show print area */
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
