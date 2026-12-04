export function exportCSV<T extends Record<string, any>>(rows: T[], filename = 'export.csv') {
  if (!Array.isArray(rows) || !rows.length) return;

  const headers = Object.keys(rows[0]);
  const escape = (v: any) => {
    const s = v ?? '';
    const str = typeof s === 'string' ? s : JSON.stringify(s);
    return `"${str.replace(/"/g, '""')}"`;
  };

  const csv = [
    headers.join(','),
    ...rows.map((r) => headers.map((h) => escape(r[h])).join(',')),
  ].join('\r\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
