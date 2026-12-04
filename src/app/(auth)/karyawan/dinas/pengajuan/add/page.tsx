'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { TravelService, type TRCostItem, type TravelRequest } from '@/lib/dinas/travel-requests';
import { Plus, Trash2, Printer, ArrowLeft } from 'lucide-react';

/* Helpers */
const CAT_OPTIONS: TRCostItem['category'][] = [
  'Transport',
  'Lodging',
  'Meals',
  'Allowance',
  'Other',
];

const todayISO = () => new Date().toISOString().slice(0, 10);
const toNum = (v: string) => (v === '' || Number.isNaN(Number(v)) ? 0 : Number(v));

export default function PengajuanAddPage() {
  const router = useRouter();

  // Form state (mock: isi pemohon otomatis, bisa kamu sambungkan ke session)
  const [employeeName] = useState('user (Karyawan)');
  const [employeeId] = useState('EMP-MOCK');
  const [department, setDepartment] = useState('-');
  const [city, setCity] = useState('');
  const [purpose, setPurpose] = useState('');
  const [departDate, setDepartDate] = useState('');
  const [returnDate, setReturnDate] = useState('');
  const [notes, setNotes] = useState('');

  // === Kendaraan ===
  const [needVehicle, setNeedVehicle] = useState<'yes' | 'no'>('no');
  const [vehicleType, setVehicleType] = useState('Mobil');
  const [vehicleNotes, setVehicleNotes] = useState('');

  // Estimasi
  const [items, setItems] = useState<TRCostItem[]>([]);
  const [advance, setAdvance] = useState<number>(0);
  const [tax, setTax] = useState<number>(0);

  const totals = useMemo(() => {
    const subtotal = items.reduce((s, it) => s + (it.qty ?? 1) * (it.price ?? 0), 0);
    const grandTotal = Math.max(subtotal - (advance ?? 0) + (tax ?? 0), 0);
    return { subtotal, grandTotal, fmt: TravelService.fmtIDR };
  }, [items, advance, tax]);

  function addRow() {
    setItems((arr) => [
      ...arr,
      {
        id: `tmp-${Math.random().toString(36).slice(2)}`,
        date: departDate || todayISO(),
        category: 'Transport',
        description: '',
        qty: 1,
        unit: '',
        price: 0,
      },
    ]);
  }

  function removeRow(id: string) {
    setItems((arr) => arr.filter((x) => x.id !== id));
  }

  function patchRow(id: string, patch: Partial<TRCostItem>) {
    setItems((arr) => arr.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  }

  function onSubmit(status: TravelRequest['status']) {
    // minimal validasi ringan
    if (!city || !purpose || !departDate || !returnDate) {
      alert('Lengkapi kota, tujuan, tanggal berangkat & pulang.');
      return;
    }

    const rec = TravelService.create({
      employeeId,
      employeeName,
      department,
      city,
      purpose,
      departDate,
      returnDate,
      notes,
      // simpan kebutuhan kendaraan
      vehicleRequest: {
        requested: needVehicle === 'yes',
        type: needVehicle === 'yes' ? vehicleType : '',
        notes: needVehicle === 'yes' ? vehicleNotes : '',
      },
      status,
      estimate: {
        items: items.map((it) => ({
          ...it,
          qty: it.qty ?? 1,
          price: it.price ?? 0,
        })),
        advance,
        tax,
      },
      createdAt: '', // diisi service
      updatedAt: '', // diisi service
    } as any);

    router.push(`/karyawan/dinas/pengajuan/${encodeURIComponent(rec.id)}`);
  }

  // style kecil buat segmented Yes/No biar konsisten
  const segBase =
    'inline-grid h-9 px-3 place-items-center rounded-xl text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-primary/40';
  const segActive = 'bg-primary text-white border border-primary shadow-sm';
  const segIdle = 'bg-white text-primary border border-primary hover:bg-primary/5';

  return (
    <div className="mx-auto w-full max-w-[1100px] space-y-6 px-6 pb-16">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-xl font-semibold sm:text-2xl">Pengajuan Dinas Baru</h2>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => router.back()}>
            <ArrowLeft className="mr-2 h-4 w-4" /> Kembali
          </Button>
        </div>
      </div>

      {/* Ringkasan form pengajuan */}
      <Card className="rounded-2xl border shadow-sm">
        <div className="p-6">
          <p className="mb-6 text-sm text-gray-600">
            Isi form berikut lalu kirim untuk persetujuan (mock).
          </p>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Pemohon</label>
              <Input value={employeeName} readOnly />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Divisi</label>
              <Input
                placeholder="-"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium">Kota Tujuan</label>
              <Input
                placeholder="Contoh: Surabaya"
                value={city}
                onChange={(e) => setCity(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Tujuan Perjalanan</label>
              <Input
                placeholder="Contoh: Audit Vendor / Meeting Client"
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium">Tanggal Berangkat</label>
              <Input
                type="date"
                value={departDate}
                onChange={(e) => setDepartDate(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Tanggal Pulang</label>
              <Input
                type="date"
                value={returnDate}
                onChange={(e) => setReturnDate(e.target.value)}
              />
            </div>

            {/* Kebutuhan Kendaraan */}
            <div className="col-span-full space-y-1.5">
              <label className="text-sm font-medium">Kebutuhan Kendaraan</label>
              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex items-center gap-2 rounded-2xl bg-white p-1">
                  <button
                    type="button"
                    className={`${segBase} ${needVehicle === 'yes' ? segActive : segIdle}`}
                    onClick={() => setNeedVehicle('yes')}
                  >
                    Ya
                  </button>
                  <button
                    type="button"
                    className={`${segBase} ${needVehicle === 'no' ? segActive : segIdle}`}
                    onClick={() => setNeedVehicle('no')}
                  >
                    Tidak
                  </button>
                </div>

                {needVehicle === 'yes' && (
                  <>
                    <select
                      value={vehicleType}
                      onChange={(e) => setVehicleType(e.target.value)}
                      className="rounded-md border bg-white px-3 py-2 text-sm"
                      title="Tipe kendaraan"
                    >
                      <option>Mobil</option>
                      <option>Motor</option>
                      <option>MPV/Van</option>
                      <option>Pickup/Box</option>
                      <option>Bus/Mini Bus</option>
                    </select>

                    <Input
                      placeholder="Keterangan (mis. butuh supir, jam jemput, dll.)"
                      value={vehicleNotes}
                      onChange={(e) => setVehicleNotes(e.target.value)}
                      className="min-w-[260px] flex-1"
                    />
                  </>
                )}
              </div>
            </div>

            <div className="col-span-full space-y-1.5">
              <label className="text-sm font-medium">Alasan & Keperluan</label>
              <Textarea
                rows={4}
                placeholder="Tuliskan latar belakang, tujuan, ruang lingkup, output & manfaat…"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </div>
        </div>
      </Card>

      {/* Estimasi biaya (invoice-like editor) */}
      <Card className="rounded-2xl border shadow-sm print:border-none">
        <div className="p-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="text-base font-semibold">Estimasi Biaya</div>
            <div className="flex gap-2">
              <Button size="small" variant="outline" onClick={() => window.print()}>
                <Printer className="mr-1 h-4 w-4" />
                Cetak
              </Button>
            </div>
          </div>

          {/* Info blok */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border p-3">
              <div className="text-xs text-gray-500">Pemohon</div>
              <div className="mt-1 font-medium">{employeeName}</div>
              <div className="text-sm text-gray-600">{department || '-'}</div>
              <div className="text-sm text-gray-600">Kota: {city || '-'}</div>
            </div>
            <div className="rounded-lg border p-3">
              <div className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
                <span className="text-gray-500">Periode</span>
                <span>
                  {departDate || '-'} — {returnDate || '-'}
                </span>
                <span className="text-gray-500">Total (estimasi)</span>
                <span className="font-semibold tabular-nums">
                  {TravelService.fmtIDR(totals.grandTotal)}
                </span>
              </div>
            </div>
          </div>

          {/* Tabel items */}
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[780px] text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="px-3 py-2 text-left">Tanggal</th>
                  <th className="px-3 py-2 text-left">Kategori</th>
                  <th className="px-3 py-2 text-left">Deskripsi</th>
                  <th className="px-3 py-2 text-right">Qty</th>
                  <th className="px-3 py-2 text-left">Unit</th>
                  <th className="px-3 py-2 text-right">Harga</th>
                  <th className="px-3 py-2 text-right">Jumlah</th>
                  <th className="px-3 py-2"></th>
                </tr>
              </thead>
              <tbody>
                {items.map((it) => {
                  const line = (it.qty ?? 1) * (it.price ?? 0);
                  return (
                    <tr key={it.id} className="border-t">
                      <td className="px-3 py-2">
                        <Input
                          type="date"
                          value={it.date}
                          onChange={(e) =>
                            patchRow(it.id, {
                              date: e.target.value,
                            })
                          }
                        />
                      </td>
                      <td className="px-3 py-2">
                        <select
                          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                          value={it.category}
                          onChange={(e) =>
                            patchRow(it.id, {
                              category: e.target.value as TRCostItem['category'],
                            })
                          }
                        >
                          {CAT_OPTIONS.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-3 py-2">
                        <Input
                          value={it.description}
                          onChange={(e) =>
                            patchRow(it.id, {
                              description: e.target.value,
                            })
                          }
                          placeholder="Deskripsi"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <Input
                          inputMode="numeric"
                          className="text-right"
                          value={String(it.qty ?? 1)}
                          onChange={(e) =>
                            patchRow(it.id, {
                              qty: toNum(e.target.value),
                            })
                          }
                        />
                      </td>
                      <td className="px-3 py-2">
                        <Input
                          value={it.unit ?? ''}
                          onChange={(e) =>
                            patchRow(it.id, {
                              unit: e.target.value,
                            })
                          }
                          placeholder="unit"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <Input
                          inputMode="numeric"
                          className="text-right"
                          value={String(it.price ?? 0)}
                          onChange={(e) =>
                            patchRow(it.id, {
                              price: toNum(e.target.value),
                            })
                          }
                        />
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {TravelService.fmtIDR(line)}
                      </td>
                      <td className="px-3 py-2 text-right">
                        <Button
                          size="small"
                          variant="outline"
                          onClick={() => removeRow(it.id)}
                          title="Hapus baris"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
                <tr className="border-t">
                  <td colSpan={8} className="px-3 py-2">
                    <Button size="small" variant="outline" className="gap-1" onClick={addRow}>
                      <Plus className="h-4 w-4" /> Tambah Item
                    </Button>
                  </td>
                </tr>
              </tbody>
              <tfoot>
                <tr className="border-t">
                  <td colSpan={6} className="px-3 py-2 text-right text-gray-600">
                    Subtotal
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {TravelService.fmtIDR(totals.subtotal)}
                  </td>
                  <td />
                </tr>
                <tr>
                  <td colSpan={6} className="px-3 py-2 text-right text-gray-600">
                    Potongan / Advance
                  </td>
                  <td className="px-3 py-2 text-right">
                    <Input
                      inputMode="numeric"
                      className="text-right"
                      value={String(advance)}
                      onChange={(e) => setAdvance(toNum(e.target.value))}
                    />
                  </td>
                  <td />
                </tr>
                <tr>
                  <td colSpan={6} className="px-3 py-2 text-right text-gray-600">
                    Pajak / Fee
                  </td>
                  <td className="px-3 py-2 text-right">
                    <Input
                      inputMode="numeric"
                      className="text-right"
                      value={String(tax)}
                      onChange={(e) => setTax(toNum(e.target.value))}
                    />
                  </td>
                  <td />
                </tr>
                <tr className="border-t">
                  <td colSpan={6} className="px-3 py-2 text-right font-medium">
                    Grand Total
                  </td>
                  <td className="px-3 py-2 text-right font-semibold tabular-nums">
                    {TravelService.fmtIDR(totals.grandTotal)}
                  </td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Actions */}
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <Button variant="outline" onClick={() => onSubmit('draft')}>
              Simpan Draft
            </Button>
            <Button variant="black" onClick={() => onSubmit('submitted')}>
              Kirim Persetujuan
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
