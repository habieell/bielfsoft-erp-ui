'use client';

const MONTH_LABELS_ID: Record<string, string> = {
  '01': 'Januari',
  '02': 'Februari',
  '03': 'Maret',
  '04': 'April',
  '05': 'Mei',
  '06': 'Juni',
  '07': 'Juli',
  '08': 'Agustus',
  '09': 'September',
  '10': 'Oktober',
  '11': 'November',
  '12': 'Desember',
};

export type ParsedIsoParts = {
  year: string;
  month: string;
  day: string;
  hour: string;
  minute: string;
  second: string;
};

export function parseIsoParts(value?: string | null): ParsedIsoParts | null {
  if (!value || typeof value !== 'string') return null;

  const [datePart, rawTimePart = ''] = value.trim().split('T');
  if (!datePart) return null;

  const [year = '', month = '', day = ''] = datePart.split('-');
  if (!year || !month || !day) return null;

  const cleanTime = rawTimePart.replace('Z', '').split('.')[0];
  const [hour = '00', minute = '00', second = '00'] = cleanTime.split(':');

  return {
    year,
    month,
    day,
    hour,
    minute,
    second,
  };
}

export function formatIsoTime(value?: string | null): string {
  const parts = parseIsoParts(value);
  if (!parts) return '-';

  return `${parts.hour}.${parts.minute}`;
}

export function formatIsoDate(value?: string | null): string {
  const parts = parseIsoParts(value);
  if (!parts) return '-';

  const monthLabel = MONTH_LABELS_ID[parts.month] || parts.month;

  return `${Number(parts.day)} ${monthLabel} ${parts.year}`;
}

export function formatIsoDateTime(value?: string | null): string {
  const parts = parseIsoParts(value);
  if (!parts) return '-';

  const monthLabel = MONTH_LABELS_ID[parts.month] || parts.month;

  return `${Number(parts.day)} ${monthLabel} ${parts.year} pukul ${parts.hour}.${parts.minute}`;
}

export function toDateInputValue(value?: string | null): string {
  const parts = parseIsoParts(value);
  if (!parts) return '';

  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function toTimeInputValue(value?: string | null): string {
  const parts = parseIsoParts(value);
  if (!parts) return '';

  return `${parts.hour}:${parts.minute}`;
}

export function formatDateLabelFromYmd(value?: string | null): string {
  if (!value) return '-';

  const [year = '', month = '', day = ''] = value.split('-');
  if (!year || !month || !day) return value;

  const monthLabel = MONTH_LABELS_ID[month] || month;

  return `${Number(day)} ${monthLabel} ${year}`;
}

export function getJakartaTodayYmd(): string {
  const now = new Date();

  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);

  const year = parts.find((part) => part.type === 'year')?.value || '';
  const month = parts.find((part) => part.type === 'month')?.value || '';
  const day = parts.find((part) => part.type === 'day')?.value || '';

  return `${year}-${month}-${day}`;
}

export function maskTimeInput(value?: string | null): string {
  const digits = String(value || '')
    .replace(/\D/g, '')
    .slice(0, 4);

  if (!digits) return '';
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
}

export function normalizeTimeValue(value?: string | null): string {
  const masked = maskTimeInput(value);
  if (!masked) return '';

  const [hourText = '', minuteText = ''] = masked.split(':');
  if (hourText.length < 2 || minuteText.length < 2) return masked;

  const hour = Math.min(Math.max(Number(hourText) || 0, 0), 23);
  const minute = Math.min(Math.max(Number(minuteText) || 0, 0), 59);

  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

export function isValidTimeValue(value?: string | null): boolean {
  if (!value) return false;
  if (!/^\d{2}:\d{2}$/.test(value)) return false;

  const [hourText, minuteText] = value.split(':');
  const hour = Number(hourText);
  const minute = Number(minuteText);

  if (Number.isNaN(hour) || Number.isNaN(minute)) return false;
  if (hour < 0 || hour > 23) return false;
  if (minute < 0 || minute > 59) return false;

  return true;
}
