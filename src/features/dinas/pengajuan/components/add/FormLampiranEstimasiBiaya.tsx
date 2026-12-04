// ui-hris/src/features/dinas/pengajuan/components/add/FormLampiranEstimasiBiaya.tsx
'use client';

import type { AdvanceItem } from '../../hooks/useAddPengajuanDinas';

function fmtIDR(n: number): string {
  const x = Number.isFinite(n) ? n : 0;
  try {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(x);
  } catch {
    return `Rp ${x}`;
  }
}

function toNumberSafe(v: any): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

type Row = {
  id: string;
  label: string;
  requested: number; // Pengajuan
  approved: number; // Disetujui
  realized: number; // Realisasi
  diff: number; // Selisih (Realisasi - Disetujui / fallback Pengajuan)
};

export default function FormLampiranEstimasiBiaya({ items }: { items: AdvanceItem[] }) {
  const rows: Row[] = (items || []).slice(0, 10).map((it, idx) => {
    const id = String(
      (it as any)?.id ?? (it as any)?.item_id ?? `${String((it as any)?.label || '-')}-${idx}`
    );

    const requested = toNumberSafe((it as any)?.amount ?? (it as any)?.requested_amount);
    const approved = toNumberSafe((it as any)?.approved_amount);
    const realized = toNumberSafe((it as any)?.realized_amount ?? (it as any)?.realization_amount);

    // basis selisih: approved kalau ada, else requested
    const base = approved > 0 ? approved : requested;
    const diff = realized - base;

    return {
      id,
      label: String((it as any)?.label || '-').trim() || '-',
      requested,
      approved,
      realized,
      diff,
    };
  });

  const totalRequested = rows.reduce((acc, r) => acc + toNumberSafe(r.requested), 0);
  const totalApproved = rows.reduce((acc, r) => acc + toNumberSafe(r.approved), 0);
  const totalRealized = rows.reduce((acc, r) => acc + toNumberSafe(r.realized), 0);
  const totalDiff = rows.reduce((acc, r) => acc + toNumberSafe(r.diff), 0);

  // grand total tetap mengikuti pola yang “masuk akal” buat lampiran:
  // Realisasi > Disetujui > Pengajuan
  const grandTotal =
    totalRealized > 0 ? totalRealized : totalApproved > 0 ? totalApproved : totalRequested;

  const cols = [
    { key: 'label', width: '32%' },
    { key: 'requested', width: '17%' },
    { key: 'approved', width: '17%' },
    { key: 'realized', width: '17%' },
    { key: 'diff', width: '17%' },
  ] as const;

  const fmtSigned = (n: number) => {
    if (!Number.isFinite(n) || n === 0) return '-';
    const sign = n > 0 ? '+' : '-';
    return `${sign} ${fmtIDR(Math.abs(n))}`;
  };

  return (
    <div className="rounded-md p-4 text-black">
      <div className="mb-2 text-[12.5px] font-semibold">Lampiran Estimasi Biaya</div>

      <div className="overflow-hidden rounded-md border border-black/80">
        <table className="w-full table-fixed border-collapse text-[11px]">
          <colgroup>
            {cols.map((c) => (
              <col key={c.key} style={{ width: c.width }} />
            ))}
          </colgroup>

          <thead>
            <tr className="border-b border-black/80 bg-black/90 text-white/80">
              <th className="px-3 py-3 text-left align-middle font-semibold">LABEL</th>
              <th className="px-2 py-3 text-center align-middle font-semibold">Pengajuan</th>
              <th className="px-2 py-3 text-center align-middle font-semibold">Disetujui</th>
              <th className="px-2 py-3 text-center align-middle font-semibold">Realisasi</th>
              <th className="px-2 py-3 text-center align-middle font-semibold">Selisih</th>
            </tr>
          </thead>

          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td className="px-3 py-3 text-slate-500" colSpan={5}>
                  -
                </td>
              </tr>
            ) : (
              rows.map((r) => (
                <tr key={r.id} className="border-b border-black/80">
                  <td className="px-3 py-3 align-middle">
                    <div className="truncate">{r.label}</div>
                  </td>

                  <td className="px-2 py-3 text-center align-middle font-medium">
                    {r.requested ? fmtIDR(r.requested) : '-'}
                  </td>

                  <td className="px-2 py-3 text-center align-middle font-medium">
                    {r.approved ? fmtIDR(r.approved) : '-'}
                  </td>

                  <td className="px-2 py-3 text-center align-middle font-medium">
                    {r.realized ? fmtIDR(r.realized) : '-'}
                  </td>

                  <td className="px-2 py-3 text-center align-middle font-semibold">
                    {fmtSigned(r.diff)}
                  </td>
                </tr>
              ))
            )}
          </tbody>

          <tfoot>
            <tr>
              <td className="px-3 py-3 text-[10px] text-slate-700" colSpan={2}>
                * Jika item lebih dari 10, sisanya tetap tersimpan di sistem (preview dibatasi).
              </td>

              <td className="px-2 py-3 text-center text-[10px] font-semibold">Grand Total</td>

              <td className="px-2 py-3 text-center font-semibold">{fmtIDR(grandTotal)}</td>

              <td className="px-2 py-3 text-center font-semibold">
                {totalDiff !== 0 ? fmtSigned(totalDiff) : '-'}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
