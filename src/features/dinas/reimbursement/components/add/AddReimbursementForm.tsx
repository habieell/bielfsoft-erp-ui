'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Loader2, Plus, Save, Trash2, Upload } from 'lucide-react';

import { formatIDR, parseIDR } from '@/components/ui/FormatIDR';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

import { createBusinessTripReimbursement } from '@/api/reimbursement';
import type { ReimbursementCreatePayload } from '@/types/reimbursement';

type ItemDraft = { label: string; amount: number | string };

type Props = {
  tripId?: string;
  onSuccessRedirectTo?: string;
};

function safeText(v: any) {
  return String(v ?? '').trim();
}

function toNum(v: any) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function fmtIDR(n: number) {
  const x = Number.isFinite(n) ? n : 0;
  try {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(x);
  } catch {
    return `Rp ${x}`;
  }
}

export default function AddReimbursementForm({ tripId, onSuccessRedirectTo }: Props) {
  const router = useRouter();

  const [trip, setTrip] = useState(tripId ? String(tripId) : '');
  const [shortNote, setShortNote] = useState('');
  const [detailNote, setDetailNote] = useState('');
  const [items, setItems] = useState<ItemDraft[]>([{ label: '', amount: '' }]);
  const [attachments, setAttachments] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const total = useMemo(() => items.reduce((acc, it) => acc + toNum(it.amount), 0), [items]);

  function addItem() {
    setItems((prev) => [...prev, { label: '', amount: '' }]);
  }

  function removeItem(idx: number) {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  }

  function updateItem(idx: number, patch: Partial<ItemDraft>) {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  }

  function onPickFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setAttachments((prev) => [...prev, ...Array.from(files)]);
  }

  function removeFile(idx: number) {
    setAttachments((prev) => prev.filter((_, i) => i !== idx));
  }

  function validate() {
    const tripIdFinal = safeText(trip);
    if (!tripIdFinal) return 'Trip ID wajib diisi.';

    const validItems = items
      .map((x) => ({ label: safeText(x.label), amount: toNum(x.amount) }))
      .filter((x) => x.label && x.amount > 0);

    if (validItems.length === 0) return 'Minimal 1 item harus diisi (label + amount).';
    return null;
  }

  async function onSubmit() {
    const err = validate();
    if (err) {
      alert(err);
      return;
    }

    const noteMerged = [safeText(shortNote), safeText(detailNote)].filter(Boolean).join('\n');

    const payload: ReimbursementCreatePayload = {
      tripId: safeText(trip),
      note: noteMerged ? noteMerged : null,
      reimbursement_items: items
        .map((x) => ({ label: safeText(x.label), amount: safeText(x.amount) }))
        .filter((x) => x.label && Number(x.amount) > 0),
      attachments,
    };

    try {
      setSubmitting(true);
      await createBusinessTripReimbursement(payload);
      router.push(onSuccessRedirectTo || '/dinas/reimbursement');
      router.refresh();
    } catch (e: any) {
      alert(e?.message || 'Gagal membuat reimbursement.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-[920px] min-w-0 space-y-4 overflow-x-hidden px-3 pb-28 sm:px-4 sm:pb-0 lg:px-0">
      {/* Top bar */}
      <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <Button
          variant="outline-general"
          onClick={() => router.back()}
          className="h-10 w-full rounded-xl sm:w-auto"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Kembali
        </Button>

        <div className="hidden min-w-0 items-center gap-2 rounded-2xl border border-black/10 bg-white px-3 py-2 shadow-sm sm:flex">
          <div className="text-[11px] font-medium text-black/45">Grand Total</div>
          <div className="max-w-[220px] truncate text-sm font-semibold text-black tabular-nums">
            {fmtIDR(total)}
          </div>
        </div>
      </div>

      {/* Header card */}
      <Card className="w-full min-w-0 rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)] sm:p-5">
        <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="text-lg font-semibold text-black">Tambah Reimbursement</div>
            <div className="mt-1 text-sm text-black/55">
              Isi item pengeluaran + lampiran (nota/foto/pdf). Minimal 1 item.
            </div>
          </div>

          <div className="w-full min-w-0 rounded-2xl border border-black/10 bg-gray-100/40 px-4 py-3 sm:hidden">
            <div className="text-[11px] font-medium text-black/45">Grand Total</div>
            <div className="mt-0.5 truncate text-base font-semibold text-black tabular-nums">
              {fmtIDR(total)}
            </div>
          </div>
        </div>

        <div className="mt-4 grid min-w-0 gap-3 sm:grid-cols-2">
          <div className="grid min-w-0 gap-1.5">
            <div className="text-xs font-medium text-black/60">Trip ID</div>
            <Input
              value={trip}
              onChange={(e) => setTrip(e.target.value)}
              placeholder="contoh: 9c2c9b2a-...."
              className="h-11 w-full min-w-0 rounded-2xl"
              disabled={!!tripId}
            />
            <div className="text-[11px] text-black/45">
              Kalau dipanggil dari detail dinas, Trip ID terisi otomatis.
            </div>
          </div>

          <div className="grid min-w-0 gap-1.5">
            <div className="text-xs font-medium text-black/60">Note singkat (opsional)</div>
            <Input
              value={shortNote}
              onChange={(e) => setShortNote(e.target.value)}
              placeholder="Contoh: reimbursement meeting client"
              className="h-11 w-full min-w-0 rounded-2xl"
            />
          </div>
        </div>

        <div className="mt-3 grid min-w-0 gap-1.5">
          <div className="text-xs font-medium text-black/60">Keterangan detail (opsional)</div>
          <Textarea
            value={detailNote}
            onChange={(e) => setDetailNote(e.target.value)}
            placeholder="Contoh: biaya tol + parkir, penginapan, makan, dll..."
            className="min-h-[120px] w-full min-w-0 rounded-2xl"
          />
        </div>
      </Card>

      {/* Items */}
      <Card className="w-full min-w-0 rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)] sm:p-5">
        <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="text-sm font-semibold text-black">Estimasi Biaya</div>
          </div>

          <Button
            type="button"
            variant="outline-general"
            onClick={addItem}
            className="h-10 w-full rounded-2xl sm:w-auto"
          >
            <Plus className="mr-2 h-4 w-4" />
            Tambah Item
          </Button>
        </div>

        <div className="mt-4 space-y-3">
          {items.map((it, idx) => (
            <div
              key={idx}
              className="w-full min-w-0 rounded-3xl border border-black/10 bg-white p-4 shadow-sm"
            >
              <div className="mb-3 flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-sm font-semibold text-black">Item #{idx + 1}</div>

                {items.length > 1 ? (
                  <Button
                    type="button"
                    variant="outline-general"
                    onClick={() => removeItem(idx)}
                    className="h-9 w-full rounded-2xl px-3 text-xs sm:w-auto"
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    Hapus
                  </Button>
                ) : null}
              </div>

              <div className="grid min-w-0 gap-3 sm:grid-cols-3">
                <div className="min-w-0 sm:col-span-2">
                  <div className="text-xs font-medium text-black/60">Label</div>
                  <Input
                    value={it.label}
                    onChange={(e) => updateItem(idx, { label: e.target.value })}
                    placeholder="Contoh: Parkir & tol / Hotel / Makan"
                    className="mt-1 h-11 w-full min-w-0 rounded-2xl"
                  />
                </div>

                <div className="min-w-0">
                  <div className="text-xs font-medium text-black/60">Amount</div>

                  <div className="mt-1 flex h-11 w-full min-w-0 items-center gap-2 rounded-2xl border border-black/10 bg-white px-3 shadow-sm focus-within:ring-2 focus-within:ring-black/10">
                    <span className="shrink-0 text-xs font-semibold text-black/60">Rp</span>

                    <input
                      type="text"
                      inputMode="numeric"
                      value={formatIDR(it.amount)}
                      onChange={(e) => updateItem(idx, { amount: parseIDR(e.target.value) })}
                      placeholder="0"
                      className="h-full min-w-0 flex-1 bg-transparent text-right text-sm font-semibold tabular-nums outline-none placeholder:text-black/30"
                    />
                  </div>

                  <div className="mt-1 text-[11px] text-black/45">
                    Ketik angka, auto format IDR.
                  </div>
                </div>
              </div>
            </div>
          ))}

          <div className="mt-2 w-full min-w-0 rounded-3xl border border-black/10 bg-gray-100/40 px-4 py-3">
            <div className="flex min-w-0 items-center justify-between gap-3">
              <div className="text-sm font-semibold text-black">Grand Total</div>
              <div className="max-w-[70%] truncate text-right text-base font-semibold text-black tabular-nums">
                {fmtIDR(total)}
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Attachments */}
      <Card className="w-full min-w-0 rounded-3xl border border-black/10 bg-white p-4 shadow-[0_14px_40px_rgba(0,0,0,0.06)] sm:p-5">
        <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="text-sm font-semibold text-black">Lampiran</div>
            <div className="text-sm text-black/55">Bisa multiple file (image/pdf).</div>
          </div>

          <label className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-black/10 bg-white px-3 text-sm font-medium text-black shadow-sm hover:bg-gray-50 sm:w-auto">
            <Upload className="h-4 w-4" />
            <span>Tambah File</span>
            <input
              type="file"
              accept="image/*,application/pdf"
              multiple
              className="hidden"
              onChange={(e) => onPickFiles(e.target.files)}
            />
          </label>
        </div>

        <div className="mt-4 space-y-2">
          {attachments.length === 0 ? (
            <div className="w-full min-w-0 rounded-2xl border border-dashed border-black/15 bg-white p-4 text-sm text-black/55">
              Belum ada lampiran.
            </div>
          ) : (
            attachments.map((f, idx) => (
              <div
                key={`${f.name}-${idx}`}
                className="flex w-full min-w-0 flex-col gap-2 rounded-2xl border border-black/10 bg-white p-3 shadow-sm sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium break-all text-black">{f.name}</div>
                  <div className="text-[11px] text-black/45">{(f.size / 1024).toFixed(1)} KB</div>
                </div>

                <Button
                  type="button"
                  variant="outline-general"
                  onClick={() => removeFile(idx)}
                  className="h-9 w-full shrink-0 rounded-2xl px-3 text-xs sm:w-auto"
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  Hapus
                </Button>
              </div>
            ))
          )}
        </div>
      </Card>

      {/* Desktop submit */}
      <div className="hidden items-center justify-end gap-2 sm:flex">
        <Button
          variant="black"
          onClick={onSubmit}
          disabled={submitting}
          className="h-11 rounded-2xl px-5"
        >
          {submitting ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Save className="mr-2 h-4 w-4" />
          )}
          {submitting ? 'Menyimpan…' : 'Submit Reimbursement'}
        </Button>
      </div>

      {/* Mobile sticky submit */}
      <div
        className="fixed inset-x-0 bottom-0 z-40 border-t border-black/10 bg-white/90 backdrop-blur sm:hidden"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 12px)' }}
      >
        <div className="mx-auto w-full max-w-[920px] px-3 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-medium text-black/45">Grand Total</div>
              <div className="truncate text-sm font-semibold text-black tabular-nums">
                {fmtIDR(total)}
              </div>
            </div>
            <Button
              variant="black"
              onClick={onSubmit}
              disabled={submitting}
              className="h-11 shrink-0 rounded-2xl px-4"
            >
              {submitting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Save className="mr-2 h-4 w-4" />
              )}
              {submitting ? 'Saving…' : 'Submit'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
