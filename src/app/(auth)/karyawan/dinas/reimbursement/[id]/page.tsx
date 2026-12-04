'use client';

import { useParams, useRouter } from 'next/navigation';
import { notFound } from 'next/navigation';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Download } from 'lucide-react';
import { getReimbursementById, type ReimbStatus, type ReimbRow } from '@/lib/mock/reimbursements';

/* ===== current user (dummy). Ganti ke sessionmu ===== */
function useCurrentUser() {
  return { userId: 'U3', name: 'Habiel Putra Wardana' };
}

/* ========== helpers ========== */
const rp = (n: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(n);

const fmtDateLong = (iso: string) =>
  new Date(iso).toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

const badgeVariant = (s: ReimbStatus) =>
  s === 'Dibayar'
    ? 'success'
    : s === 'Disetujui'
      ? 'blue'
      : s === 'Menunggu'
        ? 'pending'
        : 'danger';

function terbilang(n: number): string {
  const s = [
    '',
    'satu',
    'dua',
    'tiga',
    'empat',
    'lima',
    'enam',
    'tujuh',
    'delapan',
    'sembilan',
    'sepuluh',
    'sebelas',
  ];
  const f = (x: number): string => {
    if (x < 12) return s[x];
    if (x < 20) return f(x - 10) + ' belas';
    if (x < 100) return f(Math.floor(x / 10)) + ' puluh ' + f(x % 10);
    if (x < 200) return 'seratus ' + f(x - 100);
    if (x < 1000) return f(Math.floor(x / 100)) + ' ratus ' + f(x % 100);
    if (x < 2000) return 'seribu ' + f(x - 1000);
    if (x < 1_000_000) return f(Math.floor(x / 1000)) + ' ribu ' + f(x % 1000);
    if (x < 1_000_000_000) return f(Math.floor(x / 1_000_000)) + ' juta ' + f(x % 1_000_000);
    return f(Math.floor(x / 1_000_000_000)) + ' milyar ' + f(x % 1_000_000_000);
  };
  const words = f(Math.abs(Math.trunc(n)))
    .replace(/\s+/g, ' ')
    .trim();
  return (n < 0 ? 'minus ' : '') + (words || 'nol');
}

/* ========== page ========== */
export default function ReimbursementInvoicePage() {
  const router = useRouter();
  const me = useCurrentUser();
  const { id } = useParams() as { id: string };

  const data = getReimbursementById(id) as ReimbRow | undefined;
  if (!data) notFound();

  // ⛔️ proteksi: tidak boleh lihat punya orang lain
  if (data.userId !== me.userId) notFound();

  const handlePrint = () => window.print();

  return (
    <>
      <style jsx global>{`
        @media print {
          @page {
            size: A4;
            margin: 14mm;
          }
          body {
            background: white !important;
          }
          .no-print {
            display: none !important;
          }
          .invoice-sheet {
            box-shadow: none !important;
            border: 0 !important;
            padding: 0 !important;
          }
        }
      `}</style>

      <div className="space-y-4 p-6">
        <div className="no-print flex items-center justify-between">
          <h2 className="text-lg font-semibold">Detail Reimbursement {id}</h2>
          <div className="flex items-center gap-2">
            <Badge variant={badgeVariant(data.status)}>{data.status}</Badge>
            <Button variant="outline" className="gap-2" onClick={handlePrint}>
              <Download className="h-4 w-4" /> Download / PDF
            </Button>
            <Button variant="outline" onClick={() => router.back()}>
              ← Kembali
            </Button>
          </div>
        </div>

        <Card className="invoice-sheet mx-auto max-w-[900px] border border-gray-500 bg-white p-6 shadow-sm">
          {/* Brand header */}
          <div className="flex items-start justify-between">
            <div>
              <div className="text-2xl font-extrabold tracking-tight">JKerp</div>
              <div className="text-sm text-gray-600">Perusahaan Demo</div>
              <div className="mt-3 text-xs text-gray-600">
                Kantor Demo
                <br /> support@example.invalid • Kontak belum dikonfigurasi
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs text-gray-600">No. Dokumen</div>
              <div className="inline-flex rounded-md border px-3 py-1 text-sm font-semibold">
                {data.id}
              </div>
            </div>
          </div>

          {/* Meta */}
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="rounded-lg bg-gray-50 p-3">
              <div className="text-xs text-gray-600">Nama</div>
              <div className="font-semibold text-black">{data.nama}</div>
              <div className="text-xs text-gray-600">
                {data.nip} • {data.divisi}
              </div>
            </div>
            <div className="rounded-lg bg-gray-50 p-3">
              <div className="text-xs text-gray-600">Tanggal</div>
              <div className="font-semibold text-black">{fmtDateLong(data.tanggal)}</div>
            </div>
            <div className="rounded-lg bg-gray-50 p-3">
              <div className="text-xs text-gray-600">Status</div>
              <div>
                <Badge variant={badgeVariant(data.status)}>{data.status}</Badge>
              </div>
            </div>
          </div>

          {/* Tabel ringkas */}
          <div className="mt-6 overflow-hidden rounded-lg border border-gray-500">
            <div className="grid grid-cols-12 bg-gray-50 px-4 py-2 text-xs font-semibold text-gray-700">
              <div className="col-span-2">Tipe</div>
              <div className="col-span-8">Deskripsi</div>
              <div className="col-span-2 text-right">Nominal</div>
            </div>
            <div className="grid grid-cols-12 px-4 py-3 text-sm">
              <div className="col-span-2">{data.tipe}</div>
              <div className="col-span-8">{data.deskripsi}</div>
              <div className="col-span-2 text-right font-semibold">{rp(data.nominal)}</div>
            </div>
            <div className="grid grid-cols-12 bg-gray-100 px-4 py-3 text-sm">
              <div className="col-span-10 text-right font-bold">TOTAL</div>
              <div className="col-span-2 text-right font-extrabold">{rp(data.nominal)}</div>
            </div>
          </div>

          {/* Amount highlight + terbilang */}
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <Card className="p-4">
              <div className="text-xs text-gray-600">Jumlah</div>
              <div className="mt-1 text-2xl font-extrabold tracking-tight">{rp(data.nominal)}</div>
            </Card>
            <Card className="p-4">
              <div className="text-xs text-gray-600">Terbilang</div>
              <div className="mt-1 font-medium tracking-wide uppercase">
                {terbilang(data.nominal)} rupiah
              </div>
            </Card>
          </div>

          {/* Approval / signature */}
          <div className="mt-8 grid gap-6 sm:grid-cols-3">
            <div className="rounded-lg border border-gray-500 p-4 text-center text-sm">
              <div className="text-gray-600">Diajukan oleh</div>
              <div className="mt-10 font-semibold">{data.nama}</div>
            </div>
            <div className="rounded-lg border border-gray-500 p-4 text-center text-sm">
              <div className="text-gray-600">Disetujui</div>
              <div className="mt-10 font-semibold">Kepala Departemen</div>
            </div>
            <div className="rounded-lg border border-gray-500 p-4 text-center text-sm">
              <div className="text-gray-600">Dibayar</div>
              <div className="mt-10 font-semibold">Finance, Accounting & Tax</div>
            </div>
          </div>

          <div className="mt-8 border-t pt-3 text-center text-xs text-gray-600">
            Dokumen ini dihasilkan sistem JKerp. Untuk verifikasi, hubungi IT Support:
            support@example.invalid
          </div>
        </Card>
      </div>
    </>
  );
}
