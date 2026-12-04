export function formatToTimeString(value?: string) {
  if (!value) return '';
  const date = new Date(value);
  if (!isNaN(date.getTime())) {
    const hh = String(date.getUTCHours()).padStart(2, '0');
    const mm = String(date.getUTCMinutes()).padStart(2, '0');
    return `${hh}:${mm}`; // HANYA HH:MM
  }
  return value; // fallback
}

export function formatToDateString(value?: string) {
  if (!value) return '';

  const date = new Date(value);
  if (!isNaN(date.getTime())) {
    return date.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    });
  }

  return value;
}

export function formatIDR(v?: number) {
  if (typeof v !== 'number') return '—';
  return `Rp ${v.toLocaleString('id-ID')}`;
}
export function formatTB(tb?: number, bb?: number) {
  if (!tb && !bb) return '—';
  return `${tb ?? '-'} cm / ${bb ?? '-'} kg`;
}
export function formatRTRW(rt?: string | null, rw?: string | null) {
  if (!rt && !rw) return '—';
  return `${rt ?? '-'} / ${rw ?? '-'}`;
}

export function mask(v?: string | null) {
  if (!v) return '—';
  const s = v.replace(/\s+/g, '');
  if (s.length <= 4) return v;
  return `${'•'.repeat(Math.max(0, s.length - 4))}${s.slice(-4)}`;
}
