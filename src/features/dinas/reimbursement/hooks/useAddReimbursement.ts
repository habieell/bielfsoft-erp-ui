'use client';

import { useCallback, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createBusinessTripReimbursement } from '@/api/reimbursement';
import type { ReimbursementCreatePayload } from '@/types/reimbursement';

export type AddItem = { label: string; amount: number | string };

function toNum(v: any) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function safeText(v: any) {
  return String(v ?? '').trim();
}

export function useAddReimbursement(tripId: string) {
  const router = useRouter();

  const [note, setNote] = useState<string>('');
  const [items, setItems] = useState<AddItem[]>([{ label: '', amount: '' }]);
  const [attachments, setAttachments] = useState<File[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<any>(null);

  const total = useMemo(() => {
    return items.reduce((acc, it) => acc + toNum(it.amount), 0);
  }, [items]);

  const addRow = useCallback(() => {
    setItems((prev) => [...prev, { label: '', amount: '' }]);
  }, []);

  const removeRow = useCallback((idx: number) => {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  }, []);

  const updateRow = useCallback((idx: number, patch: Partial<AddItem>) => {
    setItems((prev) =>
      prev.map((it, i) => {
        if (i !== idx) return it;
        return { ...it, ...patch };
      })
    );
  }, []);

  const onPickFiles = useCallback((files: FileList | null) => {
    if (!files) return;
    const arr = Array.from(files);
    setAttachments((prev) => [...prev, ...arr]);
  }, []);

  const removeFile = useCallback((idx: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== idx));
  }, []);

  const validate = useCallback(() => {
    if (!safeText(tripId)) return 'Trip ID wajib ada';

    const cleaned = items
      .map((it) => ({
        label: safeText(it.label),
        amount: toNum(it.amount),
      }))
      .filter((it) => it.label && it.amount > 0);

    if (cleaned.length === 0) return 'Minimal 1 item reimbursement wajib diisi';

    return null;
  }, [items, tripId]);

  const submit = useCallback(async () => {
    const msg = validate();
    if (msg) {
      setError(new Error(msg));
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const payload: ReimbursementCreatePayload = {
        tripId,
        note: safeText(note) ? note : null,
        reimbursement_items: items
          .map((it) => ({
            label: safeText(it.label),
            amount: toNum(it.amount),
          }))
          .filter((it) => it.label && Number(it.amount) > 0),
        attachments,
      };

      const res = await createBusinessTripReimbursement(payload);

      // redirect ke detail (finance route) — kalau lu mau beda, ubah di sini.
      const id = (res as any)?.id;
      if (id) router.push(`/dinas/finance/reimbursement/${id}`);
      else router.push(`/dinas/finance/reimbursement`);
    } catch (e) {
      setError(e);
    } finally {
      setSubmitting(false);
    }
  }, [attachments, items, note, router, tripId, validate]);

  return {
    note,
    setNote,

    items,
    addRow,
    removeRow,
    updateRow,

    attachments,
    onPickFiles,
    removeFile,

    total,

    submitting,
    error,

    submit,
  };
}

export default useAddReimbursement;
