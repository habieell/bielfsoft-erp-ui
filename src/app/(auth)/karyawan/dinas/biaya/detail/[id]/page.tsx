'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

const MOCK = {
  'BD-0001': {
    no: 'BD-0001',
    pengajuanId: 'PD-0001',
    pemohon: 'Budi Santoso',
    tanggal: '2025-08-16',
    items: [
      {
        tgl: '2025-08-14',
        jenis: 'Transport',
        nominal: 350000,
        catatan: 'Bandara → Hotel',
      },
      {
        tgl: '2025-08-14',
        jenis: 'Makan',
        nominal: 120000,
        catatan: 'Lunch klien',
      },
      {
        tgl: '2025-08-15',
        jenis: 'Hotel',
        nominal: 1380000,
        catatan: '2 malam',
      },
    ],
    catatan: 'Klaim biaya perjalanan dinas audit vendor Surabaya.',
  },
};

const rp = (n: number) => `Rp ${n.toLocaleString('id-ID')}`;
const tglID = (s: string) =>
  new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(new Date(s));

export default function BiayaDokumen() {
  const { id } = useParams() as { id: string };
  const data = (MOCK as any)[id];

  const total = useMemo(
    () => (data ? data.items.reduce((a: number, b: any) => a + b.nominal, 0) : 0),
    [data]
  );

  if (!data) {
    return (
      <div className="space-y-4">
        <h2 className="text-lg font-semibold">Klaim biaya tidak ditemukan</h2>
        <Link href="/dinas/biaya">
          <Button variant="outline">← Kembali</Button>
        </Link>
      </div>
    );
  }

  const handlePrint = () => window.print();

  return (
    <>
      <style jsx global>{`
        @media print {
          @page {
            size: A4;
            margin: 18mm;
          }
          .no-print {
            display: none !important;
          }
          body {
            background: white !important;
          }
          .invoice-sheet {
            box-shadow: none !important;
            border: 0 !important;
          }
        }
      `}</style>

      <div className="space-y-4">
        {/* Actions */}
        <div className="no-print flex items-center justify-between">
          <h2 className="text-lg font-semibold">Detail Biaya — {data.no}</h2>
          <div className="flex gap-2">
            <Button variant="outline" onClick={handlePrint}>
              Cetak / PDF
            </Button>
            <Link href="/dinas/biaya/">
              <Button variant="outline">← Kembali</Button>
            </Link>
          </div>
        </div>

        {/* Document */}
        <Card className="invoice-sheet mx-auto max-w-[900px] border bg-white p-6 shadow-sm print:p-0">
          {/* Header brand */}
          <div className="flex items-start justify-between gap-6">
            <div className="space-y-1">
              <div className="text-2xl font-extrabold tracking-tight">JKerp</div>
              <div className="text-sm text-gray-600">Perusahaan Demo</div>
              <div className="mt-3 text-xs text-gray-600">
                Kantor Demo
                <br />
                support@example.invalid • Kontak belum dikonfigurasi
              </div>
            </div>

            <div className="text-right">
              <div className="mt-3 inline-flex rounded-md border px-3 py-1 text-sm font-semibold">
                {data.no}
              </div>
            </div>
          </div>

          {/* Meta */}
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="rounded-lg bg-gray-50 p-3">
              <div className="text-xs text-gray-600">Pengajuan</div>
              <div className="font-semibold text-black">{data.pengajuanId}</div>
            </div>
            <div className="rounded-lg bg-gray-50 p-3">
              <div className="text-xs text-gray-600">Pemohon</div>
              <div className="font-semibold text-black">{data.pemohon}</div>
            </div>
            <div className="rounded-lg bg-gray-50 p-3">
              <div className="text-xs text-gray-600">Tanggal</div>
              <div className="font-semibold text-black">{tglID(data.tanggal)}</div>
            </div>
          </div>

          {/* Items table */}
          <div className="mt-6 overflow-hidden rounded-lg border">
            <div className="hidden grid-cols-12 gap-3 bg-gray-50 px-4 py-2 text-xs font-semibold text-gray-700 sm:grid">
              <div className="col-span-3">Tanggal</div>
              <div className="col-span-6">Deskripsi</div>
              <div className="col-span-3 text-right">Nominal</div>
            </div>

            <ul className="divide-y">
              {data.items.map((it: any, idx: number) => (
                <li key={idx} className="px-4 py-3">
                  <div className="grid grid-cols-1 gap-1 sm:grid-cols-12 sm:gap-3">
                    <div className="col-span-3 font-medium text-black">{tglID(it.tgl)}</div>
                    <div className="col-span-6 text-black">
                      <div className="font-medium">{it.jenis}</div>
                      {it.catatan && <div className="text-xs text-gray-600">{it.catatan}</div>}
                    </div>
                    <div className="col-span-3 text-right font-semibold text-black">
                      {rp(it.nominal)}
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <div className="grid grid-cols-12 gap-3 bg-gray-50 px-4 py-3 text-sm">
              <div className="col-span-9 text-right font-semibold">Subtotal</div>
              <div className="col-span-3 text-right font-semibold">{rp(total)}</div>
            </div>
            <div className="grid grid-cols-12 gap-3 bg-gray-100 px-4 py-3 text-base">
              <div className="col-span-9 text-right font-bold">Total</div>
              <div className="col-span-3 text-right font-extrabold">{rp(total)}</div>
            </div>
          </div>

          {/* Notes & Sign */}
          <div className="mt-6 grid gap-6 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <div className="text-xs font-semibold tracking-wide text-gray-600 uppercase">
                Catatan
              </div>
              <p className="mt-2 text-sm text-gray-700">{data.catatan || '—'}</p>
            </div>
            <div>
              <div className="text-xs font-semibold tracking-wide text-gray-600 uppercase">
                Disetujui oleh
              </div>
              <div className="mt-8 h-12 w-40 rounded bg-gray-100" />
              <div className="mt-2 text-sm font-semibold text-black">Arif Purwadi</div>
              <div className="text-xs text-gray-600">IT Support / Finance Ops</div>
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
