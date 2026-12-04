'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useMemo } from 'react';
import PageHeading from '@/layout/page-heading';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { TravelService, type TravelRequest } from '@/lib/dinas/travel-requests';
import { Edit3, Printer, ArrowLeft } from 'lucide-react';

/* ---------- helpers ---------- */
const IDR = (n: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(n);

const mapBadge: Record<TravelRequest['status'], any> = {
  approved: 'green',
  submitted: 'blue',
  draft: 'gray',
  rejected: 'red',
};

/* ------------------------------ page ------------------------------ */
export default function PengajuanDetailPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const rec = useMemo(() => TravelService.find(decodeURIComponent(id)), [id]);

  if (!rec) {
    return (
      <div className="mx-auto w-full max-w-[1700px] px-6 py-16">
        <PageHeading heading="Detail Pengajuan" />
        <div className="mt-8 rounded-2xl border bg-white p-8 text-center shadow-sm">
          <div className="text-lg font-semibold">Data tidak ditemukan</div>
          <div className="mt-2 text-gray-600">
            ID <span className="font-mono">{id}</span> tidak tersedia.
          </div>
          <div className="mt-6">
            <Button asChild variant="outline" onClick={() => router.back}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Kembali
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const totals = TravelService.totals(rec);

  return (
    <div className="mx-auto w-full max-w-[1700px] space-y-6 px-6 pb-16 print:max-w-[210mm] print:space-y-0 print:px-0">
      {/* Heading (hide saat print) */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between print:hidden">
        <h2 className="text-xl font-semibold sm:text-2xl">Detail Pengajuan — {rec.id}</h2>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => router.back()}>
            <ArrowLeft className="mr-2 h-4 w-4" /> Kembali
          </Button>
        </div>
      </div>

      {/* Ringkasan (only screen) */}
      <Card className="overflow-hidden rounded-2xl border shadow-sm print:hidden">
        <div className="grid gap-6 p-6 sm:grid-cols-4">
          <div>
            <div className="text-muted-foreground text-xs">Status</div>
            <Badge size="small" variant={mapBadge[rec.status]}>
              {rec.status}
            </Badge>
          </div>
          <div>
            <div className="text-muted-foreground text-xs">Pemohon</div>
            <div className="font-medium">{rec.employeeName}</div>
            <div className="text-sm text-gray-600">{rec.department}</div>
          </div>
          <div>
            <div className="text-muted-foreground text-xs">Kota & Tujuan</div>
            <div className="font-medium">{rec.city}</div>
            <div className="text-sm text-gray-600">{rec.purpose}</div>
          </div>
          <div>
            <div className="text-muted-foreground text-xs">Tanggal</div>
            <div className="font-medium">
              {new Date(rec.departDate).toLocaleDateString('id-ID', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              })}{' '}
              —{' '}
              {new Date(rec.returnDate).toLocaleDateString('id-ID', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              })}
            </div>
          </div>
        </div>
      </Card>

      {/* ================= INVOICE / LETTERHEAD ================= */}
      <Card className="print-flat print-sheet overflow-hidden rounded-2xl border shadow-sm print:shadow-none">
        <div className="p-4 sm:p-6">
          {/* Brand + actions */}
          <div className="mb-4 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 space-y-1">
              <div className="text-2xl font-extrabold tracking-wide">JKerp</div>
              <div className="text-sm text-gray-600">Perusahaan Demo</div>
              <div className="text-xs text-gray-500">
                Kantor Demo · support@example.invalid · Kontak belum dikonfigurasi
              </div>
            </div>

            {/* FIX: tombol stack di mobile, sejajar di sm+ */}
            <div className="mt-1 flex w-full flex-col gap-2 sm:mt-0 sm:w-auto sm:flex-row sm:items-center print:hidden">
              <Link
                href={`/karyawan/dinas/pengajuan/edit/${encodeURIComponent(rec.id)}`}
                className="w-full sm:w-auto"
              >
                <Button size="small" variant="outline" className="w-full gap-1 sm:w-auto">
                  <Edit3 className="h-4 w-4" />
                  Edit
                </Button>
              </Link>
              <Button
                size="small"
                variant="outline"
                className="w-full gap-1 sm:w-auto"
                onClick={() => window.print()}
              >
                <Printer className="h-4 w-4" />
                Cetak / PDF
              </Button>
            </div>
          </div>

          {/* Meta boxes */}
          <div className="mb-5 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border p-4">
              <div className="text-xs text-gray-500">Pengajuan</div>
              <div className="font-semibold">{rec.id}</div>
            </div>
            <div className="rounded-xl border p-4">
              <div className="text-xs text-gray-500">Pemohon</div>
              <div className="font-semibold">{rec.employeeName}</div>
              <div className="text-sm text-gray-600">{rec.department}</div>
            </div>
            <div className="rounded-xl border p-4">
              <div className="text-xs text-gray-500">Tanggal</div>
              <div className="font-semibold">
                {new Date(rec.returnDate).toLocaleDateString('id-ID', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                })}
              </div>
              <div className="text-xs text-gray-600">
                Periode:{' '}
                {new Date(rec.departDate).toLocaleDateString('id-ID', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                })}{' '}
                —{' '}
                {new Date(rec.returnDate).toLocaleDateString('id-ID', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                })}
              </div>
            </div>
          </div>

          {/* Items table */}
          <div className="-mx-4 overflow-x-auto sm:mx-0">
            <table className="print-table w-[720px] text-sm sm:w-full">
              <thead>
                <tr className="text-gray-600">
                  <th className="w-[140px] rounded-tl-xl border border-gray-200 bg-gray-50 px-4 py-2 text-left">
                    Tanggal
                  </th>
                  <th className="border border-gray-200 bg-gray-50 px-4 py-2 text-left">
                    Deskripsi
                  </th>
                  <th className="w-[120px] border border-gray-200 bg-gray-50 px-4 py-2 text-left">
                    Qty
                  </th>
                  <th className="w-[160px] border border-gray-200 bg-gray-50 px-4 py-2 text-right">
                    Harga
                  </th>
                  <th className="w-[170px] rounded-tr-xl border border-gray-200 bg-gray-50 px-4 py-2 text-right">
                    Nominal
                  </th>
                </tr>
              </thead>
              <tbody>
                {rec.estimate.items.map((it) => {
                  const qty = it.qty ?? 1;
                  const line = qty * (it.price ?? 0);
                  return (
                    <tr key={it.id}>
                      <td className="border border-gray-200 px-4 py-3 align-top">
                        {new Date(it.date).toLocaleDateString('id-ID', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </td>
                      <td className="border border-gray-200 px-4 py-3">
                        <div className="font-medium">{it.category}</div>
                        <div className="text-xs text-gray-600">{it.description || '—'}</div>
                      </td>
                      <td className="border border-gray-200 px-4 py-3 align-top">
                        {qty} {it.unit ?? ''}
                      </td>
                      <td className="border border-gray-200 px-4 py-3 text-right align-top tabular-nums">
                        {IDR(it.price ?? 0)}
                      </td>
                      <td className="border border-gray-200 px-4 py-3 text-right align-top tabular-nums">
                        {IDR(line)}
                      </td>
                    </tr>
                  );
                })}

                <tr>
                  <td className="border border-gray-200 px-4 py-2" colSpan={4}>
                    <div className="flex items-center justify-end text-gray-600">Subtotal</div>
                  </td>
                  <td className="border border-gray-200 px-4 py-2 text-right font-medium tabular-nums">
                    {IDR(totals.subtotal)}
                  </td>
                </tr>

                {(rec.estimate.advance ?? 0) > 0 && (
                  <tr>
                    <td className="border border-gray-200 px-4 py-2" colSpan={4}>
                      <div className="flex items-center justify-end text-gray-600">
                        Potongan / Advance
                      </div>
                    </td>
                    <td className="border border-gray-200 px-4 py-2 text-right tabular-nums">
                      −{IDR(rec.estimate.advance ?? 0)}
                    </td>
                  </tr>
                )}

                {(rec.estimate.tax ?? 0) > 0 && (
                  <tr>
                    <td className="border border-gray-200 px-4 py-2" colSpan={4}>
                      <div className="flex items-center justify-end text-gray-600">Pajak / Fee</div>
                    </td>
                    <td className="border border-gray-200 px-4 py-2 text-right tabular-nums">
                      +{IDR(rec.estimate.tax ?? 0)}
                    </td>
                  </tr>
                )}

                <tr>
                  <td className="rounded-bl-xl border border-gray-200 px-4 py-3" colSpan={4}>
                    <div className="flex items-center justify-end font-medium">Grand Total</div>
                  </td>
                  <td className="rounded-br-xl border border-gray-200 px-4 py-3 text-right font-semibold tabular-nums">
                    {IDR(totals.grandTotal)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Signature + Notes */}
          <div className="sig-section no-break keep-together keep-with-prev mt-8 print:mt-6">
            <div className="mb-3 text-sm font-semibold">Tanda Tangan</div>
            <div className="sig-grid grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <SigBox title="Pemohon" name={rec.employeeName} role={rec.department} />
              <SigBox title="Atasan" name="____________________" role="Supervisor / Manager" />
              <SigBox title="HC" name="____________________" role="HC" />
              <SigBox title="Finance" name="____________________" role="Finance" />
            </div>

            {rec.notes && (
              <div className="note-block no-break keep-with-prev mt-4 print:mt-3">
                <div className="text-xs font-semibold text-gray-500">CATATAN</div>
                <p className="mt-1 text-sm leading-relaxed text-gray-700">{rec.notes}</p>
              </div>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}

/* ---------------- Signature card ---------------- */
function SigBox({ title, name, role }: { title: string; name: string; role: string }) {
  return (
    <div className="sig-card rounded-xl border p-4">
      <div className="sig-title text-xs text-gray-500">{title}</div>
      <div className="sig-pad mt-8 h-16 w-full rounded bg-gray-50" />
      <div className="sig-name mt-8 text-center text-sm font-semibold">{name}</div>
      <div className="sig-role text-center text-xs text-gray-600">{role}</div>
    </div>
  );
}
