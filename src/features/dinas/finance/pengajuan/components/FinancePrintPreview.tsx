// ui-hris/src/features/dinas/finance/pengajuan/components/FinancePrintPreview.tsx
'use client';
import { HRIS_CDN_BASE } from '@/config-global';

import { useMemo } from 'react';
import type { BusinessTrip } from '@/types/dinas';

import FormCetakSuratTugas from '@/features/dinas/pengajuan/components/add/FormCetakSuratTugas';
import FormLampiranDinas from '@/features/dinas/pengajuan/components/add/FormLampiranDinas';
import { mapTripToSuratTugasDraft } from '@/features/dinas/pengajuan/hooks/mapTripToSuratTugasDraft';

import {
  patchSignerBox,
  fullNameSimple,
  pickCompany,
  pickDept,
  pickPos,
  safeText,
} from '../utils/trip-signer';
import { useFinanceApprovalFlags } from '../hooks/useFinanceApprovalFlags';

function guessMime(url?: string) {
  const u = (url || '').toLowerCase();
  if (u.endsWith('.pdf')) return 'application/pdf';
  if (u.endsWith('.png')) return 'image/png';
  if (u.endsWith('.jpg') || u.endsWith('.jpeg')) return 'image/jpeg';
  if (u.endsWith('.webp')) return 'image/webp';
  return '';
}

const SPACES_BASE = HRIS_CDN_BASE;
function toPublicUrlMaybe(url: string) {
  const raw = safeText(url);
  if (!raw) return '';
  if (raw.startsWith('http://') || raw.startsWith('https://')) return raw;
  return `${SPACES_BASE}/${raw.replace(/^\/+/, '')}`;
}

function pickAdvance(trip: any) {
  return (
    trip?.advance ||
    trip?.trip_advance ||
    (Array.isArray(trip?.trip_advances) ? trip.trip_advances?.[0] : null) ||
    null
  );
}

export default function FinancePrintPreview({
  trip,
  signer,
}: {
  trip: BusinessTrip;
  signer: { requester: any; manager: any; hr: any; finance: any };
}) {
  const { approvedFinance } = useFinanceApprovalFlags(trip);

  const suratDraft = useMemo(() => {
    let draft: any = mapTripToSuratTugasDraft(trip as any);

    if (signer.requester) {
      draft = patchSignerBox(draft, 'requester', {
        name: fullNameSimple(signer.requester),
        department: pickDept(signer.requester),
        position: pickPos(signer.requester),
        company: pickCompany(signer.requester),
      });
    }

    if (signer.manager) {
      draft = patchSignerBox(draft, 'manager', {
        name: fullNameSimple(signer.manager),
        department: pickDept(signer.manager),
        position: pickPos(signer.manager),
        company: pickCompany(signer.manager),
      });
    }

    if (signer.hr) {
      draft = patchSignerBox(draft, 'hc', {
        name: fullNameSimple(signer.hr),
        department: pickDept(signer.hr),
        position: pickPos(signer.hr),
        company: pickCompany(signer.hr),
      });
    }

    // finance: tampil kalau approvedFinance true (walau approvals table kosong)
    if (approvedFinance && signer.finance) {
      // kalau BE punya finance_qr_url, inject ke semua key umum
      const q =
        safeText((trip as any)?.finance_qr_url) ||
        safeText((trip as any)?.finance_qr) ||
        safeText((trip as any)?.finance_qr_value) ||
        '';

      draft = patchSignerBox(draft, 'finance', {
        name: fullNameSimple(signer.finance),
        department: pickDept(signer.finance),
        position: pickPos(signer.finance),
        company: pickCompany(signer.finance),
        qr: q,
        qr_url: q,
        qrUrl: q,
        qr_value: q,
        qrValue: q,
      });
    }

    return draft;
  }, [trip, signer, approvedFinance]);

  const lampiranDraft = useMemo(() => {
    const t: any = trip as any;
    const td: any = t?.trip_detail ?? null;

    const needsCashAdvance =
      !!td?.needs_cash_advance ||
      !!td?.needsCashAdvance ||
      !!t?.needs_cash_advance ||
      !!t?.needsCashAdvance;

    const advance = pickAdvance(t);
    const items =
      (Array.isArray(advance?.items) && advance.items) ||
      (Array.isArray(advance?.advance_items) && advance.advance_items) ||
      (Array.isArray(advance?.detail_items) && advance.detail_items) ||
      [];

    const advanceTotalRaw =
      (typeof advance?.grand_total === 'number' ? Number(advance.grand_total || 0) : 0) ||
      (typeof td?.grand_total === 'number' ? Number(td.grand_total || 0) : 0) ||
      items.reduce(
        (acc: number, it: any) => acc + (Number(it?.amount ?? it?.requested_amount ?? 0) || 0),
        0
      );

    const money = (v: any) => {
      const n = Number(v);
      if (!Number.isFinite(n)) return '-';
      return new Intl.NumberFormat('id-ID').format(n);
    };

    return {
      needsCashAdvance,
      advanceItems: (items || []).map((it: any, idx: number) => ({
        id: String(it?.id ?? it?.item_id ?? idx),
        label: safeText(it?.label || it?.name || '-'),
        amount: Number(it?.amount ?? it?.value ?? it?.requested_amount ?? 0),
        approved_amount: it?.approved_amount,
        realized_amount: it?.realized_amount,
        paid_amount: it?.paid_amount,
        paid_by: it?.paid_by,
      })),
      advanceTotal: `Rp ${money(advanceTotalRaw)}`,
    };
  }, [trip]);

  const attachments = useMemo(() => {
    const base: any = trip as any;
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
        const rawUrl = String(
          x?.url ?? x?.file_url ?? x?.fileUrl ?? x?.path ?? x?.public_url ?? ''
        );
        const url = toPublicUrlMaybe(rawUrl);
        return {
          url,
          name: x?.filename ?? x?.name ?? x?.original_name ?? `Lampiran ${idx + 1}`,
          mime: x?.mime ?? x?.mime_type ?? x?.content_type ?? x?.mimetype ?? guessMime(url),
        };
      })
      .filter((x: any) => !!x.url);
  }, [trip]);

  const report = useMemo(() => {
    const r = (trip as any)?.report ?? (trip as any)?.trip_report ?? null;
    if (!r) return undefined;
    return { summary: r?.summary ?? '', detail: r?.detail ?? r?.note ?? '' };
  }, [trip]);

  return (
    <div className="bg-white px-4 py-6 sm:px-10 sm:py-10">
      <FormCetakSuratTugas draft={suratDraft as any} />
      <FormLampiranDinas
        draft={lampiranDraft as any}
        attachments={attachments}
        report={report}
        editableNotes={false}
      />
    </div>
  );
}
