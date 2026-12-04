'use client';

import Link from 'next/link';
import Image from 'next/image';
import React from 'react';
import { useParams } from 'next/navigation';
import { ArrowLeft, Printer, Download, LinkIcon } from 'lucide-react';

import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

import { findST, buildSTFromApproval } from '@/lib/mock/surat-tugas';
import { approvals } from '@/lib/mock/dinas';

/* ------------ helpers ------------ */
const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === 'true';

const fmtID = (d: string) =>
  new Date(d).toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

function StatusBadge({ s }: { s: 'ISSUED' | 'CANCELLED' }) {
  if (s === 'ISSUED')
    return (
      <Badge variant="blue" className="rounded-full">
        Issued
      </Badge>
    );
  return <Badge className="rounded-full bg-gray-200 text-gray-800">Cancelled</Badge>;
}

/* logos (pakai width/height agar aman untuk next/image) */
const LOGOS = {
  mark: { src: '/branding/jkerp-mark.png', w: 150, h: 56, alt: 'JKerp' },
  jkerp: { src: '/branding/jkerp-logo.png', w: 170, h: 52, alt: 'JKerp' },
  ic: { src: '/branding/jkerp-mark.png', w: 80, h: 64, alt: 'Perusahaan Demo' },
};

/* ---- tipe minimal untuk approver & template ---- */
type STApprover = {
  id: string;
  name: string;
  role?: string;
  at: string; // ISO date
  note?: string;
};

type TemplateKey = 'grid' | 'letter';

/* ---------------- page ---------------- */
export default function STDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [tpl, setTpl] = React.useState<TemplateKey>('grid');

  let data = findST(String(id));
  if (!data && USE_MOCK) {
    const anyApproved = approvals.find((a) => a.status === 'approved');
    if (anyApproved) data = buildSTFromApproval(anyApproved, 9999);
  }

  if (!data) {
    return (
      <div className="space-y-4">
        <Link href="/karyawan/dinas/surat-tugas">
          <Button size="small" variant="outline" className="gap-1">
            <ArrowLeft className="h-4 w-4" /> Kembali
          </Button>
        </Link>
        <Card>
          <CardContent className="p-6">Data tidak ditemukan.</CardContent>
        </Card>
      </div>
    );
  }

  const handlePrint = () => window.print();

  /* isi lembar PIC: tepat 3 baris */
  const checkpoints = [...data.checkpoints];
  while (checkpoints.length < 3)
    checkpoints.push({
      from: '',
      departDate: '',
      to: '',
      arriveDate: '',
      picName: '',
    });

  return (
    <div className="space-y-4">
      {/* Header app (hidden saat print) */}
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Link href="/karyawan/dinas/surat-tugas">
          <Button size="small" variant="outline" className="gap-1">
            <ArrowLeft className="h-4 w-4" /> Kembali
          </Button>
        </Link>

        <div className="ml-auto flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto">
          <StatusBadge s={data.status} />
          <div className="inline-flex gap-1.5 rounded-lg border bg-white p-0.5">
            <Button
              size="small"
              variant={tpl === 'grid' ? 'black' : 'outline'}
              onClick={() => setTpl('grid')}
            >
              Grid
            </Button>
            <Button
              size="small"
              variant={tpl === 'letter' ? 'black' : 'outline'}
              onClick={() => setTpl('letter')}
            >
              Surat Resmi
            </Button>
          </div>
          <Button onClick={handlePrint} variant="outline" className="gap-1">
            <Printer className="h-4 w-4" /> Print / PDF
          </Button>
          <Button onClick={() => window.open(data.pdfUrl || '#', '_blank')} className="gap-1">
            <Download className="h-4 w-4" /> Unduh PDF
          </Button>
          <Button
            variant="outline"
            className="gap-1"
            onClick={() => navigator.clipboard.writeText(location.href)}
          >
            <LinkIcon className="h-4 w-4" /> Salin Link
          </Button>
        </div>
      </div>

      {/* Dokumen / “kertas” */}
      <Card className="shadow-sm print:shadow-none">
        <CardHeader className="px-5 py-4 print:hidden">
          <h2 className="text-lg font-semibold">Surat Tugas #{data.id}</h2>
          <p className="text-sm text-gray-500">
            Diterbitkan {fmtID(data.issuedAt)} oleh{' '}
            <span className="font-medium text-gray-700">{data.issuer.name}</span>
            {' • '}
            PD:{' '}
            <Link
              href={`/karyawan/dinas/persetujuan/${data.pdId}`}
              className="text-blue-600 hover:underline"
            >
              {data.pdId}
            </Link>
          </p>
        </CardHeader>

        <CardContent className="p-0">
          {tpl === 'grid' ? (
            <GridTemplate data={data} checkpoints={checkpoints} logos={LOGOS} />
          ) : (
            <LetterTemplate data={data} logos={LOGOS} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}

/* ============== TEMPLATE 1: GRID / INVOICE (FORM) ================= */
function GridTemplate({
  data,
  checkpoints,
  logos,
}: {
  data: any;
  checkpoints: any[];
  logos: typeof LOGOS;
}) {
  const fmt = (d: string) =>
    new Date(d).toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

  return (
    <div className="mx-auto my-0 w-full max-w-[794px] bg-white p-8 print:w-[190mm] print:p-6">
      {/* Kop: 3 logo terpisah */}
      <div className="flex items-center justify-between">
        <Image
          src={logos.mark.src}
          width={logos.mark.w}
          height={logos.mark.h}
          alt={logos.mark.alt}
          priority
        />
        <Image
          src={logos.jkerp.src}
          width={logos.jkerp.w}
          height={logos.jkerp.h}
          alt={logos.jkerp.alt}
        />
        <Image src={logos.ic.src} width={logos.ic.w} height={logos.ic.h} alt={logos.ic.alt} />
      </div>

      {/* Judul di tengah */}
      <div className="mt-3 text-center">
        <div className="text-[26px] font-extrabold tracking-wide">SURAT TUGAS</div>
        <div className="text-xs text-gray-600">No: {data.id}</div>
      </div>

      <hr className="my-4 border-gray-200" />

      {/* Alamat perusahaan kecil */}
      {data.addressLine ? (
        <div className="mb-4 text-center text-[10px] text-gray-500">{data.addressLine}</div>
      ) : null}

      {/* “Yang bertanda tangan …” + “Menugaskan kepada …” */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Penandatangan (dengan area tanda tangan) */}
        <div className="no-break rounded-lg border p-4">
          <div className="mb-2 font-semibold">Yang bertanda tangan di bawah ini</div>
          <div className="space-y-1 text-sm">
            <div className="flex">
              <div className="w-32 text-gray-600">Nama</div>
              <div className="font-medium">{data.assigner.name}</div>
            </div>
            <div className="flex">
              <div className="w-32 text-gray-600">Divisi</div>
              <div className="font-medium">{data.assigner.division}</div>
            </div>
            <div className="flex">
              <div className="w-32 text-gray-600">Jabatan</div>
              <div className="font-medium">{data.assigner.title}</div>
            </div>
            <div className="flex">
              <div className="w-32 text-gray-600">Business Unit</div>
              <div className="font-medium">{data.assigner.businessUnit || '—'}</div>
            </div>
          </div>

          {/* Tanda tangan penandatangan */}
          {(data.assigner as any)?.signatureUrl ? (
            <div className="mt-6 text-center">
              <Image
                src={(data.assigner as any).signatureUrl}
                alt={`Tanda tangan ${data.assigner.name}`}
                width={240}
                height={80}
                className="mx-auto h-20 w-auto object-contain"
              />
              <div className="mt-1 text-xs text-gray-600">Tanda tangan</div>
            </div>
          ) : (
            <div className="mt-6">
              <div className="mx-auto w-[240px] border-t border-dashed pt-4 text-center text-xs text-gray-600">
                Tanda tangan
              </div>
            </div>
          )}
        </div>

        {/* Menugaskan kepada */}
        <div className="no-break rounded-lg border p-4">
          <div className="mb-2 font-semibold">Menugaskan kepada</div>
          <table className="w-full border-collapse text-sm">
            <thead className="bg-gray-50">
              <tr className="text-left text-gray-600">
                <th className="px-3 py-2">Nama</th>
                <th className="px-3 py-2">NIP</th>
                <th className="px-3 py-2">Jabatan</th>
                <th className="px-3 py-2">Business Unit</th>
              </tr>
            </thead>
            <tbody>
              {data.assignees.map((p: any, i: number) => (
                <tr key={i} className="border-t">
                  <td className="px-3 py-2 font-medium">{p.name}</td>
                  <td className="px-3 py-2">{p.nip || '—'}</td>
                  <td className="px-3 py-2">{p.position || '—'}</td>
                  <td className="px-3 py-2">{p.department || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Rincian tugas/tujuan */}
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="rounded-lg border p-4">
          <div className="text-sm text-gray-600">Tugas dalam rangka</div>
          <div className="mt-1 font-medium">{data.trip.purpose}</div>
        </div>
        <div className="rounded-lg border p-4">
          <div className="text-sm text-gray-600">Hari/Tanggal</div>
          <div className="mt-1 font-medium">
            {fmt(data.trip.startDate)} — {fmt(data.trip.endDate)}
          </div>
        </div>
        <div className="rounded-lg border p-4">
          <div className="text-sm text-gray-600">Pukul</div>
          <div className="mt-1 font-medium">{data.trip.dayTime || '—'}</div>
        </div>
        <div className="rounded-lg border p-4">
          <div className="text-sm text-gray-600">Tempat</div>
          <div className="mt-1 font-medium">{data.trip.place || '—'}</div>
        </div>
        <div className="rounded-lg border p-4">
          <div className="text-sm text-gray-600">Pengajuan Dana</div>
          <div className="mt-1 font-medium">
            {data.funding?.requested ? 'Ya' : 'Tidak'}
            {data.funding?.notes ? ` • ${data.funding.notes}` : ''}
          </div>
        </div>
        <div className="rounded-lg border p-4">
          <div className="text-sm text-gray-600">Pengajuan Kendaraan</div>
          <div className="mt-1 font-medium">
            {data.vehicleRequest?.requested ? 'Ya' : 'Tidak'}
            {data.vehicleRequest?.type ? ` • ${data.vehicleRequest.type}` : ''}
            {data.vehicleRequest?.plate ? ` (${data.vehicleRequest.plate})` : ''}
          </div>
        </div>
        <div className="rounded-lg border p-4 md:col-span-2">
          <div className="text-sm text-gray-600">Operasional</div>
          <div className="mt-1">
            {data.operationalNote || <span className="text-gray-500">—</span>}
          </div>
        </div>
      </div>

      {/* Disetujui/Diketahui oleh (auto-center bila ganjil) */}
      <ApproverCards items={data.approvedBy as STApprover[]} />

      {/* Lembar PIC (halaman 2 form) */}
      <div className="mt-8 rounded-lg border p-4 print:break-inside-avoid">
        <div className="mb-2 font-semibold">Di tempat tujuan oleh PIC</div>

        <div className="grid gap-4">
          {checkpoints.map((c, i) => (
            <div
              key={i}
              className="grid auto-rows-fr grid-cols-1 gap-3 sm:grid-cols-2 print:break-inside-avoid"
            >
              {/* Berangkat */}
              <div className="flex flex-col rounded-md border">
                <div className="grid grid-cols-[120px_1fr] items-center border-b px-3 py-2 text-sm">
                  <div className="text-gray-600">Berangkat dari</div>
                  <div className="font-medium">{c.from || '—'}</div>
                </div>
                <div className="grid grid-cols-[120px_1fr] items-center px-3 py-2 text-sm">
                  <div className="text-gray-600">Tanggal</div>
                  <div className="font-medium">{c.departDate ? fmt(c.departDate) : '—'}</div>
                </div>
                <div className="mt-auto border-t px-3 py-6 text-center text-xs text-gray-500">
                  Tanda tangan PIC & cap instansi
                </div>
              </div>

              {/* Tiba */}
              <div className="flex flex-col rounded-md border">
                <div className="grid grid-cols-[120px_1fr] items-center border-b px-3 py-2 text-sm">
                  <div className="text-gray-600">Tiba di</div>
                  <div className="font-medium">{c.to || '—'}</div>
                </div>
                <div className="grid grid-cols-[120px_1fr] items-center px-3 py-2 text-sm">
                  <div className="text-gray-600">Tanggal</div>
                  <div className="font-medium">{c.arriveDate ? fmt(c.arriveDate) : '—'}</div>
                </div>
                <div className="mt-auto border-t px-3 py-6 text-center text-xs text-gray-500">
                  Tanda tangan PIC & cap instansi
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Laporan perjalanan */}
      <div className="mt-6 rounded-lg border p-4 print:break-inside-avoid">
        <div className="mb-2 font-semibold">Laporan Perjalanan Dinas</div>
        {data.report?.summary || data.report?.items?.length ? (
          <div className="space-y-2 text-sm">
            {data.report.summary ? <p>{data.report.summary}</p> : null}
            {data.report.items?.length ? (
              <ul className="list-inside list-disc">
                {data.report.items.map((it: string, idx: number) => (
                  <li key={idx}>{it}</li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : (
          <div className="space-y-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-5 border-b border-dotted" />
            ))}
          </div>
        )}
      </div>

      {/* Footer kecil */}
      <div className="mt-8 text-center text-[10px] text-gray-500">
        Dokumen ini sah tanpa tanda tangan basah bila dicetak dari sistem.
      </div>
    </div>
  );
}

/* ---------- subcomponent: ApproverCards (auto-center kalau ganjil) ---------- */
function ApproverCards({ items }: { items: STApprover[] }) {
  return (
    <section className="mt-6 print:break-inside-avoid">
      <div className="mb-2 font-semibold">Disetujui/Diketahui oleh</div>

      {/* 2 kolom di md ke atas; 1 kolom di mobile */}
      <div className="grid gap-4 md:grid-cols-2">
        {items.map((appr, i) => {
          const isLastOdd = items.length % 2 === 1 && i === items.length - 1;
          return (
            <div
              key={`${appr.id}-${appr.at}-${i}`}
              className={[
                'rounded-md border p-3',
                isLastOdd
                  ? 'md:col-start-1 md:col-end-3 md:w-full md:max-w-[860px] md:justify-self-center print:col-span-2 print:w-full print:max-w-none'
                  : '',
              ].join(' ')}
            >
              <div className="text-sm text-gray-600">{appr.role || 'Approver'}</div>

              {/* area tanda tangan (dummy) */}
              <div className="mt-6 h-12 rounded bg-gray-100" aria-hidden />

              <div className="mt-2 text-sm">
                <div className="font-medium">{appr.name}</div>
                <div className="text-gray-600">Tanggal: {fmtID(appr.at)}</div>
                {appr.note ? <div className="mt-1 text-gray-700">Catatan: {appr.note}</div> : null}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/* ============== TEMPLATE 2: SURAT RESMI (NARATIF) ================= */
function LetterTemplate({ data, logos }: { data: any; logos: typeof LOGOS }) {
  const fmtLong = (d: string) =>
    new Date(d).toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });

  return (
    <div className="mx-auto my-0 w-full max-w-[794px] bg-white p-10 print:w-[190mm] print:p-8">
      {/* KOP */}
      <div className="flex items-center justify-between">
        <Image src={logos.mark.src} width={logos.mark.w} height={logos.mark.h} alt="JKerp" />
        <Image src={logos.jkerp.src} width={logos.jkerp.w} height={logos.jkerp.h} alt="JKerp" />
        <Image src={logos.ic.src} width={logos.ic.w} height={logos.ic.h} alt="IC" />
      </div>

      <div className="mt-4 text-center">
        <div className="text-[26px] font-extrabold tracking-wide">SURAT TUGAS</div>
        <div className="text-xs text-gray-600">No: {data.id}</div>
      </div>

      {data.addressLine ? (
        <div className="mt-2 text-center text-[10px] text-gray-500">{data.addressLine}</div>
      ) : null}

      <hr className="my-5 border-gray-200" />

      <p className="text-sm leading-7 text-gray-800">Yang bertanda tangan di bawah ini:</p>
      <div className="mt-1 rounded-lg border p-4 text-sm">
        <div className="grid gap-1 sm:grid-cols-[120px_1fr]">
          <div className="text-gray-600">Nama</div>
          <div className="font-medium">{data.assigner.name}</div>
          <div className="text-gray-600">Jabatan</div>
          <div className="font-medium">{data.assigner.title}</div>
          <div className="text-gray-600">Divisi</div>
          <div className="font-medium">{data.assigner.division}</div>
          <div className="text-gray-600">Business Unit</div>
          <div className="font-medium">{data.assigner.businessUnit || '—'}</div>
        </div>
      </div>

      <p className="mt-4 text-sm leading-7 text-gray-800">Dengan ini menugaskan kepada:</p>
      <div className="rounded-lg border p-4">
        <table className="w-full border-collapse text-sm">
          <thead className="bg-gray-50">
            <tr className="text-left text-gray-600">
              <th className="px-3 py-2">Nama</th>
              <th className="px-3 py-2">NIP</th>
              <th className="px-3 py-2">Jabatan</th>
              <th className="px-3 py-2">Business Unit</th>
            </tr>
          </thead>
          <tbody>
            {data.assignees.map((p: any, i: number) => (
              <tr key={i} className="border-t">
                <td className="px-3 py-2 font-medium">{p.name}</td>
                <td className="px-3 py-2">{p.nip || '—'}</td>
                <td className="px-3 py-2">{p.position || '—'}</td>
                <td className="px-3 py-2">{p.department || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg border p-3">
          <div className="text-xs text-gray-600">Tugas dalam rangka</div>
          <div className="font-medium">{data.trip.purpose}</div>
        </div>
        <div className="rounded-lg border p-3">
          <div className="text-xs text-gray-600">Hari/Tanggal</div>
          <div className="font-medium">
            {fmtLong(data.trip.startDate)} — {fmtLong(data.trip.endDate)}
          </div>
        </div>
        <div className="rounded-lg border p-3">
          <div className="text-xs text-gray-600">Pukul</div>
          <div className="font-medium">{data.trip.dayTime || '—'}</div>
        </div>
        <div className="rounded-lg border p-3">
          <div className="text-xs text-gray-600">Tempat</div>
          <div className="font-medium">{data.trip.place || '—'}</div>
        </div>
      </div>

      <p className="mt-4 text-sm leading-7 text-gray-800">
        Demikian Surat Tugas ini dibuat untuk dilaksanakan sebagaimana mestinya. Segala biaya yang
        timbul sesuai ketentuan perusahaan.
      </p>

      {/* Tanda tangan di kanan */}
      <div className="mt-8 grid grid-cols-2 items-start">
        <div />
        <div className="justify-self-end text-center">
          <div className="text-sm text-gray-700">Jakarta, {fmtLong(data.issuedAt)}</div>
          <div className="text-sm text-gray-700">Yang bertanda tangan,</div>

          {(data.assigner as any)?.signatureUrl ? (
            <Image
              src={(data.assigner as any).signatureUrl}
              alt={`Tanda tangan ${data.assigner.name}`}
              width={220}
              height={80}
              className="mx-auto my-6 h-20 w-auto object-contain"
            />
          ) : (
            <div className="mx-auto my-6 h-16 w-[240px] rounded bg-gray-100" />
          )}

          <div className="font-semibold">{data.assigner.name}</div>
          <div className="text-sm text-gray-600">{data.assigner.title}</div>
        </div>
      </div>

      <div className="mt-10 text-[11px] text-gray-500">
        * Lembar PIC & Laporan Perjalanan dapat dicetak dengan template Grid.
      </div>
    </div>
  );
}
