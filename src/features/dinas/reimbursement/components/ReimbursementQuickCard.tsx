'use client';

import Link from 'next/link';
import { ExternalLink, FileText, Receipt, Wallet } from 'lucide-react';

import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

import type { Reimbursement } from '@/types/reimbursement';

type Props = {
  data: Reimbursement | null | undefined;
  hrefDetail?: string; // optional override
  title?: string;
  subtitle?: string;
};

function safeText(v: any) {
  return String(v ?? '').trim();
}

function toNum(v: any) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function fmtIDR(n: number) {
  try {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(n);
  } catch {
    return `Rp ${n}`;
  }
}

function getTripId(r: Reimbursement) {
  return r.trip_id || r.business_trip_id || '-';
}

function sumRequested(r: Reimbursement) {
  const items = Array.isArray(r.items) ? r.items : [];
  return items.reduce((acc, it: any) => acc + toNum(it?.amount), 0);
}

function sumApproved(r: Reimbursement) {
  const items = Array.isArray(r.items) ? r.items : [];
  return items.reduce((acc, it: any) => {
    if (it?.approved_amount != null) return acc + toNum(it.approved_amount);
    return acc + toNum(it?.amount);
  }, 0);
}

function countAttachments(r: Reimbursement) {
  const atts = Array.isArray(r.attachments) ? r.attachments : [];
  return atts.length;
}

function mapStatusToBadgeVariant(status?: string) {
  const s = safeText(status).toUpperCase();

  // lu bisa adjust mapping ini sesuai BE lu
  if (s.includes('APPROV')) return 'success';
  if (s.includes('PAID')) return 'primary';
  if (s.includes('REJECT')) return 'danger';
  if (s.includes('PENDING')) return 'pending';

  return 'outline';
}

export default function ReimbursementQuickCard({
  data,
  hrefDetail,
  title = 'Reimbursement Detail',
  subtitle = 'Ringkasan reimbursement',
}: Props) {
  if (!data) {
    return (
      <Card className="rounded-2xl p-5">
        <div className="text-sm font-semibold text-slate-900">{title}</div>
        <div className="mt-1 text-xs text-slate-500">{subtitle}</div>
        <div className="mt-6 text-sm text-slate-500">Tidak ada data.</div>
      </Card>
    );
  }

  const detailHref = hrefDetail || `/dinas/finance/reimbursement/${data.id}`;

  const requested = sumRequested(data);
  const approved = sumApproved(data);
  const attachments = countAttachments(data);

  return (
    <Card className="rounded-2xl p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-sm font-semibold text-slate-900">{title}</div>
          <div className="mt-1 text-xs text-slate-500">{subtitle}</div>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant={mapStatusToBadgeVariant(data.status)} size="small">
            {data.status || '-'}
          </Badge>

          <Link href={detailHref}>
            <Button variant="outline" className="h-9 rounded-xl px-3 text-xs">
              Detail <ExternalLink className="ml-2 h-4 w-4" />
            </Button>
          </Link>
        </div>
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-4">
        <div className="rounded-2xl border bg-white p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
            <Receipt className="h-4 w-4" />
            Request
          </div>
          <div className="mt-2 text-base font-semibold text-slate-900">{fmtIDR(requested)}</div>
          <div className="mt-1 text-[11px] text-slate-500">Total amount diminta</div>
        </div>

        <div className="rounded-2xl border bg-white p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
            <Wallet className="h-4 w-4" />
            Approved
          </div>
          <div className="mt-2 text-base font-semibold text-slate-900">{fmtIDR(approved)}</div>
          <div className="mt-1 text-[11px] text-slate-500">Total amount disetujui</div>
        </div>

        <div className="rounded-2xl border bg-white p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
            <FileText className="h-4 w-4" />
            Attachments
          </div>
          <div className="mt-2 text-base font-semibold text-slate-900">{attachments}</div>
          <div className="mt-1 text-[11px] text-slate-500">Jumlah lampiran</div>
        </div>

        <div className="rounded-2xl border bg-white p-4">
          <div className="text-xs font-medium text-slate-600">Trip ID</div>
          <div className="mt-2 max-w-full truncate font-mono text-xs text-slate-900">
            {getTripId(data)}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">Relasi business trip</div>
        </div>
      </div>

      {data.note ? (
        <div className="mt-4 rounded-2xl border bg-slate-50 p-4">
          <div className="text-xs font-medium text-slate-700">Note</div>
          <div className="mt-1 text-sm text-slate-700">{data.note}</div>
        </div>
      ) : null}

      <div className="mt-4 grid gap-2 text-xs text-slate-500 md:grid-cols-2">
        <div>
          <span className="font-semibold text-slate-700">Created:</span>{' '}
          {data.created_at ? safeText(data.created_at) : '-'}
        </div>
        <div>
          <span className="font-semibold text-slate-700">Updated:</span>{' '}
          {data.updated_at ? safeText(data.updated_at) : '-'}
        </div>
      </div>
    </Card>
  );
}
