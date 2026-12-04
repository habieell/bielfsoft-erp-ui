'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { ArrowLeft, Download, NotebookPen, CalendarDays, Sparkles, Info } from 'lucide-react';
import { PDFDownloadLink } from '@react-pdf/renderer';

import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import PageHeading from '@/layout/page-heading';

import LeavePdfDraft from '@/components/print-out/attendance/leave/LeavePdfDraft';
import AddCutiForm from './AddCutiForm';
import FormCetakCuti, { type CutiPrintData } from './FormCetakCuti';

import { useAddCuti } from '../hooks/useAddCuti';
import { useGetMe } from '@/api/employee';
import { useLeaveTypes } from '@/api/leave';

/* helpers */
function toText(val: any): string {
  if (val == null) return '—';
  if (typeof val === 'string' || typeof val === 'number') return String(val);
  if (typeof val === 'object') {
    if (typeof (val as any).name === 'string') return (val as any).name as string;
    if (typeof (val as any).full_name === 'string') return (val as any).full_name as string;
  }
  return String(val ?? '—');
}

function resolveFullName(u: any): string {
  const byParts = [u?.first_name, u?.last_name].filter(Boolean).join(' ').trim();
  return (
    byParts ||
    u?.full_name ||
    u?.name ||
    u?.contact?.full_name ||
    u?.contact?.name ||
    u?.email ||
    u?.nip ||
    '—'
  );
}

function resolvePosition(u: any) {
  return toText(u?.position || u?.job_title || u?.jobTitle || u?.jabatan);
}
function resolveDivision(u: any) {
  return toText(u?.division || u?.department || u?.dept || u?.bagian);
}
function resolveBusinessUnit(u: any) {
  return toText(u?.business_unit || u?.businessUnit || u?.company || u?.org || u?.perusahaan);
}

function pad2(n: number) {
  return String(n).padStart(2, '0');
}
function toID(iso?: string | null) {
  if (!iso) return '';
  const [y, m, d] = String(iso).split('-').map(Number);
  if (!y || !m || !d) return '';
  return `${pad2(d)}/${pad2(m)}/${y}`;
}
function todayID() {
  const d = new Date();
  return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
}
function uniqSortISO(list: string[]) {
  return Array.from(new Set((list || []).filter(Boolean))).sort();
}

function KV({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <div className="text-[11px] font-semibold text-black/50">{label}</div>
      <div className="mt-1 truncate text-sm font-semibold text-black" title={value}>
        {value || '—'}
      </div>
    </div>
  );
}

function MobileLeavePreview({
  profile,
  data,
}: {
  profile: { name: string; division: string; position: string; businessUnit: string };
  data: CutiPrintData & { datesLabel?: string };
}) {
  return (
    <div className="space-y-3">
      <div className="rounded-3xl border border-black/10 bg-white p-4 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] font-semibold text-black/50">Pemohon</div>
            <div className="mt-1 truncate text-[16px] font-semibold text-black">{profile.name}</div>
            <div className="mt-1 truncate text-[12px] font-medium text-black/60">
              {[profile.position, profile.division].filter((x) => x && x !== '—').join(' • ') ||
                '—'}
            </div>
            <div className="mt-1 truncate text-[12px] font-medium text-black/60">
              {profile.businessUnit || '—'}
            </div>
          </div>

          <span className="inline-flex items-center rounded-full border border-black/10 bg-black/[0.03] px-2.5 py-1 text-[11px] font-semibold text-black/80">
            {data.jenis || data.typeName || 'Cuti'}
          </span>
        </div>
      </div>

      <div className="rounded-3xl border border-black/10 bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <div className="text-[12px] font-semibold text-black/60">Detail Cuti</div>
          <span className="text-[11px] font-semibold text-black/40">{data.printedDate || ''}</span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <KV
            label="Rentang"
            value={[data.startDate, data.endDate].filter(Boolean).join(' — ') || '—'}
          />
          <KV label="Total Hari" value={String(data.totalDays ?? data.days ?? '—')} />
        </div>

        <div className="mt-3">
          <div className="text-[11px] font-semibold text-black/50">Tanggal Dipilih</div>
          <div className="mt-1 rounded-2xl border border-black/10 bg-black/[0.03] p-3 text-sm font-medium break-words whitespace-pre-wrap text-black/80">
            {data.datesLabel || '—'}
          </div>
        </div>

        <div className="mt-3">
          <div className="text-[11px] font-semibold text-black/50">Keterangan</div>
          <div className="mt-1 rounded-2xl border border-black/10 bg-black/[0.03] p-3 text-sm font-medium break-words whitespace-pre-wrap text-black/80">
            {data.reason || '—'}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-black/10 bg-black/[0.03] p-3 text-[12px] font-medium text-black/70">
        Preview mobile ini ringkas. Form cetak lengkap tersedia di desktop.
      </div>
    </div>
  );
}

export default function AddCutiPage() {
  const { me } = useGetMe(true);

  const profile = useMemo(
    () => ({
      name: resolveFullName(me),
      division: resolveDivision(me),
      position: resolvePosition(me),
      businessUnit: resolveBusinessUnit(me),
    }),
    [me]
  );

  const {
    jenis,
    dates,
    keterangan,
    lampiran,
    submitting,
    totalHari,
    canSubmit,
    setJenis,
    setDates,
    setKeterangan,
    setLampiran,
    onSubmit,
  } = useAddCuti();

  const { types: leaveTypes, typesLoading } = useLeaveTypes();

  // ✅ penting buat ngurangin lag: jangan rebuild PDF doc tiap rerender
  const pdfDoc = useMemo(() => <LeavePdfDraft user={me ?? undefined} />, [me]);

  const preview = useMemo(() => {
    const picked = uniqSortISO(dates);
    const first = picked[0] || '';
    const last = picked[picked.length - 1] || '';
    const jenisName = leaveTypes.find((t) => t.code === jenis)?.name || (jenis as any);

    const datesLabel = picked.length ? picked.map((d) => `• ${toID(d)}`).join('\n') : '';

    const data: CutiPrintData & { datesLabel?: string } = {
      startDate: first ? toID(first) : '',
      endDate: last ? toID(last) : '',
      days: totalHari,
      totalDays: totalHari,
      reason: keterangan || '',
      typeName: jenisName,
      leaveId: undefined,
      managerApproved: false,
      managerName: undefined,
      hrApproved: false,
      hrName: undefined,
      jenis: jenisName,
      printedDate: todayID(),
      datesLabel,
    };

    return data;
  }, [dates, jenis, keterangan, totalHari, leaveTypes]);

  return (
    <div className="space-y-4 pb-24">
      <PageHeading
        heading="Ajukan Cuti"
        description="Pilih tanggal cuti (bisa lebih dari satu dan selang-seling), lalu kirim pengajuan."
      />

      {/* Toolbar */}
      <div className="bg-background/80 z-10 -mt-1 flex flex-col gap-2 pt-2 pb-2 backdrop-blur sm:flex-row sm:items-center sm:justify-end md:sticky md:top-14 md:mt-0 md:pt-0 md:pb-0">
        <div className="grid grid-cols-2 gap-2 sm:flex sm:w-auto sm:gap-2">
          <Button asChild variant="outline-general" className="h-10 w-full sm:w-auto">
            <Link href="/absensi/cuti">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Kembali
            </Link>
          </Button>

          <Button
            variant="black"
            onClick={() => window.open(`/leave/draft`)}
            className="hidden h-10 w-full sm:flex sm:w-auto"
          >
            <NotebookPen className="mr-2 h-4 w-4" />
            Lihat Draft
          </Button>
        </div>

        <PDFDownloadLink
          document={pdfDoc}
          fileName={`Draft-Cuti-${me?.nip}-${me?.first_name}${me?.last_name ? '-' + me.last_name : ''}.pdf`}
        >
          <Button variant="outline-general" className="h-10 w-full sm:w-auto">
            <Download className="mr-2 h-4 w-4" />
            Download Draft
          </Button>
        </PDFDownloadLink>
      </div>

      {/* Card utama */}
      <Card className="rounded-3xl border border-black/10 bg-white p-4 shadow-sm md:p-5">
        {/* Profil */}
        <div className="mb-4 grid gap-3 sm:grid-cols-2">
          {[
            { k: 'Nama', v: profile.name },
            { k: 'Divisi', v: profile.division },
            { k: 'Jabatan', v: profile.position },
            { k: 'Business Units', v: profile.businessUnit },
          ].map((x) => (
            <div key={x.k} className="min-w-0">
              <div className="mb-1 text-xs font-semibold text-black/50">{x.k}</div>
              <div className="truncate rounded-2xl border border-black/10 bg-white px-3 py-2 text-sm font-semibold text-black shadow-sm">
                {x.v || '—'}
              </div>
            </div>
          ))}
        </div>

        {/* Hint */}
        <div className="mb-4 flex items-start gap-2 rounded-2xl border border-black/10 bg-black/[0.03] px-3 py-2">
          <Info className="mt-0.5 h-4 w-4 text-black/50" />
          <p className="text-[11px] leading-relaxed font-medium text-black/70">
            Klik tanggal di kalender untuk memilih cuti. Bisa pilih beberapa tanggal sekaligus
            (selang-seling).
          </p>
        </div>

        <AddCutiForm
          jenis={jenis}
          dates={dates}
          keterangan={keterangan}
          lampiran={lampiran}
          submitting={submitting}
          totalHari={totalHari}
          canSubmit={canSubmit && !typesLoading}
          leaveTypes={leaveTypes}
          leaveTypesLoading={typesLoading}
          onSubmit={onSubmit}
          onChangeJenis={setJenis}
          onChangeDates={setDates}
          onChangeKeterangan={setKeterangan}
          onChangeLampiran={setLampiran}
        />

        <div className="mt-4 flex items-center gap-2 text-[11px] font-semibold text-black/50">
          <Sparkles className="h-3.5 w-3.5" />
          <span>
            {typesLoading
              ? 'Memuat master jenis cuti…'
              : 'Pilih tanggal dengan benar sebelum kirim.'}
          </span>
        </div>
      </Card>

      {/* Preview */}
      <div className="space-y-2" data-hide-on-print>
        <div className="flex items-center gap-2 text-sm font-semibold text-black">
          <CalendarDays className="h-4 w-4" />
          Pratinjau
        </div>

        <div className="md:hidden">
          <MobileLeavePreview profile={profile} data={preview} />
        </div>

        <div className="hidden md:block">
          <div className="mb-2 text-xs font-semibold text-black/50">
            Pratinjau Formulir (untuk cetak)
          </div>
          <FormCetakCuti profile={profile} data={preview as any} />
        </div>
      </div>

      <style jsx global>{`
        @media print {
          header,
          nav,
          [data-hide-on-print] {
            display: none !important;
          }
          #print-area {
            width: 210mm;
            min-height: 297mm;
            padding: 18mm;
            page-break-inside: avoid;
          }
        }
      `}</style>
    </div>
  );
}
