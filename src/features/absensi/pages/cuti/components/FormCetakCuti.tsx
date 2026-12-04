'use client';

import Image from 'next/image';

export type CutiIdentity = {
  name: string;
  division: string;
  position: string;
  businessUnit: string;
  signatureUrl?: string | null; // karyawan
};

export type CutiPrintData = {
  jenis: string;

  // legacy range
  startDate: string;
  endDate: string;

  // optional (old)
  backDate?: string;

  // ✅ NEW: mode tanggal terpilih (non-consecutive)
  selectedDates?: string[]; // ISO strings / "YYYY-MM-DD"

  totalDays: number;
  reason: string;
  printedDate: string;
  leaveId: string;

  managerName?: string;
  managerApproved?: boolean;
  hrName?: string;
  hrApproved?: boolean;

  requesterSignatureUrl?: string | null;
  managerSignatureUrl?: string | null;
  hrSignatureUrl?: string | null;
};

function fmtID(iso?: string | null) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(+d)) return '';
  const dd = `${d.getDate()}`.padStart(2, '0');
  const mm = `${d.getMonth() + 1}`.padStart(2, '0');
  const yy = d.getFullYear();
  return `${dd}/${mm}/${yy}`;
}

function toIsoLocalMidnightIfDateOnly(v: string) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return `${v}T00:00:00`;
  return v;
}

function uniqSortIsoDates(list: string[]) {
  const uniq = Array.from(new Set(list.filter(Boolean)));
  uniq.sort((a, b) => new Date(a).getTime() - new Date(b).getTime());
  return uniq;
}

function sameMonthYear(dates: string[]) {
  if (dates.length <= 1) return true;
  const d0 = new Date(dates[0]);
  const m0 = d0.getMonth();
  const y0 = d0.getFullYear();
  return dates.every((x) => {
    const dx = new Date(x);
    return dx.getMonth() === m0 && dx.getFullYear() === y0;
  });
}

function monthYearID(dateIso: string) {
  const d = new Date(dateIso);
  return new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(d);
}

function formatSelectedDatesSmart(dates: string[]) {
  const list = uniqSortIsoDates(dates.map(toIsoLocalMidnightIfDateOnly));
  if (list.length === 0) return '';

  if (sameMonthYear(list)) {
    const days = list.map((x) => String(new Date(x).getDate()));
    return `${days.join(', ')} ${monthYearID(list[0])}`;
  }

  return list.map((x) => fmtID(x)).join(', ');
}

type Props = {
  identity: CutiIdentity;
  data: CutiPrintData;
};

export default function FormCetakCuti({ identity, data }: Props) {
  const printed = fmtID(data.printedDate);

  const employeeSigUrl = identity.signatureUrl || data.requesterSignatureUrl || null;
  const managerSigUrl = data.managerApproved ? (data.managerSignatureUrl ?? null) : null;
  const hrSigUrl = data.hrApproved ? (data.hrSignatureUrl ?? null) : null;

  const pickedLabel = data.selectedDates?.length
    ? formatSelectedDatesSmart(data.selectedDates)
    : '';
  const hasPicked = !!pickedLabel;

  const start = fmtID(data.startDate);
  const end = fmtID(data.endDate);

  const totalDays = hasPicked ? data.selectedDates!.length : data.totalDays || 0;

  const periode = hasPicked
    ? `${pickedLabel} (${totalDays} hari)`
    : start && end
      ? `${start} s/d ${end} (${totalDays} hari)`
      : start || end || '—';

  return (
    <div className="mx-auto max-w-[794px] rounded-2xl border border-slate-300 bg-white p-6 text-[13px] text-black shadow-sm print:rounded-none print:border-0 print:p-0">
      {/* Header logo */}
      <div className="mb-3 grid grid-cols-3 items-center">
        <div className="h-10 w-28">
          <Image
            src="/branding/jkerp-mark.png"
            alt="JKerp"
            width={112}
            height={40}
            className="h-10 w-28 object-contain"
          />
        </div>
        <div className="text-center">
          <div className="font-bold tracking-wide">JKerp</div>
          <div className="-mt-1 text-xs">PERUSAHAAN DEMO</div>
        </div>
        <div className="ml-auto h-10 w-28">
          <Image
            src="/branding/jkerp-mark.png"
            alt="IC"
            width={112}
            height={40}
            className="h-10 w-28 object-contain"
          />
        </div>
      </div>

      <div className="text-center text-[13px] font-semibold underline">
        FORMULIR PERMOHONAN CUTI KARYAWAN
      </div>

      {/* Identitas */}
      <div className="mt-4 space-y-2 text-[13px]">
        {[
          ['Nama', identity.name || '—'],
          ['Divisi', identity.division || '—'],
          ['Jabatan', identity.position || '—'],
          ['Business Units', identity.businessUnit || '—'],
          ['Jenis Cuti', data.jenis || 'Cuti'],
          ['Periode Cuti', periode],
          // ✅ "Masuk Kerja" DIHAPUS
        ].map(([k, v]) => (
          <div key={k as string} className="flex min-w-0 gap-2">
            <div className="w-40 shrink-0">{k}</div>
            <div>:</div>
            <div className="min-w-0 grow border-b border-dotted border-black [overflow-wrap:anywhere] break-words whitespace-pre-wrap">
              {v}
            </div>
          </div>
        ))}
      </div>

      {/* Keterangan */}
      <div className="mt-3">
        <div className="text-[13px]">Keterangan/alasan</div>
        <div className="mt-1 min-h-[92px] rounded-md border border-dashed border-black/60 p-2 leading-5 whitespace-pre-wrap">
          {data.reason || ' '}
        </div>
      </div>

      {/* Teks bawah */}
      <div className="mt-4 text-[12.5px]">
        Demikian formulir ini saya ajukan dan saya setuju serta menerima konsekuensi terhadap
        peraturan perusahaan yang berlaku.
      </div>
      <div className="mt-2 text-[12.5px]">Tangerang, {printed}</div>

      {/* Tanda tangan */}
      <div className="mt-5 grid grid-cols-3 gap-3 text-center text-[12.5px]">
        {/* Karyawan */}
        <div className="flex flex-col rounded-md border px-2 pt-2 pb-3">
          <div className="mb-1 text-[11px] text-slate-600">QR / tanda tangan karyawan</div>
          <div className="relative mx-auto mb-3 h-32 w-32 border border-dashed border-slate-300">
            {employeeSigUrl && (
              <Image
                src={employeeSigUrl}
                alt="TTD Karyawan"
                fill
                className="object-contain p-2"
                sizes="128px"
                unoptimized
              />
            )}
          </div>
          <div className="mt-auto border-t border-dotted border-black/70 pt-1">
            {identity.name || '\u00A0'}
          </div>
          <div className="mt-1 text-[11px] text-gray-600">Karyawan</div>
        </div>

        {/* Atasan langsung */}
        <div className="flex flex-col rounded-md border px-2 pt-2 pb-3">
          <div className="mb-1 text-[11px] text-slate-600">
            {data.managerApproved ? 'Disetujui' : 'Menunggu persetujuan'}
            <div className="text-[10px] text-slate-400">(Atasan langsung)</div>
          </div>
          <div className="relative mx-auto mb-3 h-32 w-32 border border-dashed border-slate-300">
            {managerSigUrl && (
              <Image
                src={managerSigUrl}
                alt="TTD Atasan Langsung"
                fill
                className="object-contain p-2"
                sizes="128px"
                unoptimized
              />
            )}
          </div>
          <div className="mt-auto border-t border-dotted border-black/70 pt-1">
            {data.managerName || '\u00A0'}
          </div>
          <div className="mt-1 text-[11px] text-gray-600">Atasan Langsung</div>
        </div>

        {/* Human Capital */}
        <div className="flex flex-col rounded-md border px-2 pt-2 pb-3">
          <div className="mb-1 text-[11px] text-slate-600">
            {data.hrApproved ? 'Disetujui' : 'Menunggu persetujuan'}
            <div className="text-[10px] text-slate-400">(Human Capital)</div>
          </div>
          <div className="relative mx-auto mb-3 h-32 w-32 border border-dashed border-slate-300">
            {hrSigUrl && (
              <Image
                src={hrSigUrl}
                alt="TTD Human Capital"
                fill
                className="object-contain p-2"
                sizes="128px"
                unoptimized
              />
            )}
          </div>
          <div className="mt-auto border-t border-dotted border-black/70 pt-1">
            {data.hrName || '\u00A0'}
          </div>
          <div className="mt-1 text-[11px] text-gray-600">Human Capital</div>
        </div>
      </div>

      <div className="mt-6 rounded-md bg-violet-100/60 p-3 text-center text-[11px]">
        Dokumen internal · Perusahaan Demo
      </div>
    </div>
  );
}
