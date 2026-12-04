'use client';

import React, { useMemo } from 'react';
import {
  CalendarDays,
  Clock3,
  MapPin,
  Building2,
  Users2,
  ShieldCheck,
  ReceiptText,
  Paperclip,
  AlertTriangle,
  CheckCircle2,
  XCircle,
} from 'lucide-react';

import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

import { safeText, up, fmtDateTimeID } from '../utils/businessTrip.format';

/* =========================
   UI atoms (mobile)
========================= */
function SectionTitle({ icon: Icon, title }: { icon: any; title: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-black/[0.06]">
        <Icon className="h-4 w-4 text-black/70" />
      </span>
      <div className="text-sm font-semibold text-black">{title}</div>
    </div>
  );
}

function InfoRow({
  icon: Icon,
  label,
  value,
}: {
  icon: any;
  label: string;
  value: string | React.ReactNode;
}) {
  const title = typeof value === 'string' ? value : undefined;

  return (
    <div className="flex min-w-0 items-start gap-3 rounded-2xl border border-black/10 bg-white p-3 shadow-[0_10px_30px_rgba(0,0,0,0.04)]">
      <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-black/[0.04]">
        <Icon className="h-4 w-4 text-black/60" />
      </span>

      <div className="min-w-0 flex-1">
        <div className="text-[11px] font-semibold text-black/45">{label}</div>
        <div className="mt-0.5 min-w-0 truncate text-[13px] font-semibold text-black" title={title}>
          {value}
        </div>
      </div>
    </div>
  );
}

type FileItem = {
  url: string;
  name: string;
  mime: string;
  createdAt?: string;
  visitDate?: string;
};

function FileListCard({
  title,
  subtitle,
  icon,
  items,
  emptyText = 'Tidak ada file',
}: {
  title: string;
  subtitle?: string;
  icon: any;
  items: FileItem[];
  emptyText?: string;
}) {
  return (
    <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
      <div className="flex items-center justify-between gap-2">
        <SectionTitle icon={icon} title={title} />
        <Badge variant="outline" size="small">
          {items.length}
        </Badge>
      </div>

      {subtitle ? <div className="mt-1 text-xs font-semibold text-black/45">{subtitle}</div> : null}

      <div className="mt-3 space-y-2">
        {items.length ? (
          items.map((a, idx) => {
            const meta = [
              a.visitDate ? `Visit: ${a.visitDate}` : null,
              a.createdAt ? fmtDateTimeID(a.createdAt) : null,
              a.mime ? a.mime : null,
            ]
              .filter(Boolean)
              .join(' • ');

            return (
              <button
                key={idx}
                type="button"
                onClick={() => window.open(a.url, '_blank')}
                className="flex w-full items-center justify-between gap-3 rounded-2xl border border-black/10 bg-white p-3 text-left shadow-[0_10px_30px_rgba(0,0,0,0.04)] hover:bg-black/[0.02]"
              >
                <div className="min-w-0">
                  <div className="truncate text-[13px] font-semibold text-black">{a.name}</div>
                  <div className="mt-0.5 truncate text-[11px] font-semibold text-black/45">
                    {meta || a.mime}
                  </div>
                </div>
                <span className="text-[11px] font-semibold text-black/50">Buka</span>
              </button>
            );
          })
        ) : (
          <div className="rounded-2xl border border-black/10 bg-black/[0.03] p-3 text-xs font-semibold text-black/55">
            {emptyText}
          </div>
        )}
      </div>
    </Card>
  );
}

/* =========================
   Approval status (mobile)
   - sampai level mana
   - siapa yg udah approve
========================= */
type ApprovalRow = {
  approver_level?: string;
  level?: string;
  status?: string;
  approval_status?: string;
  note?: string;
  reason?: string;
  updated_at?: string;

  approver?: any;
  approver_user?: any;
  approved_by?: any;
  user?: any;
};

function normalizeRowStatus(r: ApprovalRow) {
  const s = up(r?.status || r?.approval_status);
  if (['APPROVED', 'APPROVE', 'DONE', 'ACCEPTED', 'YES'].includes(s)) return 'APPROVED';
  if (['REJECTED', 'REJECT', 'DECLINED', 'NO'].includes(s)) return 'REJECTED';
  if (['PENDING', 'WAITING', 'IN_REVIEW', 'PROCESS'].includes(s)) return 'PENDING';
  return s || 'PENDING';
}

function labelizeLevel(levelRaw: string) {
  const lv = up(levelRaw);
  if (lv === 'MANAGER') return 'Manager';
  if (lv === 'HR') return 'HR';
  if (lv === 'FINANCE') return 'Finance';
  if (lv === 'DIRECTOR') return 'Director';
  if (lv === 'ADMIN') return 'Admin';
  if (lv === 'EMPLOYEE' || lv === 'SUBMIT') return 'Submit';
  return levelRaw ? levelRaw : 'Approval';
}

function orderOfLevel(levelRaw: string) {
  const lv = up(levelRaw);
  const orderMap: Record<string, number> = {
    EMPLOYEE: 0,
    SUBMIT: 0,
    MANAGER: 1,
    HR: 2,
    FINANCE: 3,
    DIRECTOR: 4,
    ADMIN: 5,
  };
  return orderMap[lv] ?? 99;
}

function getApproverName(a: ApprovalRow) {
  const u = a?.approver || a?.approver_user || a?.approved_by || a?.user || null;
  const name =
    safeText([u?.first_name, u?.last_name].filter(Boolean).join(' ')) ||
    safeText(u?.full_name) ||
    safeText(u?.name) ||
    safeText(u?.email) ||
    safeText(u?.nip) ||
    '';
  return name || '-';
}

function statusBadge(status: string) {
  if (status === 'APPROVED') return { variant: 'success' as any, label: 'APPROVED' };
  if (status === 'REJECTED') return { variant: 'danger' as any, label: 'REJECTED' };
  return { variant: 'pending' as any, label: 'PENDING' };
}

function MobileApprovalStatusCard({
  status,
  approvals,
}: {
  status?: string;
  approvals?: ApprovalRow[];
}) {
  const computed = useMemo(() => {
    const arr = Array.isArray(approvals) ? approvals : [];
    const overall = up(status || 'SUBMITTED');

    const steps = arr
      .map((a) => {
        const level = safeText(a?.approver_level || a?.level);
        const st = normalizeRowStatus(a);
        return {
          level,
          label: labelizeLevel(level),
          status: st,
          approverName: getApproverName(a),
          updatedAt: safeText(a?.updated_at),
          note: safeText(a?.note || a?.reason),
        };
      })
      .filter((x) => x.level);

    steps.sort((a, b) => orderOfLevel(a.level) - orderOfLevel(b.level));

    const rejectedIndex = steps.findIndex((s) => s.status === 'REJECTED');
    const allApproved = steps.length ? steps.every((s) => s.status === 'APPROVED') : false;

    let currentIndex = steps.findIndex((s) => s.status !== 'APPROVED');
    if (currentIndex === -1) currentIndex = Math.max(steps.length - 1, 0);

    if (overall === 'REJECTED' && rejectedIndex !== -1) currentIndex = rejectedIndex;
    if (overall === 'APPROVED' && allApproved) currentIndex = Math.max(steps.length - 1, 0);

    const headline =
      overall === 'APPROVED'
        ? 'Selesai (Approved)'
        : overall === 'REJECTED'
          ? `Rejected di ${steps[currentIndex]?.label || '-'}`
          : `Sekarang di ${steps[currentIndex]?.label || '-'}`;

    const approved = steps.filter((s) => s.status === 'APPROVED');
    const waiting = steps.find((s) => s.status === 'PENDING') || null;

    return { steps, overall, headline, approved, waiting };
  }, [approvals, status]);

  if (!computed.steps.length) return null;

  return (
    <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-sm font-semibold text-black">Approval Status</div>
          <div className="mt-0.5 text-xs font-semibold text-black/55">{computed.headline}</div>
        </div>

        <Badge variant="outline" size="small">
          {computed.overall || 'SUBMITTED'}
        </Badge>
      </div>

      {/* Yang sudah approve */}
      <div className="mt-3 space-y-2">
        <div className="text-[11px] font-semibold text-black/45">Sudah Approve</div>

        {computed.approved.length ? (
          computed.approved.map((a, idx) => (
            <div
              key={`${a.level}-${idx}`}
              className="flex items-start justify-between gap-3 rounded-2xl border border-black/10 bg-white p-3"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-black/70" />
                  <div className="text-xs font-semibold text-black">{a.label}</div>
                  <Badge variant={statusBadge(a.status).variant} size="small">
                    {statusBadge(a.status).label}
                  </Badge>
                </div>
                <div className="mt-1 truncate text-[12px] font-semibold text-black/70">
                  {a.approverName}
                </div>
                {a.updatedAt ? (
                  <div className="mt-0.5 text-[11px] font-semibold text-black/45">
                    {fmtDateTimeID(a.updatedAt)}
                  </div>
                ) : null}
              </div>
            </div>
          ))
        ) : (
          <div className="rounded-2xl border border-black/10 bg-black/[0.03] p-3 text-xs font-semibold text-black/55">
            Belum ada approval.
          </div>
        )}
      </div>

      {/* Menunggu di mana */}
      <div className="mt-3 space-y-2">
        <div className="text-[11px] font-semibold text-black/45">Menunggu</div>

        {computed.waiting ? (
          <div className="flex items-start justify-between gap-3 rounded-2xl border border-black/10 bg-black/[0.02] p-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Clock3 className="h-4 w-4 text-black/70" />
                <div className="text-xs font-semibold text-black">{computed.waiting.label}</div>
                <Badge variant="pending" size="small">
                  PENDING
                </Badge>
              </div>
              <div className="mt-1 truncate text-[12px] font-semibold text-black/70">
                {computed.waiting.approverName}
              </div>
            </div>
          </div>
        ) : computed.overall === 'REJECTED' ? (
          <div className="flex items-start justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <XCircle className="h-4 w-4 text-red-700" />
                <div className="text-xs font-semibold text-red-700">REJECTED</div>
              </div>
              <div className="mt-1 text-[12px] font-semibold text-red-700">
                {computed.steps.find((s) => s.status === 'REJECTED')?.note || 'Tidak ada alasan.'}
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-black/10 bg-black/[0.03] p-3 text-xs font-semibold text-black/55">
            Tidak ada step pending (mungkin sudah selesai).
          </div>
        )}
      </div>
    </Card>
  );
}

/* =========================
   Mobile detail cards (export)
========================= */
export default function MobileDetailCards({
  enrichedData,
  tripDetail,
  periodeLabel,
  startTime,
  endTime,
  needsCashAdvance,
  costRows,
  tripAttachments,
  tripProofs,
  report,
  requiresCompanyVehicle,
}: {
  enrichedData: any;
  tripDetail: any;
  periodeLabel: string;
  startTime: string;
  endTime: string;
  needsCashAdvance: boolean;
  costRows: Array<{ label: string; value: string }>;
  tripAttachments: FileItem[];
  tripProofs: FileItem[];
  report: any;
  requiresCompanyVehicle: boolean;
}) {
  const requester =
    enrichedData?.requester || enrichedData?.user || enrichedData?.created_by || null;

  const requesterName =
    safeText([requester?.first_name, requester?.last_name].filter(Boolean).join(' ')) ||
    safeText(requester?.full_name) ||
    safeText(requester?.name) ||
    safeText(requester?.email) ||
    '—';

  const requesterNip = safeText(requester?.nip) || '—';

  const destination =
    safeText(tripDetail?.trip_destination || enrichedData?.destination || '-') || '-';
  const purpose = safeText(tripDetail?.purpose || enrichedData?.note || '-') || '-';

  const company =
    safeText(
      enrichedData?.company?.name || requester?.company?.name || tripDetail?.company?.name
    ) || '-';
  const office =
    safeText(enrichedData?.office?.name || requester?.office?.name || tripDetail?.office?.name) ||
    '-';

  const status = up(enrichedData?.status || 'SUBMITTED');
  const statusChip =
    status === 'APPROVED'
      ? { variant: 'success' as const, label: 'APPROVED' }
      : status === 'REJECTED'
        ? { variant: 'danger' as const, label: 'REJECTED' }
        : { variant: 'pending' as const, label: status || 'SUBMITTED' };

  const memberCount = Array.isArray(enrichedData?.members) ? enrichedData.members.length : 0;

  const managerName =
    safeText(
      [enrichedData?.manager?.first_name, enrichedData?.manager?.last_name]
        .filter(Boolean)
        .join(' ')
    ) ||
    safeText(enrichedData?.manager?.full_name) ||
    safeText(enrichedData?.manager?.name) ||
    '-';

  const picName =
    safeText(
      [enrichedData?.pic?.first_name, enrichedData?.pic?.last_name].filter(Boolean).join(' ')
    ) ||
    safeText(enrichedData?.pic?.full_name) ||
    safeText(enrichedData?.pic?.name) ||
    '-';

  return (
    <div className="space-y-3 lg:hidden">
      {/* Header summary */}
      <Card className="overflow-hidden rounded-3xl border border-black/10 bg-white p-0 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
        <div className="border-b border-black/10 bg-black/[0.04] px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="truncate text-[15px] font-semibold text-black">{requesterName}</div>
              <div className="mt-0.5 text-[11px] font-semibold text-black/45">
                NIP: {requesterNip}
              </div>
            </div>

            <Badge variant={statusChip.variant as any} size="small">
              {statusChip.label}
            </Badge>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Badge variant="outline" size="small">
              <ShieldCheck className="h-3.5 w-3.5" />
              {requiresCompanyVehicle ? 'Kendaraan Perusahaan' : 'Tanpa Kendaraan'}
            </Badge>
            <Badge variant="outline" size="small">
              <ReceiptText className="h-3.5 w-3.5" />
              {needsCashAdvance ? 'Ada Biaya' : 'Tanpa Biaya'}
            </Badge>
            <Badge variant="outline" size="small">
              <Paperclip className="h-3.5 w-3.5" />
              Lampiran: {tripAttachments.length} • Proof: {tripProofs.length}
            </Badge>
          </div>
        </div>

        <div className="space-y-3 p-4">
          <InfoRow icon={CalendarDays} label="Periode" value={periodeLabel} />
          <InfoRow icon={Clock3} label="Jam" value={`${startTime || '-'} → ${endTime || '-'}`} />
          <InfoRow icon={MapPin} label="Tujuan" value={destination} />
          <InfoRow icon={AlertTriangle} label="Keperluan" value={purpose} />

          <div className="grid grid-cols-2 gap-2">
            <InfoRow icon={Building2} label="Company" value={company} />
            <InfoRow icon={Building2} label="Office" value={office} />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <InfoRow icon={Users2} label="Manager" value={managerName} />
            <InfoRow icon={Users2} label="PIC" value={picName} />
          </div>

          <InfoRow icon={Users2} label="Members" value={`${memberCount} orang`} />
        </div>
      </Card>

      {/* ✅ Approval status mobile (level + siapa yg approve) */}
      <MobileApprovalStatusCard status={enrichedData?.status} approvals={enrichedData?.approvals} />

      {/* Ringkasan biaya (mobile) */}
      {needsCashAdvance ? (
        <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
          <SectionTitle icon={ReceiptText} title="Ringkasan Biaya" />
          <div className="mt-3 space-y-2">
            {costRows.map((r, i) => (
              <div
                key={i}
                className="flex items-center justify-between rounded-2xl border border-black/10 bg-white p-3 text-[12px] font-semibold"
              >
                <div className="text-black/60">{r.label}</div>
                <div className="text-black tabular-nums">{r.value}</div>
              </div>
            ))}
          </div>
        </Card>
      ) : null}

      {/* lampiran */}
      <FileListCard
        title="Lampiran Dinas"
        subtitle="Lampiran saat pengajuan dinas"
        icon={Paperclip}
        items={tripAttachments}
        emptyText="Belum ada lampiran dinas."
      />

      <FileListCard
        title="Proof After Dinas"
        subtitle="Bukti/nota/foto setelah dinas"
        icon={Paperclip}
        items={tripProofs}
        emptyText="Belum ada proof after dinas."
      />

      {/* report */}
      {report?.summary || report?.detail ? (
        <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
          <SectionTitle icon={AlertTriangle} title="Laporan" />

          {report?.summary ? (
            <div className="mt-3 rounded-2xl border border-black/10 bg-black/[0.03] p-3 text-[12px] font-semibold text-black/80">
              <div className="mb-1 text-[11px] font-semibold text-black/45">Summary</div>
              <div className="whitespace-pre-wrap">{report.summary}</div>
            </div>
          ) : null}

          {report?.detail ? (
            <div className="mt-2 rounded-2xl border border-black/10 bg-black/[0.03] p-3 text-[12px] font-semibold text-black/80">
              <div className="mb-1 text-[11px] font-semibold text-black/45">Detail</div>
              <div className="whitespace-pre-wrap">{report.detail}</div>
            </div>
          ) : null}
        </Card>
      ) : null}
    </div>
  );
}
