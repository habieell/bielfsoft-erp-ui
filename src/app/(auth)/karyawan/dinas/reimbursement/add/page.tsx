'use client';

import { useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Download } from 'lucide-react';

/* ===== Helpers ===== */
const rp = (n: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number.isFinite(n) ? n : 0);

const fmtDateLong = (iso: string) =>
  new Date(iso).toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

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

function todayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = `${d.getMonth() + 1}`.padStart(2, '0');
  const dd = `${d.getDate()}`.padStart(2, '0');
  return `${y}-${m}-${dd}`;
}

/** Generate ID: RIMB-YYYY-MMDD-XXXX */
function genReimbId() {
  const d = new Date();
  const y = d.getFullYear();
  const m = `${d.getMonth() + 1}`.padStart(2, '0');
  const dd = `${d.getDate()}`.padStart(2, '0');
  const seq = Math.floor(Math.random() * 8999) + 1000;
  return `RIMB-${y}-${m}${dd}-${seq}`;
}

/* ===== Dummy current user (ganti pakai sessionmu bila siap) ===== */
const ME = {
  nama: 'Habiel Putra',
  nip: 'ICG-JKT-0001',
  divisi: 'IT',
};

export default function ReimbursementAddPage() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement | null>(null);

  // Form state
  const [tipe, setTipe] = useState<'Transport' | 'Makan' | 'Kesehatan' | 'Operasional'>(
    'Transport'
  );
  const [tanggal, setTanggal] = useState<string>(todayISO());
  const [nominalStr, setNominalStr] = useState<string>('');
  const nominal = useMemo(() => Number(nominalStr.replace(/[^\d]/g, '')) || 0, [nominalStr]);

  const [deskripsi, setDeskripsi] = useState<string>('');
  const [catatan, setCatatan] = useState<string>('');
  const [bukti, setBukti] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const canSubmit = !!tipe && !!tanggal && nominal > 0 && !!deskripsi && !submitting;

  function onPickFile(e: React.ChangeEvent<HTMLInputElement>) {
    setBukti(e.currentTarget.files?.[0] ?? null);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;

    setSubmitting(true);
    try {
      // (Mock) Simulasi POST ke API
      // const fd = new FormData();
      // fd.append("tipe", tipe);
      // fd.append("tanggal", tanggal);
      // fd.append("nominal", String(nominal));
      // fd.append("deskripsi", deskripsi);
      // fd.append("catatan", catatan);
      // if (bukti) fd.append("bukti", bukti);
      // await fetch("/api/reimbursements", { method: "POST", body: fd });

      const id = genReimbId();
      router.replace(`/karyawan/dinas/reimbursement/${id}`);
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  const preview = {
    id: '—(draft)—',
    nama: ME.nama,
    nip: ME.nip,
    divisi: ME.divisi,
    tanggal,
    tipe,
    deskripsi,
    nominal,
    status: 'Menunggu' as const,
  };

  const handlePrint = () => window.print();

  return (
    <>
      {/* Print styles */}
      <style jsx global>{`
        @media print {
          @page {
            size: A4;
            margin: 14mm;
          }
          body {
            background: #fff !important;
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
        {/* Header */}
        <div className="no-print flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-xl font-semibold sm:text-2xl">Pengajuan Reimbursement</h2>
            <p className="text-muted-foreground text-sm">
              Isi formulir di bawah. Pratinjau dokumen ada di sebelah kanan.
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => router.back()}>
              ← Kembali
            </Button>
            <Button variant="outline" className="gap-2" onClick={handlePrint}>
              <Download className="h-4 w-4" />
              Cetak / PDF
            </Button>
          </div>
        </div>

        {/* Grid 2 kolom (form + preview) */}
        <div className="grid gap-4 lg:grid-cols-2">
          {/* FORM */}
          <Card className="p-4 sm:p-5">
            <form onSubmit={onSubmit} className="grid gap-4">
              {/* Identitas otomatis */}
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <div className="text-muted-foreground mb-1 text-xs">Nama</div>
                  <Input value={ME.nama} readOnly aria-readonly />
                </div>
                <div>
                  <div className="text-muted-foreground mb-1 text-xs">NIP</div>
                  <Input value={ME.nip} readOnly aria-readonly />
                </div>
                <div>
                  <div className="text-muted-foreground mb-1 text-xs">Divisi</div>
                  <Input value={ME.divisi} readOnly aria-readonly />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <div className="text-muted-foreground mb-1 text-xs">Tipe Biaya</div>
                  <Select value={tipe} onValueChange={(v) => setTipe(v as typeof tipe)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Pilih tipe" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Transport">Transport</SelectItem>
                      <SelectItem value="Makan">Makan</SelectItem>
                      <SelectItem value="Kesehatan">Kesehatan</SelectItem>
                      <SelectItem value="Operasional">Operasional</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <div className="text-muted-foreground mb-1 text-xs">Tanggal</div>
                  <Input type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <div className="text-muted-foreground mb-1 text-xs">Nominal (IDR)</div>
                  <Input
                    inputMode="numeric"
                    placeholder="cth: 250000"
                    value={nominalStr}
                    onChange={(e) => {
                      // hanya angka
                      const raw = e.target.value.replace(/[^\d]/g, '');
                      setNominalStr(raw);
                    }}
                  />
                  <div className="mt-1 text-xs text-gray-500">
                    {rp(nominal)} — {terbilang(nominal)} rupiah
                  </div>
                </div>

                <div>
                  <div className="text-muted-foreground mb-1 text-xs">Bukti (opsional)</div>
                  <Input ref={fileRef} type="file" onChange={onPickFile} />
                  {bukti && (
                    <div className="mt-1 truncate text-xs text-gray-500">
                      {bukti.name} ({Math.round(bukti.size / 1024)} KB)
                    </div>
                  )}
                </div>
              </div>

              <div>
                <div className="text-muted-foreground mb-1 text-xs">Deskripsi</div>
                <Input
                  placeholder="Ringkasan / keterangan biaya…"
                  value={deskripsi}
                  onChange={(e) => setDeskripsi(e.target.value)}
                />
              </div>

              <div>
                <div className="text-muted-foreground mb-1 text-xs">
                  Catatan Tambahan (opsional)
                </div>
                <Textarea
                  rows={4}
                  placeholder="Catatan tambahan, nomor tiket, dsb."
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                />
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setTipe('Transport');
                    setTanggal(todayISO());
                    setNominalStr('');
                    setDeskripsi('');
                    setCatatan('');
                    setBukti(null);
                    fileRef.current?.value && (fileRef.current.value = '');
                  }}
                >
                  Reset
                </Button>
                <Button type="submit" disabled={!canSubmit}>
                  {submitting ? 'Mengirim…' : 'Kirim Pengajuan'}
                </Button>
              </div>
            </form>
          </Card>

          {/* PREVIEW (gaya dokumen detailmu) */}
          <Card className="invoice-sheet border border-gray-500 bg-white p-6 shadow-sm">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-2xl font-extrabold tracking-tight">JKerp</div>
                <div className="text-sm text-gray-600">Perusahaan Demo</div>
                <div className="mt-3 text-xs text-gray-600">
                  Kantor Demo
                  <br />
                  support@example.invalid • Kontak belum dikonfigurasi
                </div>
              </div>

              <div className="text-right">
                <div className="text-xs text-gray-600">No. Dokumen</div>
                <div className="inline-flex rounded-md border px-3 py-1 text-sm font-semibold">
                  {preview.id}
                </div>
              </div>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              <div className="rounded-lg bg-gray-50 p-3">
                <div className="text-xs text-gray-600">Nama</div>
                <div className="font-semibold text-black">{preview.nama}</div>
                <div className="text-xs text-gray-600">
                  {preview.nip} • {preview.divisi}
                </div>
              </div>
              <div className="rounded-lg bg-gray-50 p-3">
                <div className="text-xs text-gray-600">Tanggal</div>
                <div className="font-semibold text-black">{fmtDateLong(preview.tanggal)}</div>
              </div>
              <div className="rounded-lg bg-gray-50 p-3">
                <div className="text-xs text-gray-600">Status</div>
                <div>
                  <Badge variant="pending">Menunggu</Badge>
                </div>
              </div>
            </div>

            <div className="mt-6 overflow-hidden rounded-lg border border-gray-500">
              <div className="grid grid-cols-12 bg-gray-50 px-4 py-2 text-xs font-semibold text-gray-700">
                <div className="col-span-2">Tipe</div>
                <div className="col-span-8">Deskripsi</div>
                <div className="col-span-2 text-right">Nominal</div>
              </div>
              <div className="grid grid-cols-12 px-4 py-3 text-sm">
                <div className="col-span-2">{preview.tipe}</div>
                <div className="col-span-8">{preview.deskripsi || '—'}</div>
                <div className="col-span-2 text-right font-semibold">{rp(preview.nominal)}</div>
              </div>
              <div className="grid grid-cols-12 bg-gray-100 px-4 py-3 text-sm">
                <div className="col-span-10 text-right font-bold">TOTAL</div>
                <div className="col-span-2 text-right font-extrabold">{rp(preview.nominal)}</div>
              </div>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <Card className="p-4">
                <div className="text-xs text-gray-600">Jumlah</div>
                <div className="mt-1 text-2xl font-extrabold tracking-tight">
                  {rp(preview.nominal)}
                </div>
              </Card>
              <Card className="p-4">
                <div className="text-xs text-gray-600">Terbilang</div>
                <div className="mt-1 font-medium tracking-wide uppercase">
                  {terbilang(preview.nominal)} rupiah
                </div>
              </Card>
            </div>

            <div className="mt-8 grid gap-6 sm:grid-cols-3">
              <div className="rounded-lg border border-gray-500 p-4 text-center text-sm">
                <div className="text-gray-600">Diajukan oleh</div>
                <div className="mt-10 font-semibold">{preview.nama}</div>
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
      </div>
    </>
  );
}
