// src/utils/cdn.ts
export function cdnUrl(path?: string | null) {
  if (!path) return '';
  if (/^https?:\/\//i.test(path)) return path;

  const baseRaw = process.env.NEXT_PUBLIC_HRIS_CDN_BASE || '';
  const base = baseRaw.replace(/\/+$/, '');
  let rel = String(path).replace(/^\/+/, '');

  const bucket = base.split('/').pop() || '';
  if (bucket && rel.startsWith(bucket + '/')) {
    rel = rel.slice(bucket.length + 1);
  }

  return base ? `${base}/${rel}` : `/${rel}`;
}
