import { HRIS_CDN_BASE } from '@/config-global';
// ui-hris/src/features/dinas/pengajuan/utils/businessTrip.format.ts

export const SPACES_BASE = HRIS_CDN_BASE;

export function safeText(v: any) {
  return String(v ?? '').trim();
}

export function up(v: any) {
  return String(v ?? '')
    .trim()
    .toUpperCase();
}

export function pickErrorMessage(e: any) {
  return e?.response?.data?.message || e?.response?.data?.error || e?.message || 'Request gagal';
}

export function keyById<T extends { id?: string | null }>(arr: T[]) {
  const m = new Map<string, T>();
  (arr || []).forEach((x) => {
    const id = String(x?.id || '');
    if (id) m.set(id, x);
  });
  return m;
}

export function toPublicUrlMaybe(url: string) {
  const raw = safeText(url);
  if (!raw) return '';
  if (raw.startsWith('http://') || raw.startsWith('https://')) return raw;
  return `${SPACES_BASE}/${raw.replace(/^\/+/, '')}`;
}

export function guessMime(url?: string) {
  const u = (url || '').toLowerCase();
  if (u.endsWith('.pdf')) return 'application/pdf';
  if (u.endsWith('.png')) return 'image/png';
  if (u.endsWith('.jpg') || u.endsWith('.jpeg')) return 'image/jpeg';
  if (u.endsWith('.webp')) return 'image/webp';
  return '';
}

export function fmtDateTimeID(iso: string) {
  const s = safeText(iso);
  if (!s) return '-';
  const d = new Date(s);
  if (isNaN(d.getTime())) return s;

  const date = new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d);

  const time = new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);

  return `${date} ${time}`;
}

export function toNum(v: any) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

export function pickFirst(...vals: any[]) {
  for (const v of vals) {
    if (v === 0) return 0;
    if (v !== null && v !== undefined && String(v).trim() !== '') return v;
  }
  return undefined;
}

export function normalizeAdvanceItems(rawItems: any[]) {
  return (rawItems || []).map((it: any, idx: number) => {
    const requested = toNum(
      pickFirst(it?.amount, it?.requested_amount, it?.request_amount, it?.pengajuan, it?.value)
    );

    const approved = pickFirst(
      it?.approved_amount,
      it?.amount_approved,
      it?.approved,
      it?.disetujui,
      it?.hr_approved_amount,
      it?.manager_approved_amount
    );

    const realized = pickFirst(
      it?.realization_amount,
      it?.realized_amount,
      it?.realisasi,
      it?.actual_amount
    );

    const paid = pickFirst(it?.paid_amount, it?.amount_paid, it?.jumlah_dibayarkan, it?.paid);

    const paidBy = pickFirst(it?.paid_by_name, it?.paid_by, it?.dibayarkan_oleh, it?.paidBy) ?? '';

    return {
      id: String(it?.id ?? idx),
      label: safeText(it?.label || it?.name || '-'),
      amount: requested,
      approved_amount: approved === undefined ? undefined : toNum(approved),
      realization_amount: realized === undefined ? undefined : toNum(realized),
      paid_amount: paid === undefined ? undefined : toNum(paid),
      paid_by: safeText(paidBy),
    };
  });
}

export function sumCol(items: any[], key: string) {
  return (items || []).reduce((acc, it) => acc + toNum(it?.[key]), 0);
}

export function fmtIDR(n: number) {
  const x = Number.isFinite(n) ? n : 0;
  try {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(x);
  } catch {
    return `Rp ${x}`;
  }
}

export function fmtDateIDLong(dateLike: any) {
  const s = safeText(dateLike);
  if (!s) return '-';

  // ambil YYYY-MM-DD dari ISO/string lain
  const datePart = s.includes('T') ? s.split('T')[0] : s.slice(0, 10);
  const d = new Date(`${datePart}T00:00:00`);
  if (isNaN(d.getTime())) return datePart;

  // contoh: 5 Januari 2026
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(d);
}

export function fmtDateRangeIDLong(start: any, end: any) {
  const a = fmtDateIDLong(start);
  const b = fmtDateIDLong(end);

  if (!a || a === '-') return '-';
  if (!b || b === '-' || a === b) return a;

  return `${a} s/d ${b}`;
}

export function extractHHmm(v: any): string {
  const s = safeText(v);
  if (!s) return '';
  if (/^\d{2}:\d{2}$/.test(s)) return s;

  if (s.includes('T')) {
    const t = s.split('T')[1] || '';
    const hhmmss = t.replace('Z', '').split(/[.+-]/)[0] || '';
    const hhmm = hhmmss.slice(0, 5);
    return /^\d{2}:\d{2}$/.test(hhmm) ? hhmm : '';
  }
  return '';
}

/**
 * Merge yyyy-mm-dd + HH:mm to ISO (local date base)
 */
export function mergeDateAndTimeToISO(dateISO: string, hhmm: string): string {
  const datePart = safeText(dateISO).slice(0, 10);
  if (!datePart) return '';
  const t = safeText(hhmm);
  if (!t) return '';

  const [h, m] = t.split(':').map((x) => Number(x));
  if (!Number.isFinite(h) || !Number.isFinite(m)) return '';

  const d = new Date(`${datePart}T00:00:00`);
  d.setHours(h, m, 0, 0);
  return d.toISOString();
}

export function calcDistanceKm(odoStart: any, odoEnd: any) {
  const a = Number(odoStart);
  const b = Number(odoEnd);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return b - a;
}

export function formatDriverName(driver: any, fallbackId?: string) {
  const name =
    safeText([driver?.first_name, driver?.last_name].filter(Boolean).join(' ')) ||
    safeText(driver?.full_name) ||
    safeText(driver?.name) ||
    '';
  return name || safeText(fallbackId) || '-';
}
