export function formatIDR(value: number | string | null | undefined) {
  if (value === null || value === undefined || value === '') return '';

  const number = typeof value === 'number' ? value : Number(String(value).replace(/[^\d]/g, ''));

  if (Number.isNaN(number)) return '';

  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(number);
}

export function parseIDR(value: string) {
  return Number(value.replace(/[^\d]/g, '')) || 0;
}
