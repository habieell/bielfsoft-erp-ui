'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Download,
  ArrowLeft,
  CheckCircle2,
  UserRound,
  CalendarDays,
  FileText,
  Clock,
} from 'lucide-react';

type DocType = 'Slip Gaji' | 'SK Kerja' | 'Surat Pengalaman' | 'Surat Keterangan' | 'Lainnya';

type RequestStatus = 'draft' | 'pending' | 'process' | 'done' | 'rejected';

type Row = {
  id: string;
  requesterName: string;
  requesterDept?: string;
  assigneeName?: string;
  priority: 'low' | 'medium' | 'high';
  slaDate: string;
  docType: DocType;
  purpose: string;
  needSignature: 'Ya' | 'Tidak';
  delivery: 'PDF' | 'Cetak';
  dueDate: string;
  createdAt: string;
  status: RequestStatus;

  payrollMonth?: string;
  payrollYear?: string;
  payrollNotes?: string;
  addressedTo?: string;
  language?: 'ID' | 'EN';
  positionTitle?: string;
  periodStart?: string;
  periodEnd?: string;
  statementType?: 'Aktif Bekerja' | 'Domisili' | 'Custom';
  customTitle?: string;

  logs?: { at: string; by: string; action: string; note?: string }[];
};

/* ===== Small helpers ===== */
const mapStatus: Record<RequestStatus, { text: string; variant: any }> = {
  draft: { text: 'Draft', variant: 'secondary' },
  pending: { text: 'Pending', variant: 'warning' },
  process: { text: 'Proses', variant: 'blue' },
  done: { text: 'Selesai', variant: 'success' },
  rejected: { text: 'Ditolak', variant: 'destructive' },
};

const PriorityChip = ({ p }: { p: Row['priority'] }) => {
  const color =
    p === 'high'
      ? 'bg-rose-100 text-rose-700 ring-rose-200'
      : p === 'medium'
        ? 'bg-amber-100 text-amber-700 ring-amber-200'
        : 'bg-slate-100 text-slate-700 ring-slate-200';
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ${color}`}
    >
      {p}
    </span>
  );
};

const InfoRow = ({ label, value }: { label: string; value?: string }) => (
  <div className="grid grid-cols-12 gap-2">
    <div className="col-span-4 text-[12px] font-medium tracking-wide text-slate-500">{label}</div>
    <div className="col-span-8 text-sm">{value || '-'}</div>
  </div>
);

const SectionCard = ({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: any;
  children: React.ReactNode;
}) => (
  <div className="rounded-2xl border bg-white/60 p-4 shadow-sm ring-1 ring-black/5">
    <div className="mb-3 flex items-center gap-2 text-sm font-semibold">
      <span className="grid size-7 place-items-center rounded-md bg-slate-900 text-white">
        <Icon className="size-4" />
      </span>
      {title}
    </div>
    {children}
  </div>
);

/* ===== MAIN COMPONENT ===== */
interface Props {
  DataId: string;
}

export default function PusatDataDynamic({ DataId }: Props) {
  const router = useRouter();
  const [row, setRow] = useState<Row | null>(null);

  useEffect(() => {
    if (!DataId) return;
    let found: Row | null = null;

    if (typeof window !== 'undefined') {
      const g = (window as any).__HC_DOCS__ as Row[] | undefined;
      if (g?.length) found = g.find((r) => r.id === DataId) ?? null;

      if (!found) {
        try {
          const one = sessionStorage.getItem(`HC_DOC_${DataId}`);
          if (one) found = JSON.parse(one);

          if (!found) {
            const all = sessionStorage.getItem('HC_DOCS');
            if (all) {
              const arr: Row[] = JSON.parse(all);
              found = arr.find((r) => r.id === DataId) ?? null;
            }
          }
        } catch {
          /* ignore */
        }
      }
    }

    setRow(found);
  }, [DataId]);

  if (!row) {
    return (
      <div className="mx-auto max-w-5xl rounded-2xl border bg-white/60 p-6 shadow-sm ring-1 ring-black/5">
        <div className="text-lg font-semibold">Data tidak ditemukan</div>
        <Button className="mt-3" variant="outline" onClick={() => router.back()}>
          <ArrowLeft className="mr-2 h-4 w-4" /> Kembali
        </Button>
      </div>
    );
  }

  const s = mapStatus[row.status];

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      {/* HEADER */}
      <div className="overflow-hidden rounded-2xl border bg-white/70 shadow-sm ring-1 ring-black/5">
        <div className="border-b bg-gradient-to-r from-slate-50 to-white p-4 md:p-6">
          <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
            <div className="flex items-start gap-4">
              <div className="grid size-12 place-items-center rounded-full bg-slate-900 text-white shadow-lg">
                <FileText className="size-5" />
              </div>
              <div>
                <div className="text-xl font-semibold tracking-tight md:text-2xl">{row.id}</div>
                <div className="text-[13px] text-slate-600">{row.docType}</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={s.variant}>{s.text}</Badge>
              <Button variant="outline" onClick={() => router.back()}>
                <ArrowLeft className="mr-2 h-4 w-4" /> Kembali
              </Button>
              <Button variant="outline" onClick={() => console.log('Export', row.id)}>
                <Download className="mr-2 h-4 w-4" /> Export
              </Button>
            </div>
          </div>
        </div>

        {/* === DETAIL === */}
        <div className="grid gap-4 p-4 md:grid-cols-2 md:p-6">
          <SectionCard title="Informasi Utama" icon={UserRound}>
            <div className="space-y-2">
              <InfoRow
                label="Pemohon"
                value={`${row.requesterName}${row.requesterDept ? ` • ${row.requesterDept}` : ''}`}
              />
              <InfoRow label="Assignee" value={row.assigneeName || '-'} />
              <div className="grid grid-cols-12 gap-2">
                <div className="col-span-4 text-[12px] font-medium tracking-wide text-slate-500">
                  Prioritas/SLA
                </div>
                <div className="col-span-8 flex items-center gap-2 text-sm">
                  <PriorityChip p={row.priority} /> <span>• {row.slaDate}</span>
                </div>
              </div>
            </div>
          </SectionCard>

          <SectionCard title="Detail Permintaan" icon={CalendarDays}>
            <div className="space-y-2">
              <InfoRow label="Keperluan" value={row.purpose} />
              <InfoRow label="Tanda tangan" value={row.needSignature} />
              <InfoRow label="Delivery" value={row.delivery} />
              <InfoRow label="Target Selesai" value={row.dueDate} />
              <InfoRow label="Tanggal Request" value={row.createdAt} />
            </div>
          </SectionCard>

          {/* === KETERANGAN DOKUMEN === */}
          <SectionCard title="Keterangan Dokumen" icon={Clock}>
            <div className="space-y-2">
              {row.docType === 'Slip Gaji' && (
                <>
                  <InfoRow label="Periode" value={`${row.payrollMonth}/${row.payrollYear}`} />
                  <InfoRow label="Catatan" value={row.payrollNotes} />
                </>
              )}
              {row.docType === 'SK Kerja' && (
                <>
                  <InfoRow label="Ditujukan kepada" value={row.addressedTo} />
                  <InfoRow label="Bahasa" value={row.language} />
                </>
              )}
              {row.docType === 'Surat Pengalaman' && (
                <>
                  <InfoRow label="Posisi/Jabatan" value={row.positionTitle} />
                  <InfoRow label="Periode" value={`${row.periodStart} – ${row.periodEnd}`} />
                  <InfoRow label="Bahasa" value={row.language} />
                </>
              )}
              {row.docType === 'Surat Keterangan' && (
                <>
                  <InfoRow
                    label="Jenis"
                    value={`${row.statementType}${row.customTitle ? ` (${row.customTitle})` : ''}`}
                  />
                  <InfoRow label="Ditujukan kepada" value={row.addressedTo} />
                  <InfoRow label="Bahasa" value={row.language} />
                </>
              )}
            </div>
          </SectionCard>
        </div>
      </div>

      {/* === LOG / TIMELINE === */}
      {!!row.logs?.length && (
        <div className="overflow-hidden rounded-2xl border bg-white/70 p-4 shadow-sm ring-1 ring-black/5 md:p-6">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold">
            <span className="grid size-7 place-items-center rounded-md bg-slate-900 text-white">
              <CheckCircle2 className="size-4" />
            </span>
            Aktivitas
          </div>
          <ol className="relative ml-4 space-y-3 border-l-2 border-dashed border-slate-200 pl-4">
            {row.logs.map((l, i) => (
              <li key={i} className="group">
                <span className="absolute -left-[11px] mt-1 grid size-5 place-items-center rounded-full bg-white ring-2 ring-slate-200">
                  <span className="size-2 rounded-full bg-slate-400 group-hover:bg-slate-700" />
                </span>
                <div className="rounded-lg border bg-white/60 px-3 py-2 text-sm shadow-sm ring-1 ring-black/5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[12px] text-slate-600">{l.at}</span>
                    <span className="font-medium">{l.by}</span>
                    <span>• {l.action}</span>
                    {l.note && <span className="text-slate-600">• {l.note}</span>}
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
