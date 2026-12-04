// ui-hris/src/features/absensi/pages/izin/components/add/AddIzinPage.tsx
'use client';

import React, { useEffect, useMemo, useState, useCallback, useDeferredValue } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Download, NotebookPen, Sparkles } from 'lucide-react';
import { PDFDownloadLink } from '@react-pdf/renderer';

import PageHeading from '@/layout/page-heading';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

import PermitPdfDraft from '@/components/print-out/attendance/permit/PermitPdfDraft';
import AddIzinForm, { type AddIzinFormValues } from './AddIzinForm';
import FormCetakIzin from './FormCetakIzin';
import { useAddIzin } from '../../hooks/useAddIzin';
import { useGetMe } from '@/api/employee';

/* ───────────────── helpers untuk render profiling ───────────────── */

function toText(val: any): string {
  if (val == null) return '—';
  if (typeof val === 'string' || typeof val === 'number') return String(val);
  if (typeof val === 'object') {
    if (typeof val.name === 'string') return val.name as string;
    if (typeof val.full_name === 'string') return val.full_name as string;
    if (typeof val.label === 'string') return val.label as string;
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

/* ───────────────── debounce helper ───────────────── */

function useDebouncedValue<T>(value: T, delay = 350) {
  const [debounced, setDebounced] = useState<T>(value);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);

  return debounced;
}

/* ───────────────── Mobile Preview (premium) ───────────────── */

function isEmpty(v: any) {
  return v == null || v === '' || v === '—';
}

function asText(v: any): string {
  if (v == null || v === '') return '—';
  if (typeof v === 'string' || typeof v === 'number') return String(v);
  if (typeof v === 'object') {
    if (typeof v.name === 'string') return v.name;
    if (typeof v.label === 'string') return v.label;
  }
  return String(v);
}

function pickFirst(...vals: any[]) {
  return vals.find((x) => x != null && x !== '');
}

function KVM({
  label,
  value,
  mono,
  multiline,
}: {
  label: string;
  value: string;
  mono?: boolean;
  multiline?: boolean;
}) {
  return (
    <div className="min-w-0">
      <div className="text-[11px] font-semibold text-black/50">{label}</div>
      <div
        className={[
          'mt-1 text-[14px] font-semibold text-black',
          mono ? 'font-mono tracking-tight' : '',
          multiline ? 'break-words whitespace-pre-wrap' : 'truncate',
        ].join(' ')}
        title={value}
      >
        {value}
      </div>
    </div>
  );
}

function Pill({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-full border border-black/10 bg-black/[0.03] px-3 py-1 text-[11px] font-semibold text-black/80">
      {children}
    </span>
  );
}

function MobilePermitPreview({
  profile,
  data,
}: {
  profile: { name: string; division: string; position: string; businessUnit: string };
  data: any;
}) {
  const jenisLabel = asText(
    pickFirst(
      data?.type_label,
      data?.type_info?.name,
      data?.type_info?.label,
      data?.type_info?.code,
      data?.type_code,
      data?.type
    )
  );

  const tanggal = asText(pickFirst(data?.tanggal, data?.date, data?.start_date, data?.permit_date));
  const sampai = asText(pickFirst(data?.tanggal_selesai, data?.end_date, data?.to_date));

  const jamMulai = asText(pickFirst(data?.start_time, data?.time_from, data?.from_time));
  const jamSelesai = asText(pickFirst(data?.end_time, data?.time_to, data?.to_time));

  const keterangan = asText(
    pickFirst(data?.keterangan, data?.reason, data?.notes, data?.description)
  );

  const lampiranObj = pickFirst(
    data?.lampiran,
    data?.attachment,
    data?.file,
    data?.lampiran?.file,
    data?.attachments?.[0]
  );

  const lampiranName =
    typeof lampiranObj?.name === 'string'
      ? lampiranObj.name
      : asText(pickFirst(data?.attachment_name, data?.attachment?.name, data?.file?.name));

  const hasLampiran = !isEmpty(lampiranName) && lampiranName !== '—';

  const headerLine =
    [profile.position, profile.division].filter((x) => x && x !== '—').join(' • ') || '—';

  return (
    <div className="min-w-0 space-y-3">
      <div className="min-w-0 rounded-2xl border border-black/10 bg-white p-4 shadow-[0_10px_30px_rgba(0,0,0,0.06)]">
        <div className="flex min-w-0 items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] font-semibold text-black/50">Pemohon</div>
            <div className="mt-1 truncate text-[16px] font-semibold text-black">{profile.name}</div>
            <div className="mt-1 truncate text-[12px] font-medium text-black/60">{headerLine}</div>
            <div className="mt-1 truncate text-[12px] font-medium text-black/60">
              {profile.businessUnit || '—'}
            </div>
          </div>

          <div className="shrink-0">
            <Pill>{jenisLabel}</Pill>
          </div>
        </div>
      </div>

      <div className="min-w-0 rounded-2xl border border-black/10 bg-white p-4 shadow-[0_10px_30px_rgba(0,0,0,0.06)]">
        <div className="mb-3 flex min-w-0 items-center justify-between">
          <div className="text-[12px] font-semibold text-black/60">Detail Izin</div>
          <span className="truncate text-[11px] font-semibold text-black/40">
            {tanggal !== '—' ? tanggal : ''}
          </span>
        </div>

        <div className="grid min-w-0 grid-cols-1 gap-3">
          <div className="grid min-w-0 grid-cols-2 gap-3">
            <KVM label="Tanggal" value={tanggal} mono />
            <KVM label="Sampai" value={sampai} mono />
          </div>

          <div className="grid min-w-0 grid-cols-2 gap-3">
            <KVM label="Jam Mulai" value={jamMulai} mono />
            <KVM label="Jam Selesai" value={jamSelesai} mono />
          </div>

          <KVM label="Keterangan" value={keterangan} multiline />
          <KVM label="Lampiran" value={hasLampiran ? lampiranName : 'Tidak ada'} />
        </div>
      </div>

      <div className="rounded-2xl border border-black/10 bg-black/[0.03] p-3 text-[12px] font-medium text-black/70">
        Preview mobile untuk cek cepat. Versi cetak lengkap tersedia di desktop.
      </div>
    </div>
  );
}

const MemoMobilePermitPreview = React.memo(MobilePermitPreview);

/* ───────────────── tiny components ───────────────── */

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <div className="text-muted-foreground mb-1 text-xs">{label}</div>
      <div className="min-w-0 rounded-2xl border border-black/10 bg-white px-3 py-2 text-sm font-medium text-black shadow-[0_10px_30px_rgba(0,0,0,0.04)]">
        <div className="truncate">{value}</div>
      </div>
    </div>
  );
}

const MemoFormCetak = React.memo(function MemoFormCetak({
  profile,
  data,
}: {
  profile: any;
  data: any;
}) {
  return <FormCetakIzin profile={profile} data={data} />;
});

/* ───────────────── page ───────────────── */

export default function AddIzinPage() {
  const router = useRouter();
  const { me } = useGetMe(true);

  const profile = useMemo(
    () => ({
      name: resolveFullName(me),
      division: resolveDivision(me),
      position: resolvePosition(me),
      businessUnit: resolveBusinessUnit(me),
      signatureUrl: '/branding/jkerp-mark.png',
    }),
    [me]
  );

  const { submitting, preview, onDraftChange, handleSubmit, permitTypes, permitTypesLoading } =
    useAddIzin();

  // debounce + defer preview rendering (lebih halus saat typing/paste)
  const debouncedPreview = useDebouncedValue(preview, 450);
  const deferredPreview = useDeferredValue(debouncedPreview);

  const draftDoc = useMemo(() => <PermitPdfDraft user={me ?? undefined} />, [me]);

  const onSubmitForm = useCallback((v: AddIzinFormValues) => handleSubmit(v), [handleSubmit]);

  const draftFilename = useMemo(() => {
    const nip = me?.nip || 'UNKNOWN';
    const fn = me?.first_name || 'User';
    const ln = me?.last_name ? '-' + me.last_name : '';
    return `Draft-Izin-${nip}-${fn}${ln}.pdf`;
  }, [me?.nip, me?.first_name, me?.last_name]);

  return (
    <div className="relative overflow-x-hidden pb-24">
      {/* subtle background */}
      <div className="pointer-events-none fixed inset-0 -z-10 bg-gradient-to-b from-black/[0.03] via-transparent to-transparent" />

      <div className="mx-auto max-w-4xl space-y-4 px-0 pt-4 sm:px-6">
        <PageHeading
          heading="Ajukan Izin"
          description="Isi formulir berikut untuk mengajukan izin."
        />

        {/* Sticky actions */}
        <div className="sticky top-14 z-30">
          <div className="rounded-2xl border border-black/5 bg-white/70 p-2 shadow-[0_10px_30px_rgba(0,0,0,0.04)] backdrop-blur">
            <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="hidden sm:block">
                <Button variant="outline-general" onClick={() => router.back()} className="h-10">
                  <ArrowLeft className="mr-2 h-4 w-4 shrink-0" />
                  <span className="truncate">Kembali</span>
                </Button>
              </div>

              <div className="w-full sm:w-auto">
                <div className="grid grid-cols-2 gap-2 sm:hidden">
                  <Button
                    variant="outline-general"
                    onClick={() => router.back()}
                    className="h-10 w-full"
                  >
                    <ArrowLeft className="mr-2 h-4 w-4 shrink-0" />
                    <span className="truncate">Kembali</span>
                  </Button>

                  <PDFDownloadLink document={draftDoc} fileName={draftFilename}>
                    {({ loading }) => (
                      <Button variant="black" className="h-10 w-full" disabled={loading}>
                        <Download className="mr-2 h-4 w-4 shrink-0" />
                        <span className="truncate">
                          {loading ? 'Menyiapkan…' : 'Download Draft'}
                        </span>
                      </Button>
                    )}
                  </PDFDownloadLink>
                </div>

                <div className="hidden items-center gap-2 sm:flex">
                  <Button asChild variant="black" className="h-10">
                    <a href="/permit/draft" target="_blank" rel="noopener noreferrer">
                      <NotebookPen className="mr-2 h-4 w-4 shrink-0" />
                      <span className="truncate">Lihat Draft</span>
                    </a>
                  </Button>

                  <PDFDownloadLink document={draftDoc} fileName={draftFilename}>
                    {({ loading }) => (
                      <Button variant="outline-general" className="h-10" disabled={loading}>
                        <Download className="mr-2 h-4 w-4 shrink-0" />
                        <span className="truncate">
                          {loading ? 'Menyiapkan…' : 'Download Draft'}
                        </span>
                      </Button>
                    )}
                  </PDFDownloadLink>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Form area */}
        <Card className="min-w-0 rounded-3xl border-black/10 bg-white p-3 shadow-[0_10px_30px_rgba(0,0,0,0.06)] sm:p-4 md:p-5">
          <div className="mb-4 flex min-w-0 items-center gap-2">
            <div className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl border border-black/10 bg-black/[0.03]">
              <Sparkles className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-black">Informasi Pemohon</div>
              <div className="text-xs text-black/50">Data otomatis dari profil login</div>
            </div>
          </div>

          <div className="mb-5 grid min-w-0 gap-3 sm:grid-cols-2">
            <Field label="Nama" value={profile.name} />
            <Field label="Divisi" value={profile.division} />
            <Field label="Jabatan" value={profile.position} />
            <Field label="Business Units" value={profile.businessUnit} />
          </div>

          <AddIzinForm
            permitTypes={permitTypes}
            permitTypesLoading={permitTypesLoading}
            onSubmit={onSubmitForm}
            submitting={submitting}
            submitLabel={submitting ? 'Mengirim…' : 'Kirim Pengajuan'}
            onDraftChange={onDraftChange}
          />
        </Card>

        {/* Preview */}
        <div className="min-w-0 space-y-2" data-hide-on-print>
          <div className="text-sm font-semibold text-black">Pratinjau</div>

          <div className="min-w-0 md:hidden">
            <MemoMobilePermitPreview profile={profile} data={deferredPreview} />
          </div>

          <div className="hidden min-w-0 md:block">
            <div className="text-muted-foreground mb-2 text-xs">
              Pratinjau Formulir (untuk cetak)
            </div>

            <Card className="min-w-0 rounded-3xl border-black/10 bg-white p-4 shadow-[0_10px_30px_rgba(0,0,0,0.06)]">
              <MemoFormCetak profile={profile} data={deferredPreview} />
            </Card>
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
    </div>
  );
}
