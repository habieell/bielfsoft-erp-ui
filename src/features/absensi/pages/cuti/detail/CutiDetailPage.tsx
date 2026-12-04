// ui-hris/src/features/absensi/pages/cuti/detail/CutiDetailPage.tsx
'use client';

import { useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  CalendarDays,
  Printer,
  Download,
  Loader2,
  Paperclip,
  ExternalLink,
} from 'lucide-react';

import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

import { useLeaveDetail, fileUrl } from '@/api/leave';
import type { Leave, LeaveApproval, LeaveAttachment } from '@/types/leave';
import { leaveTypeLabel } from '@/types/leave';

import FormCetakCuti, {
  type CutiIdentity,
  type CutiPrintData,
} from '@/features/absensi/pages/cuti/components/FormCetakCuti';

/* ========= Date helpers (ROBUST) ========= */

function pad2(n: number) {
  return String(n).padStart(2, '0');
}

/**
 * Robust date parser:
 * - Date instance
 * - "YYYY-MM-DD" (local date, no timezone shift)
 * - "YYYY-MM-DD HH:mm:ss" or "YYYY-MM-DDTHH:mm:ss" (local)
 * - fallback: new Date(...)
 */
function parseAnyDate(v?: any): Date | null {
  if (!v) return null;

  if (v instanceof Date && !Number.isNaN(v.getTime())) return v;

  const s = String(v).trim();
  if (!s) return null;

  // YYYY-MM-DD
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) {
    const dt = new Date(+m[1], +m[2] - 1, +m[3]);
    return Number.isNaN(dt.getTime()) ? null : dt;
  }

  // YYYY-MM-DD HH:mm:ss OR YYYY-MM-DDTHH:mm:ss
  m = s.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/);
  if (m) {
    const dt = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0));
    return Number.isNaN(dt.getTime()) ? null : dt;
  }

  const dt = new Date(s);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

function toID(v?: any) {
  const d = parseAnyDate(v);
  if (!d) return '';
  return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
}

/** Normalize to date-only "YYYY-MM-DD" (stable for print) */
function toDateOnly(v?: any): string {
  const d = parseAnyDate(v);
  if (!d) return '';
  const dt = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`;
}

function addDaysDateOnly(v?: any, n = 1) {
  const d = parseAnyDate(v);
  if (!d) return '';
  const dt = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  dt.setDate(dt.getDate() + n);
  return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`;
}

function diffDaysInclusive(start?: any, end?: any): number {
  const s = parseAnyDate(start);
  const e = parseAnyDate(end);
  if (!s || !e) return 0;

  const ss = new Date(s.getFullYear(), s.getMonth(), s.getDate()).getTime();
  const ee = new Date(e.getFullYear(), e.getMonth(), e.getDate()).getTime();

  const diff = ee - ss;
  return Math.floor(diff / 86400000) + 1;
}

/** pick start/end from many possible keys */
function getStartEnd(leave: any) {
  const start =
    leave?.start_date ??
    leave?.startDate ??
    leave?.from_date ??
    leave?.fromDate ??
    leave?.date_from ??
    leave?.dateFrom ??
    leave?.start ??
    leave?.start_at ??
    leave?.startAt ??
    leave?.tanggal_mulai;

  const end =
    leave?.end_date ??
    leave?.endDate ??
    leave?.to_date ??
    leave?.toDate ??
    leave?.date_to ??
    leave?.dateTo ??
    leave?.end ??
    leave?.end_at ??
    leave?.endAt ??
    leave?.tanggal_selesai ??
    start; // fallback 1 hari

  return { start, end };
}

/* ========= Generic helpers ========= */

function pick(...xs: any[]): string {
  const found = xs.find((x) => typeof x === 'string' && x.trim().length > 0);
  return (found as string | undefined) ?? '';
}

function normalizeLeaveCode(code?: string | null): string | undefined {
  if (!code) return undefined;
  return String(code).toUpperCase().replace(/-/g, '_');
}

function resolveSignatureUrl(raw?: any): string | null {
  if (!raw) return null;

  const url =
    raw.signature_url ||
    raw.signatureUrl ||
    raw.signature?.url ||
    raw.contact?.signature_url ||
    (Array.isArray(raw.documents)
      ? raw.documents.find((d: any) =>
          ['SIGNATURE', 'TANDA_TANGAN', 'TTD', 'SIGN'].includes(String(d?.type || '').toUpperCase())
        )?.url
      : undefined);

  return url || null;
}

/** Identity untuk form print */
function buildIdentity(leave?: Leave): CutiIdentity {
  const r: any = leave?.requester ?? {};

  const fullName =
    pick(
      [r.first_name, r.last_name].filter(Boolean).join(' ').trim(),
      r.full_name,
      r.name,
      r.email,
      r.nip
    ) || '—';

  const division =
    pick(
      r.division,
      r.division_name,
      r.department,
      r.department_name,
      r.unit,
      r.unit_name,
      r.org_unit?.name,
      r.organization_unit?.name,
      r.department?.name,
      r.position?.department?.name,
      r.position?.organization_unit?.name,
      r.employee?.department?.name,
      r.employee?.division?.name
    ) || '—';

  const position =
    pick(
      r.position,
      r.position_name,
      r.job_title,
      r.job?.name,
      r.role?.name,
      r.position?.name,
      r.employee?.position?.name,
      r.title
    ) || '—';

  const businessUnit =
    pick(
      r.business_unit,
      r.businessUnit,
      r.business_unit_name,
      r.company?.name,
      r.entity?.name,
      r.branch?.company?.name,
      r.branch?.name,
      r.organization?.name,
      r.employee?.company?.name
    ) || '—';

  return {
    name: fullName,
    division,
    position,
    businessUnit,
    signatureUrl: resolveSignatureUrl(r),
  };
}

function pickApproval(approvals: LeaveApproval[] = [], level: string) {
  const upper = level.toUpperCase();
  return approvals.find((a) => (a.approver_level || '').toUpperCase() === upper);
}

function getApprovalName(a?: LeaveApproval | null) {
  if (!a) return '';
  const r: any = a.approver;
  const name =
    [r?.first_name, r?.last_name].filter(Boolean).join(' ').trim() ||
    r?.full_name ||
    r?.name ||
    r?.email ||
    '';
  return name;
}

/* ========= Component ========= */

export default function CutiDetailPage() {
  const router = useRouter();
  const params = useParams() as { id?: string; leaveId?: string; cutiId?: string };

  const id = (params.id ?? params.leaveId ?? params.cutiId ?? '').toString().trim();
  const { leave, leaveLoading, leaveError } = useLeaveDetail(id || undefined);

  const goBack = () => router.push('/absensi/cuti');

  const identity = useMemo(() => buildIdentity(leave || undefined), [leave]);

  // ✅ Periode FIX (robust start/end + robust parse)
  const headerPeriod = useMemo(() => {
    if (!leave) return '—';

    const { start, end } = getStartEnd(leave as any);
    const s = toID(start);
    const e = toID(end);

    if (!s && !e) return '—';
    if (s && (!e || s === e)) return s;
    return `${s} s/d ${e}`;
  }, [leave]);

  // ✅ Durasi FIX (robust start/end)
  const totalDaysUI = useMemo(() => {
    if (!leave) return 0;
    const { start, end } = getStartEnd(leave as any);
    return diffDaysInclusive(start, end);
  }, [leave]);

  const printData: CutiPrintData | null = useMemo(() => {
    if (!leave) return null;

    const { start, end } = getStartEnd(leave as any);
    const startISO = toDateOnly(start);
    const endISO = toDateOnly(end);

    const normalizedCode = normalizeLeaveCode((leave as any).type_code);
    const jenisLabel =
      (leave as any).type_name ||
      (normalizedCode ? leaveTypeLabel(normalizedCode as any) : '') ||
      ((leave as any).kind?.toUpperCase?.() === 'SICK'
        ? 'Cuti Sakit'
        : (leave as any).kind?.toUpperCase?.() === 'OTHER'
          ? 'Cuti Khusus'
          : 'Cuti');

    const managerAppr = pickApproval((leave as any).approvals, 'MANAGER');
    const hrAppr = pickApproval((leave as any).approvals, 'HR');

    const totalDays = diffDaysInclusive(start, end);
    const backDate = addDaysDateOnly(end, 1);

    const requesterSig = resolveSignatureUrl((leave as any).requester);
    const managerSig = resolveSignatureUrl((managerAppr as any)?.approver);
    const hrSig = resolveSignatureUrl((hrAppr as any)?.approver);

    return {
      jenis: String(jenisLabel || 'Cuti'),

      startDate: String(startISO || ''),
      endDate: String(endISO || ''),
      backDate: String(backDate || ''),
      totalDays: Number.isFinite(totalDays) ? totalDays : 0,

      reason: String((leave as any).note || ''),
      printedDate: String((leave as any).created_at || new Date().toISOString()),
      leaveId: String((leave as any).id || ''),

      managerName: getApprovalName(managerAppr),
      managerApproved: String(managerAppr?.status || '').toUpperCase() === 'APPROVED',
      hrName: getApprovalName(hrAppr),
      hrApproved: String(hrAppr?.status || '').toUpperCase() === 'APPROVED',

      requesterSignatureUrl: requesterSig,
      managerSignatureUrl: managerSig,
      hrSignatureUrl: hrSig,
    };
  }, [leave]);

  const statusUpper = String((leave as any)?.status || '').toUpperCase();
  const attachments = ((leave as any)?.attachments || []) as LeaveAttachment[];

  if (!id) {
    return (
      <div className="space-y-4">
        <div className="text-sm text-gray-500">Parameter ID tidak valid.</div>
        <Button variant="outline" onClick={goBack}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Kembali
        </Button>
      </div>
    );
  }

  if (leaveLoading) {
    return (
      <Card className="flex items-center gap-2 p-6 text-sm text-gray-600">
        <Loader2 className="h-4 w-4 animate-spin" />
        Memuat detail cuti…
      </Card>
    );
  }

  if (leaveError || !leave || !printData) {
    return (
      <div className="space-y-4">
        <div className="rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          {(leaveError as any)?.message || 'Data tidak ditemukan.'}
        </div>
        <Button variant="outline" onClick={goBack}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Kembali
        </Button>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-4 pb-24" data-hide-on-print-root>
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Button
              variant="outline-black"
              size="small"
              className="mb-1 -ml-2 inline-flex items-center gap-1 text-xs text-gray-600"
              onClick={goBack}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Kembali
            </Button>

            <h2 className="text-2xl font-bold tracking-tight text-gray-900">
              Detail Pengajuan Cuti
            </h2>

            <p className="mt-1 text-xs text-gray-500">
              {identity.name} • {headerPeriod}
            </p>
          </div>

          <div className="grid w-full grid-cols-3 gap-2 sm:w-auto sm:auto-cols-max sm:grid-flow-col">
            <span
              className={`col-span-3 inline-flex items-center justify-center gap-2 rounded-full px-3 py-1 text-[11px] font-semibold ring-1 sm:col-span-1 ${
                statusUpper === 'APPROVED'
                  ? 'bg-emerald-100 text-emerald-700 ring-emerald-300'
                  : statusUpper === 'REJECTED'
                    ? 'bg-rose-100 text-rose-700 ring-rose-300'
                    : 'bg-amber-100 text-amber-800 ring-amber-200'
              }`}
            >
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-current opacity-70" />
              {statusUpper || '—'}
            </span>

            <Button
              variant="outline"
              className="col-span-3 sm:col-span-1"
              onClick={() => window.print()}
            >
              <Printer className="mr-2 h-4 w-4" />
              Print
            </Button>

            {(leave as any).id && (
              <Button asChild variant="outline" className="col-span-3 sm:col-span-1">
                <a href={`/api/cuti/${encodeURIComponent(String((leave as any).id))}/pdf`} download>
                  <Download className="mr-2 h-4 w-4" />
                  Download
                </a>
              </Button>
            )}
          </div>
        </div>

        {/* Periode */}
        <Card className="flex flex-col gap-2 border px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:py-3.5">
          <div className="flex items-center gap-2 text-sm text-gray-700">
            <CalendarDays className="h-5 w-5 opacity-70" />
            <span className="font-medium">Periode:</span>
            <span className="ml-1">{headerPeriod}</span>
          </div>

          {/* optional: tampilkan durasi biar ga kosong lagi */}
          <div className="text-xs font-semibold text-gray-600 sm:text-sm">
            Durasi:{' '}
            <span className="text-gray-900">{totalDaysUI ? `${totalDaysUI} hari` : '—'}</span>
          </div>
        </Card>

        {/* Lampiran */}
        {attachments.length > 0 && (
          <Card className="space-y-3 border border-slate-200 bg-white p-4 sm:p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Paperclip className="h-4 w-4" />
              Lampiran Cuti
            </div>

            <div className="space-y-2">
              {attachments.map((att: LeaveAttachment, idx: number) => {
                const url = fileUrl((att as any).full_url || (att as any).url);

                return (
                  <div
                    key={(att as any).id ?? idx}
                    className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs sm:text-sm"
                  >
                    <div className="min-w-0">
                      <div className="max-w-xs truncate font-medium">
                        {(att as any).filename || (att as any).url || `Lampiran ${idx + 1}`}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {(att as any)?.mime_type || 'File'}
                      </div>
                    </div>

                    {url && (
                      <Button
                        asChild
                        size="small"
                        variant="outline"
                        className="ml-3 shrink-0 rounded-full px-3 text-xs"
                      >
                        <a href={url} target="_blank" rel="noopener noreferrer">
                          Lihat
                          <ExternalLink className="ml-1 h-3.5 w-3.5" />
                        </a>
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>
        )}

        {/* Preview */}
        <Card className="p-4">
          <div className="space-y-2" data-hide-on-print>
            <div className="text-sm font-medium">Pratinjau Formulir (untuk cetak)</div>
            <FormCetakCuti identity={identity} data={printData} />
          </div>
        </Card>
      </div>
    </>
  );
}
