'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';

import PageHeading from '@/layout/page-heading';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

import { TravelService, type TRCostItem, type TravelRequest } from '@/lib/dinas/travel-requests';

import { Plus, Trash2, ArrowLeft } from 'lucide-react';

/* ----------------------------- Helpers & Const ---------------------------- */
const CAT_OPTIONS: TRCostItem['category'][] = [
  'Transport',
  'Lodging',
  'Meals',
  'Allowance',
  'Other',
];
const toNum = (v: string) => (v === '' || Number.isNaN(Number(v)) ? 0 : Number(v));

/* --------------------------------- Page ---------------------------------- */
export default function PengajuanEditPage() {
  const router = useRouter();

  // param id sekali saja
  const rawId = useParams<{ id: string }>().id;
  const recId = decodeURIComponent(rawId);

  // record aktif (memoized dari service)
  const rec = useMemo(() => TravelService.find(recId), [recId]);

  // state form (di-seed dari rec kalau ada)
  const [department, setDepartment] = useState(rec?.department ?? '');
  const [city, setCity] = useState(rec?.city ?? '');
  const [purpose, setPurpose] = useState(rec?.purpose ?? '');
  const [departDate, setDepartDate] = useState(rec?.departDate ?? '');
  const [returnDate, setReturnDate] = useState(rec?.returnDate ?? '');
  const [notes, setNotes] = useState(rec?.notes ?? '');
  const [items, setItems] = useState<TRCostItem[]>(rec?.estimate.items ?? []);
  const [advance, setAdvance] = useState<number>(rec?.estimate.advance ?? 0);
  const [tax, setTax] = useState<number>(rec?.estimate.tax ?? 0);

  // sinkron ulang saat ID berubah (lint-safe)
  useEffect(() => {
    const r = TravelService.find(recId);
    if (!r) return;
    setDepartment(r.department);
    setCity(r.city);
    setPurpose(r.purpose);
    setDepartDate(r.departDate);
    setReturnDate(r.returnDate);
    setNotes(r.notes ?? '');
    setItems(r.estimate.items ?? []);
    setAdvance(r.estimate.advance ?? 0);
    setTax(r.estimate.tax ?? 0);
  }, [recId]);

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
        date: departDate || new Date().toISOString().slice(0, 10),
        category: 'Transport',
        description: '',
        qty: 1,
        unit: '',
        price: 0,
      },
    ]);
  }
  function removeRow(rowId: string) {
    setItems((arr) => arr.filter((x) => x.id !== rowId));
  }
  function patchRow(rowId: string, patch: Partial<TRCostItem>) {
    setItems((arr) => arr.map((x) => (x.id === rowId ? { ...x, ...patch } : x)));
  }

  function save() {
    if (!rec) {
      router.back();
      return;
    }
    const updated: Partial<TravelRequest> = {
      department,
      city,
      purpose,
      departDate,
      returnDate,
      notes,
      estimate: {
        items: items.map((it) => ({
          ...it,
          qty: it.qty ?? 1,
          price: it.price ?? 0,
        })),
        advance,
        tax,
      },
    };

    const res = TravelService.update(rec.id, updated);
    if (!res) {
      alert('Gagal menyimpan (mock).');
      return;
    }
    router.push(`/karyawan/dinas/pengajuan/${encodeURIComponent(rec.id)}`);
  }

  /* ------------------------------ Not Found UI ----------------------------- */
  if (!rec) {
    return (
      <div className="mx-auto w-full max-w-[900px] px-6 py-16">
        <PageHeading heading="Edit Pengajuan" />
        <div className="mt-8 rounded-xl border bg-white p-8 text-center shadow-sm">
          <div className="text-lg font-semibold">Data tidak ditemukan</div>
          <div className="mt-2 text-gray-600">ID: {recId}</div>
          <div className="mt-6">
            <Button variant="outline" onClick={() => router.back()}>
              ← Kembali
            </Button>
          </div>
        </div>
      </div>
    );
  }

  /* -------------------------------- Render UI ------------------------------ */
  return (
    <div className="mx-auto w-full max-w-[1100px] space-y-6 px-6 pb-16">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-xl font-semibold sm:text-2xl">Edit Pengajuan — {rec.id}</h2>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => router.back()}>
            <ArrowLeft className="mr-2 h-4 w-4" /> Kembali
          </Button>
        </div>
      </div>

      {/* Info umum */}
      <Card className="rounded-2xl border shadow-sm">
        <div className="p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Pemohon</label>
              <Input value={rec.employeeName} readOnly />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Divisi</label>
              <Input value={department} onChange={(e) => setDepartment(e.target.value)} />
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium">Kota Tujuan</label>
              <Input value={city} onChange={(e) => setCity(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Tujuan Perjalanan</label>
              <Input value={purpose} onChange={(e) => setPurpose(e.target.value)} />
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

            <div className="col-span-full space-y-1.5">
              <label className="text-sm font-medium">Alasan & Keperluan</label>
              <Textarea
                rows={4}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Tuliskan latar belakang, tujuan, ruang lingkup, output & manfaat…"
              />
            </div>
          </div>
        </div>
      </Card>

      {/* Estimasi biaya (editable) */}
      <Card className="rounded-2xl border shadow-sm">
        <div className="p-6">
          <div className="mb-4 text-base font-semibold">Estimasi Biaya</div>

          <div className="mt-1 overflow-x-auto">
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
                  <th className="px-3 py-2" />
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
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="outline" onClick={() => router.back()}>
              Batal
            </Button>
            <Button onClick={save}>Simpan Perubahan</Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
