// src/features/absensi/pages/izin/components/dynamic-sections/EmployeeDynamicSection.tsx

'use client';

import React, { useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  CalendarDays,
  Paperclip,
  ExternalLink,
  Loader2,
  FileArchive,
  Clock3,
  User2,
  StickyNote,
  ShieldCheck,
  Download,
} from 'lucide-react';

import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { HRIS_CDN_BASE } from '@/config-global';
import { useGetOnePermit } from '@/api/attendance';
import { encodeId } from '@/utils/encode';
import { extractTimeHHmm } from '@/utils/datetime';
import { PDFDownloadLink } from '@react-pdf/renderer';
import PermitPdfFinal from '@/components/print-out/attendance/permit/PermitPdfFinal';
import PermitPreview from '@/components/print-out/attendance/permit/PermitDetailPreview';

/* ================= Helpers ================= */

function buildAttachmentUrl(raw?: string | null): string | null {
  if (!raw) return null;

  const s = String(raw).trim();
  if (!s) return null;

  if (/^https?:\/\//i.test(s)) return s;

  const base = String(HRIS_CDN_BASE || '').replace(/\/+$/, '');
  if (!base) return null;

  let cleaned = s.replace(/^\/+/, '');

  try {
    const baseUrl = new URL(base + '/');
    const bucket = baseUrl.pathname.replace(/\/+$/, '').split('/').pop() || '';

    if (bucket && cleaned.startsWith(bucket + '/')) {
      cleaned = cleaned.slice(bucket.length + 1);
    }

    return new URL(cleaned, baseUrl).toString();
  } catch {
    return `${base}/${cleaned}`;
  }
}

function upper(v?: string | null) {
  return (v || '').toString().toUpperCase();
}

function formatDateIDLong(iso?: string | null) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
}

function statusToBadgeVariant(v?: string) {
  const s = upper(v);
  switch (s) {
    case 'APPROVED':
    case 'DONE':
      return 'green';
    case 'PENDING':
      return 'orange';
    case 'SUBMITTED':
      return 'blue';
    case 'REJECTED':
      return 'red';
    case 'CANCELLED':
      return 'grey-400';
    default:
      return 'outline';
  }
}

function StatusBadge({ value }: { value?: string }) {
  const label = upper(value) || '—';
  return (
    <Badge variant={statusToBadgeVariant(value) as any} size="small">
      <span className="inline-block h-1.5 w-1.5 rounded-full bg-current opacity-100" />
      {label}
    </Badge>
  );
}

function FieldRow({
  icon,
  label,
  value,
  nowrapValue = false,
}: {
  icon?: React.ReactNode;
  label: string;
  value: React.ReactNode;
  nowrapValue?: boolean;
}) {
  return (
    <div className="flex min-w-0 items-start justify-between gap-3">
      <div className="inline-flex min-w-0 items-center gap-2 text-[12px] font-semibold text-black/55">
        {icon ? <span className="text-black/40">{icon}</span> : null}
        <span className="truncate">{label}</span>
      </div>

      <div
        className={[
          'min-w-0 text-right text-[13px] font-semibold text-black',
          nowrapValue ? 'whitespace-nowrap' : '',
        ].join(' ')}
      >
        {value}
      </div>
    </div>
  );
}

/* ================= Approval Logic (dynamic) ================= */

function coerceISO(v: any): string | null {
  if (!v) return null;

  // string
  if (typeof v === 'string') {
    const s = v.trim();
    if (!s) return null;
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) return null;
    return s;
  }

  // number (epoch)
  if (typeof v === 'number' && Number.isFinite(v)) {
    const d = new Date(v);
    if (Number.isNaN(d.getTime())) return null;
    return d.toISOString();
  }

  // Date
  if (v instanceof Date) {
    if (Number.isNaN(v.getTime())) return null;
    return v.toISOString();
  }

  return null;
}

/** normalisasi status approval */
function approvalLabel(v?: string) {
  const s = upper(v);
  if (s === 'APPROVE' || s === 'APPROVED') return 'APPROVED';
  if (s === 'REJECT' || s === 'REJECTED') return 'REJECTED';
  if (s === 'PENDING') return 'PENDING';
  if (s === 'SUBMITTED') return 'SUBMITTED';
  return s || '—';
}

/** normalisasi level approver (SUPERVISOR/MANAGER/DIRECTOR/HR) + alias */
function normalizeApproverLevel(v?: string | null) {
  const s = upper(v);

  const map: Record<string, string> = {
    // supervisor
    SPV: 'SUPERVISOR',
    SUPERVISOR: 'SUPERVISOR',
    SUPERVISOR_1: 'SUPERVISOR',
    SUPERVISOR_2: 'SUPERVISOR',

    // manager
    MGR: 'MANAGER',
    MANAGER: 'MANAGER',
    ATASAN: 'MANAGER',
    HEAD: 'MANAGER',
    HEAD_OF: 'MANAGER',

    // director
    DIR: 'DIRECTOR',
    DIRECTOR: 'DIRECTOR',
    DIREKSI: 'DIRECTOR',

    // hr / hc
    HC: 'HR',
    HR: 'HR',
    HUMAN_CAPITAL: 'HR',
    'HUMAN CAPITAL': 'HR',

    // optional
    FINANCE: 'FINANCE',
    FIN: 'FINANCE',
  };

  return map[s] || s || '—';
}

function titleizeLevel(level: string) {
  const s = normalizeApproverLevel(level);
  if (!s || s === '—') return '—';
  return s
    .toLowerCase()
    .split('_')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function toApproverName(a: any) {
  const ap = a?.approver || a?.approved_by || a?.user || a?.employee;
  const fn = ap?.first_name || ap?.firstName || '';
  const ln = ap?.last_name || ap?.lastName || '';
  const full = `${fn} ${ln}`.trim();
  return full || ap?.full_name || ap?.name || ap?.nip || ap?.id || '—';
}

/**
 * Ambil timestamp paling relevan dari approval item.
 * Penting: banyak backend beda nama field, jadi kita cover banyak kandidat.
 */
function toWhenISO(a: any): string | null {
  const candidates = [
    // action-ish
    a?.action_at,
    a?.actionAt,
    a?.action_time,
    a?.actionTime,
    a?.action_date,
    a?.actionDate,
    a?.acted_at,
    a?.actedAt,
    a?.processed_at,
    a?.processedAt,
    a?.decided_at,
    a?.decidedAt,

    // approval-ish
    a?.approved_at,
    a?.approvedAt,
    a?.approved_time,
    a?.approvedTime,
    a?.approved_on,
    a?.approvedOn,
    a?.approved_date,
    a?.approvedDate,

    // generic
    a?.timestamp,
    a?.time,
    a?.date,

    // audit
    a?.updated_at,
    a?.updatedAt,
    a?.created_at,
    a?.createdAt,
    a?.inserted_at,
    a?.insertedAt,
  ];

  for (const c of candidates) {
    const iso = coerceISO(c);
    if (iso) return iso;
  }
  return null;
}

function statusScore(v?: string) {
  const s = approvalLabel(v);
  return s === 'APPROVED'
    ? 3
    : s === 'REJECTED'
      ? 2
      : s === 'PENDING'
        ? 1
        : s === 'SUBMITTED'
          ? 0
          : 0;
}

/**
 * Pilih approval per level:
 * - score status (final dulu)
 * - kalau sama, ambil yang timestamp paling baru (biar tanggalnya kebaca)
 */
function pickApprovalByLevel(list: any[], level: string) {
  const want = normalizeApproverLevel(level);

  const matches = list.filter((x) => {
    const raw =
      x?.approver_level ||
      x?.level ||
      x?.role ||
      x?.approval_level ||
      x?.approverLevel ||
      x?.approvalLevel;
    const lv = normalizeApproverLevel(raw);
    return lv === want;
  });

  if (matches.length === 0) return null;

  const ranked = matches
    .map((x) => {
      const sc = statusScore(x?.status);
      const whenIso = toWhenISO(x);
      const whenMs = whenIso ? new Date(whenIso).getTime() : -1;
      return { x, sc, whenMs };
    })
    .sort((a, b) => {
      if (b.sc !== a.sc) return b.sc - a.sc;
      return b.whenMs - a.whenMs; // newest first
    });

  return ranked[0]?.x ?? matches[0];
}

function permitFallbackWhenISO(permit: any): string | null {
  const candidates = [
    permit?.submitted_at,
    permit?.submittedAt,
    permit?.request_at,
    permit?.requestAt,
    permit?.created_at,
    permit?.createdAt,
    permit?.updated_at,
    permit?.updatedAt,
  ];

  for (const c of candidates) {
    const iso = coerceISO(c);
    if (iso) return iso;
  }
  return null;
}

function resolveApprovals(permit: any) {
  const list: any[] = Array.isArray(permit?.approvals) ? permit.approvals : [];
  if (list.length === 0) return [];

  const fallbackIso = permitFallbackWhenISO(permit);

  // urutan prioritas tampilan
  const priority = [
    { key: 'SUPERVISOR', title: 'Supervisor' },
    { key: 'MANAGER', title: 'Manager' },
    { key: 'DIRECTOR', title: 'Director' },
    { key: 'HR', title: 'Human Capital' },
    // optional
    // { key: 'FINANCE', title: 'Finance' },
  ];

  const allLevels = list
    .map((x) =>
      normalizeApproverLevel(
        x?.approver_level ||
          x?.level ||
          x?.role ||
          x?.approval_level ||
          x?.approverLevel ||
          x?.approvalLevel
      )
    )
    .filter((x) => x && x !== '—');

  const uniqLevels = Array.from(new Set(allLevels));

  const items: {
    key: string;
    title: string;
    status: string;
    by: string;
    whenIso: string | null;
  }[] = [];

  // priority first
  for (const p of priority) {
    if (!uniqLevels.includes(p.key)) continue;

    const picked = pickApprovalByLevel(list, p.key);
    if (!picked) continue;

    items.push({
      key: p.key,
      title: p.title,
      status: approvalLabel(picked?.status),
      by: toApproverName(picked),
      // ✅ fallback ke tanggal permit kalau approval belum punya timestamp
      whenIso: toWhenISO(picked) || fallbackIso,
    });
  }

  // extras
  const extras = uniqLevels.filter((lv) => !priority.some((p) => p.key === lv));
  for (const lv of extras) {
    const picked = pickApprovalByLevel(list, lv);
    if (!picked) continue;

    items.push({
      key: lv,
      title: titleizeLevel(lv),
      status: approvalLabel(picked?.status),
      by: toApproverName(picked),
      whenIso: toWhenISO(picked) || fallbackIso,
    });
  }

  return items;
}

function timeRangeLabel(start?: string | null, end?: string | null) {
  const s = extractTimeHHmm(start || '');
  const e = extractTimeHHmm(end || '');
  if (!s && !e) return '—';
  if (s && e) return `${s} – ${e}`;
  return s || e || '—';
}

/* ================= Mobile Detail Cards ================= */

function ApprovalBox({
  title,
  data,
}: {
  title: string;
  data: { status: string; by: string; whenIso: string | null } | null;
}) {
  const status = data?.status || '—';
  const by = data?.by || '—';
  const when = data?.whenIso ? formatDateIDLong(data.whenIso) : '—';

  return (
    <div className="min-w-0 rounded-2xl border border-black/10 bg-black/[0.02] p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="text-[12px] font-semibold text-black/60">{title}</div>
        <StatusBadge value={status} />
      </div>

      <div className="mt-2 space-y-2">
        <FieldRow label="Disetujui oleh" value={by} />
        <FieldRow label="Tanggal" value={<span className="whitespace-nowrap">{when}</span>} />
      </div>
    </div>
  );
}

function MobileDetailCards({ permit, period }: { permit: any; period: string }) {
  const approvals = resolveApprovals(permit);

  const typeName =
    permit?.type_info?.name ||
    permit?.type_name ||
    permit?.type?.name ||
    permit?.permit_type?.name ||
    permit?.category?.name ||
    permit?.category_name ||
    '—';

  const note = permit?.note || permit?.reason || permit?.description || '—';

  const startTime = permit?.start_time ?? permit?.startTime ?? null;
  const endTime = permit?.end_time ?? permit?.endTime ?? null;

  return (
    <div className="space-y-3">
      {/* Ringkasan */}
      <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
        <div className="mb-3 flex items-center justify-between">
          <div className="inline-flex items-center gap-2 text-sm font-semibold text-black">
            <span className="inline-flex size-8 items-center justify-center rounded-2xl bg-black/[0.06]">
              <ShieldCheck className="h-4 w-4 text-black/70" />
            </span>
            Ringkasan
          </div>
          <StatusBadge value={permit?.status} />
        </div>

        <div className="space-y-2">
          <FieldRow
            icon={<CalendarDays className="h-4 w-4" />}
            label="Periode"
            value={<span className="whitespace-nowrap">{period}</span>}
            nowrapValue
          />
          <FieldRow icon={<User2 className="h-4 w-4" />} label="Jenis" value={typeName} />
          <FieldRow
            icon={<Clock3 className="h-4 w-4" />}
            label="Jam"
            value={timeRangeLabel(startTime, endTime)}
            nowrapValue
          />
        </div>
      </Card>

      {/* Approval */}
      <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
        <div className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-black">
          <span className="inline-flex size-8 items-center justify-center rounded-2xl bg-black/[0.06]">
            <ShieldCheck className="h-4 w-4 text-black/70" />
          </span>
          Status Persetujuan
        </div>

        <div className="space-y-3">
          {approvals.length === 0 ? (
            <div className="rounded-2xl border border-black/10 bg-black/[0.02] p-3 text-[13px] font-medium text-black/60">
              Belum ada data persetujuan.
            </div>
          ) : (
            approvals.map((a) => (
              <ApprovalBox
                key={a.key}
                title={a.title}
                data={{ status: a.status, by: a.by, whenIso: a.whenIso }}
              />
            ))
          )}
        </div>
      </Card>

      {/* Keterangan */}
      <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
        <div className="mb-2 inline-flex items-center gap-2 text-sm font-semibold text-black">
          <span className="inline-flex size-8 items-center justify-center rounded-2xl bg-black/[0.06]">
            <StickyNote className="h-4 w-4 text-black/70" />
          </span>
          Keterangan
        </div>

        <div
          className={[
            'w-full min-w-0 overflow-hidden',
            'rounded-2xl border border-black/10 bg-black/[0.02] p-3',
            'text-[13px] leading-relaxed font-medium text-black/80',
            'break-words break-all whitespace-pre-wrap',
          ].join(' ')}
        >
          {note}
        </div>
      </Card>
    </div>
  );
}

/* ================= Component ================= */

type Props = { izinId: string };

export default function EmployeeDynamicSection({ izinId }: Props) {
  const router = useRouter();
  const params = useParams() as { id?: string };

  const rawId = (izinId ?? params?.id ?? '').toString().trim();
  const id = rawId && rawId !== 'undefined' && rawId !== 'null' ? rawId : '';

  const { permitOne: data, permitOneLoading: loading, permitOneError } = useGetOnePermit(id);

  const headerPeriod = useMemo(() => {
    if (!data) return '—';

    const start = formatDateIDLong(data.start_date);
    const end = formatDateIDLong(data.end_date || data.start_date);

    return start === end ? start : `${start} – ${end}`;
  }, [data]);

  if (!id) {
    return (
      <div className="space-y-4">
        <div className="text-sm text-gray-500">Parameter ID tidak valid.</div>
        <Button variant="outline-general" onClick={() => router.push('/absensi/izin')}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Kembali
        </Button>
      </div>
    );
  }

  if (permitOneError || !data) {
    return (
      <div className="space-y-4">
        <Card className="rounded-3xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-700">
          Data tidak ditemukan.
        </Card>
        <Button variant="outline-general" onClick={router.back}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Kembali
        </Button>
      </div>
    );
  }

  if (loading) {
    return (
      <Card className="rounded-3xl border border-black/10 bg-white p-6 text-sm text-black/60 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
        <div className="flex items-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin" />
          Memuat detail izin…
        </div>
      </Card>
    );
  }

  if (permitOneError || !data) {
    return (
      <div className="space-y-4">
        <div className="rounded-3xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-700">
          Data izin tidak ditemukan.
        </div>
        <Button variant="outline-general" onClick={() => router.push('/absensi/izin')}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Kembali
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-24">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-2xl font-semibold tracking-tight text-black">Detail Pengajuan Izin</h2>

        <Button variant="outline-general" onClick={() => router.push('/absensi/izin')}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Kembali
        </Button>
      </div>

      {/* Periode + CTA */}
      <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)]">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-2 text-sm font-medium text-black/70">
            <CalendarDays className="h-5 w-5 text-black/40" />
            <span className="text-black/50">Periode</span>
            <span className="font-semibold whitespace-nowrap text-black">{headerPeriod}</span>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
            <Button asChild variant="black" className="hidden sm:inline-flex">
              <a href={`/permit/${encodeId(id)}`} target="_blank" rel="noopener noreferrer">
                <FileArchive className="mr-2 h-4 w-4" />
                Lihat Berkas
              </a>
            </Button>

            <PDFDownloadLink
              document={<PermitPdfFinal permit={data} />}
              fileName={`Izin-${data.requester.nip}-${data.requester.first_name}${data.requester.last_name ? '-' + data.requester.last_name : ''}.pdf`}
            >
              {({ loading }) => (
                <Button
                  variant="outline-general"
                  disabled={loading}
                  className="h-10 w-full sm:w-auto"
                >
                  <Download className="mr-2 h-4 w-4" />
                  {loading ? 'Menyiapkan…' : 'Download PDF'}
                </Button>
              )}
            </PDFDownloadLink>
          </div>
        </div>
      </Card>

      {/* Lampiran */}
      {Array.isArray(data.attachments) && data.attachments.length > 0 ? (
        <Card className="space-y-3 rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)] sm:p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-black">
            <Paperclip className="h-4 w-4" />
            Lampiran Izin
          </div>

          <div className="space-y-2">
            {data.attachments.map((att: any, idx: number) => {
              const url = buildAttachmentUrl(att.url || att.path || att.filename);

              return (
                <div
                  key={att.id ?? idx}
                  className="flex min-w-0 items-center justify-between gap-3 rounded-2xl border border-black/10 bg-black/[0.02] px-3 py-2"
                >
                  <div className="min-w-0">
                    <div className="truncate text-[13px] font-semibold text-black">
                      {att.filename || att.original_name || `Lampiran ${idx + 1}`}
                    </div>
                    <div className="mt-0.5 text-[11px] font-medium text-black/45">
                      {att.mimetype || att.mime_type || 'File'}
                      {typeof att.size === 'number'
                        ? ` • ${(att.size / 1024).toFixed(1)} KB`
                        : null}
                    </div>
                  </div>

                  {url ? (
                    <Button
                      asChild
                      size="small"
                      variant="outline-general"
                      className="shrink-0 rounded-full px-3 text-xs"
                    >
                      <a href={url} target="_blank" rel="noopener noreferrer">
                        Lihat
                        <ExternalLink className="ml-1 h-3.5 w-3.5" />
                      </a>
                    </Button>
                  ) : null}
                </div>
              );
            })}
          </div>
        </Card>
      ) : null}

      {/* MOBILE: detail cards */}
      <div className="md:hidden">
        <MobileDetailCards permit={data} period={headerPeriod} />
      </div>

      {/* DESKTOP: form cetak */}
      <Card className="hidden rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)] md:block">
        <div className="mb-2 text-sm font-semibold text-black">Form Izin (untuk cetak)</div>
        <PermitPreview permit={data} />
      </Card>
    </div>
  );
}
