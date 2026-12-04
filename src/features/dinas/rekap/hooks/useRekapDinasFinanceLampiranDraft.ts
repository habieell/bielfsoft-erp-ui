'use client';
import { HRIS_CDN_BASE } from '@/config-global';

import { useMemo } from 'react';
import type { BusinessTrip } from '@/types/dinas';

const safeText = (v: any) => String(v ?? '').trim();

function money(v: any) {
  const n = Number(v);
  if (!Number.isFinite(n)) return '-';
  return new Intl.NumberFormat('id-ID').format(n);
}

/* ====== attachment url helper ====== */
const SPACES_BASE = HRIS_CDN_BASE;

function toPublicUrlMaybe(url: string) {
  const raw = safeText(url);
  if (!raw) return '';
  if (raw.startsWith('http://') || raw.startsWith('https://')) return raw;
  return `${SPACES_BASE}/${raw.replace(/^\/+/, '')}`;
}

function guessMime(url?: string) {
  const u = (url || '').toLowerCase();
  if (u.endsWith('.pdf')) return 'application/pdf';
  if (u.endsWith('.png')) return 'image/png';
  if (u.endsWith('.jpg') || u.endsWith('.jpeg')) return 'image/jpeg';
  if (u.endsWith('.webp')) return 'image/webp';
  return '';
}

/* ====== advance pickers (robust) ====== */
function pickAdvance(trip: BusinessTrip): any | null {
  const t: any = trip as any;
  return (
    t?.advance ||
    t?.trip_advance ||
    (Array.isArray(t?.trip_advances) ? t.trip_advances?.[0] : null) ||
    null
  );
}

function pickAdvanceItems(advance: any): any[] {
  if (!advance) return [];
  return (
    (Array.isArray(advance?.items) && advance.items) ||
    (Array.isArray(advance?.advance_items) && advance.advance_items) ||
    (Array.isArray(advance?.detail_items) && advance.detail_items) ||
    []
  ).filter(Boolean);
}

function buildAdvanceItemsPreview(items: any[]) {
  return (items || []).map((it: any, idx: number) => {
    const getNum = (...vals: any[]) => {
      for (const v of vals) {
        const n = Number(v);
        if (Number.isFinite(n)) return n;
      }
      return 0;
    };

    return {
      id: String(it?.id ?? it?.item_id ?? idx),
      label: safeText(it?.label || it?.name || '-'),

      // Pengajuan
      amount: getNum(it?.amount, it?.value, it?.requested_amount, it?.requestedAmount),

      // Disetujui
      approved_amount: getNum(
        it?.approved_amount,
        it?.approvedAmount,
        it?.amount_approved,
        it?.approved_value
      ),

      // Realisasi
      realized_amount: getNum(
        it?.realized_amount,
        it?.realizedAmount,
        it?.realization_amount,
        it?.realizationAmount
      ),

      // tambahan kolom (kalau FormLampiranDinas pakai)
      paid_amount: getNum(it?.paid_amount, it?.paidAmount),
      paid_by: safeText(it?.paid_by || it?.paidBy || ''),
    };
  });
}

function calcAdvanceTotalRaw(advance: any, tripDetail: any, preview: any[]) {
  if (Number.isFinite(Number(advance?.grand_total))) return Number(advance?.grand_total || 0);
  if (Number.isFinite(Number(tripDetail?.grand_total))) return Number(tripDetail?.grand_total || 0);
  if (preview?.length) return preview.reduce((acc, it) => acc + Number(it?.amount || 0), 0);
  return 0;
}

/* ====== proofs / attachments picker (robust) ====== */
function pickAttachments(trip: BusinessTrip) {
  const base: any = trip as any;
  if (!base) return [];

  const td: any = base?.trip_detail ?? null;

  const candidates: any[] = [
    ...(Array.isArray(base?.proofs) ? base.proofs : []),
    ...(Array.isArray(base?.attachments) ? base.attachments : []),
    ...(Array.isArray(base?.trip_proofs) ? base.trip_proofs : []),
    ...(Array.isArray(base?.trip_attachments) ? base.trip_attachments : []),

    ...(Array.isArray(td?.proofs) ? td.proofs : []),
    ...(Array.isArray(td?.attachments) ? td.attachments : []),
    ...(Array.isArray(td?.trip_proofs) ? td.trip_proofs : []),
    ...(Array.isArray(td?.trip_attachments) ? td.trip_attachments : []),
  ].filter(Boolean);

  return candidates
    .map((x: any, idx: number) => {
      const rawUrl = String(x?.url ?? x?.file_url ?? x?.fileUrl ?? x?.path ?? x?.public_url ?? '');
      const url = toPublicUrlMaybe(rawUrl);

      return {
        url,
        name: safeText(x?.filename ?? x?.name ?? x?.original_name ?? `Lampiran ${idx + 1}`),
        mime: safeText(x?.mime ?? x?.mime_type ?? x?.content_type ?? x?.mimetype) || guessMime(url),
      };
    })
    .filter((x: any) => !!x.url);
}

function pickReport(trip: BusinessTrip) {
  const t: any = trip as any;
  const r = t?.report ?? t?.trip_report ?? null;
  if (!r) return undefined;
  return { summary: r?.summary ?? '', detail: r?.detail ?? r?.note ?? '' };
}

export type RekapFinanceLampiranDraftResult = {
  needsCashAdvance: boolean;
  lampiranDraft: any | null;
  attachments: Array<{ url: string; name: string; mime: string }>;
  report?: { summary: string; detail: string };
  advance: any | null;
};

export function useRekapDinasFinanceLampiranDraft(
  trip: BusinessTrip | null
): RekapFinanceLampiranDraftResult {
  return useMemo(() => {
    if (!trip) {
      return {
        needsCashAdvance: false,
        lampiranDraft: null,
        attachments: [],
        report: undefined,
        advance: null,
      };
    }

    const t: any = trip as any;
    const tripDetail: any = t?.trip_detail ?? null;

    const needsCashAdvance =
      !!tripDetail?.needs_cash_advance ||
      !!tripDetail?.needsCashAdvance ||
      !!t?.needs_cash_advance ||
      !!t?.needsCashAdvance ||
      false;

    const advance = pickAdvance(trip);
    const advanceItems = pickAdvanceItems(advance);
    const advanceItemsPreview = buildAdvanceItemsPreview(advanceItems);

    const advanceTotalRaw = calcAdvanceTotalRaw(advance, tripDetail, advanceItemsPreview);

    const lampiranDraft = {
      needsCashAdvance,
      // dipakai di tabel estimasi biaya
      advanceItems: advanceItemsPreview,
      // dipakai di grand total
      advanceTotal: `Rp ${money(advanceTotalRaw)}`,

      // optional (kalau komponen butuh)
      advanceTotalRaw,
    };

    const attachments = pickAttachments(trip);
    const report = pickReport(trip);

    return { needsCashAdvance, lampiranDraft, attachments, report, advance };
  }, [trip]);
}
