// ui-hris/src/features/dinas/pengajuan/components/add/FormCetakSuratTugas.tsx
'use client';

import React, { memo, useMemo } from 'react';
import Image from 'next/image';

type Logos = { left: string; right: string };
type TripQrRole = 'EMPLOYEE' | 'MANAGER' | 'HC' | 'FINANCE';

export type DraftLike = {
  tripId?: string;
  printedDate: string;

  typeName?: string;
  typeCode?: string;

  pengajuName?: string;
  pengajuDivision?: string;
  pengajuPosition?: string;
  pengajuBusinessUnit?: string;

  atasanName?: string;
  atasanDivision?: string;
  atasanPosition?: string;
  atasanBusinessUnit?: string;

  picName?: string;
  picDivision?: string;
  picPosition?: string;
  picBusinessUnit?: string;

  assigneeDivision?: string;
  assigneePosition?: string;
  assigneeBusinessUnit?: string;

  memberNames?: string[];
  assigneeNames?: string;

  startDate: string;
  endDate: string;
  startTime?: string;
  endTime?: string;
  destination: string;
  note: string;

  needsVehicle: boolean;
  needsCashAdvance: boolean;

  hcName?: string;
  hcDivision?: string;
  hcPosition?: string;
  hcBusinessUnit?: string;

  financeName?: string;
  financeDivision?: string;
  financePosition?: string;
  financeBusinessUnit?: string;

  /**
   * ✅ Finance approval bisa datang dari approvals[] ATAU dari trip_advances.approved_by*
   * Jadi kita sediakan field fallback ini supaya QR Finance bisa keisi.
   */
  financeApprovedById?: string;
  financeApprovedByFirstName?: string;
  financeApprovedByLastName?: string;

  approvedManager?: boolean;
  approvedHC?: boolean;
  approvedFinance?: boolean;

  __qr_visibility?: {
    manager?: boolean;
    hc?: boolean;
    finance?: boolean;
  };
};

type Props = {
  logos?: Logos;
  draft: DraftLike | null;
};

const DEFAULT_LOGOS: Logos = {
  left: '/branding/jkerp-mark.png',
  right: '/branding/jkerp-mark.png',
};

function safeText(v: any): string {
  return String(v ?? '').trim();
}

function joinNames(names: string[]) {
  const clean = (names || []).map((x) => String(x || '').trim()).filter(Boolean);
  return clean.join(', ');
}

function buildTripQrUrl(tripId?: string, role?: TripQrRole): string | null {
  if (!tripId) return null;

  const base =
    (process.env.NEXT_PUBLIC_APP_URL as string | undefined) ||
    (typeof window !== 'undefined' ? window.location.origin : '');

  if (!base) return null;

  const target = `${base}/dinas/pengajuan/${encodeURIComponent(
    tripId
  )}?from=qr&role=${encodeURIComponent(role || 'EMPLOYEE')}`;

  return `https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${encodeURIComponent(
    target
  )}`;
}

function QrBox({
  role,
  name,
  qr,
  waitingLabel = 'Menunggu approval',
}: {
  role: string;
  name: string;
  qr: string | null;
  waitingLabel?: string;
}) {
  const displayName = safeText(name);

  return (
    <div className="flex min-h-[170px] flex-col items-center justify-between rounded-md border border-gray-600 px-3 py-4">
      {qr ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={String(qr)}
          alt={`QR ${role}`}
          className="mb-2 h-[95px] w-[95px] object-contain"
        />
      ) : (
        <div className="mb-2 flex h-[95px] w-[95px] items-center justify-center rounded border border-dashed border-gray-300 text-[11px] text-gray-400">
          {waitingLabel}
        </div>
      )}

      <div className="mt-3 w-full border-t border-dotted border-black pt-1">
        {displayName || '........................................'}
      </div>
      <div className="text-[11px] text-gray-600">{role}</div>
    </div>
  );
}

/** INNER: draft pasti ada → hook aman dipakai */
function FormCetakSuratTugasPrint({ logos, draft }: { logos: Logos; draft: DraftLike }) {
  const dash = '........................................';

  const {
    tripId,
    printedDate,
    typeName,

    pengajuName,

    atasanName,
    atasanDivision,
    atasanPosition,
    atasanBusinessUnit,

    picName,
    picDivision,
    picPosition,
    picBusinessUnit,

    assigneeDivision,
    assigneePosition,
    assigneeBusinessUnit,

    memberNames,
    assigneeNames,

    startDate,
    endDate,
    startTime,
    endTime,
    destination,
    note,

    needsVehicle,
    needsCashAdvance,

    hcName,

    // finance primary
    financeName,
    // finance fallback from trip_advances
    financeApprovedById,
    financeApprovedByFirstName,
    financeApprovedByLastName,

    approvedManager,
    approvedHC,
    approvedFinance,
    __qr_visibility,
  } = draft;

  // Atasan
  const signerName = safeText(atasanName) || '-';
  const signerDivision = safeText(atasanDivision) || '-';
  const signerPosition = safeText(atasanPosition) || '-';
  const signerBU = safeText(atasanBusinessUnit) || '-';

  // Menugaskan kepada
  const assigneesName =
    safeText(assigneeNames) ||
    (Array.isArray(memberNames) && memberNames.length ? joinNames(memberNames) : '') ||
    safeText(picName) ||
    '-';

  const assigneesDivision = safeText(assigneeDivision) || safeText(picDivision) || '-';
  const assigneesPosition = safeText(assigneePosition) || safeText(picPosition) || '-';
  const assigneesBU = safeText(assigneeBusinessUnit) || safeText(picBusinessUnit) || '-';

  // ✅ resolve finance name: prefer financeName, fallback to approved_by_first/last
  const financeNameResolved = useMemo(() => {
    const direct = safeText(financeName);
    if (direct) return direct;

    const fn = safeText(financeApprovedByFirstName);
    const ln = safeText(financeApprovedByLastName);
    const full = safeText([fn, ln].filter(Boolean).join(' '));
    return full;
  }, [financeName, financeApprovedByFirstName, financeApprovedByLastName]);

  // ✅ visibility
  const vManager =
    typeof approvedManager === 'boolean' ? approvedManager : !!__qr_visibility?.manager;

  const vHC = typeof approvedHC === 'boolean' ? approvedHC : !!__qr_visibility?.hc;

  /**
   * Finance: kalau tidak ada approvals FINANCE, kita anggap "approved" kalau:
   * - approvedFinance === true
   * - atau punya financeApprovedById / financeNameResolved (datang dari trip_advances)
   */
  const vFinance =
    typeof approvedFinance === 'boolean'
      ? approvedFinance
      : !!__qr_visibility?.finance || !!financeApprovedById || !!financeNameResolved;

  // memo QR (stable)
  const { qrPengaju, qrAtasan, qrHC, qrFinance } = useMemo(() => {
    return {
      qrPengaju: buildTripQrUrl(tripId, 'EMPLOYEE'),
      qrAtasan: vManager ? buildTripQrUrl(tripId, 'MANAGER') : null,
      qrHC: vHC ? buildTripQrUrl(tripId, 'HC') : null,
      qrFinance: vFinance ? buildTripQrUrl(tripId, 'FINANCE') : null,
    };
  }, [tripId, vManager, vHC, vFinance]);

  const hcSignerName = vHC ? safeText(hcName) || dash : dash;
  const financeSignerName = vFinance ? financeNameResolved || dash : dash;

  return (
    <div
      id="print-area"
      className="print-page mx-auto w-full max-w-[830px] rounded-xl bg-white text-black shadow-sm"
    >
      <div className="mb-4 grid grid-cols-[1fr_auto_1fr] items-center">
        <div className="h-14 w-36">
          <Image
            src={logos.left}
            alt="Logo kiri"
            width={144}
            height={56}
            className="h-14 w-36 object-contain"
            priority
          />
        </div>

        <div className="text-center">
          <div className="text-[22px] font-semibold tracking-wide">JKerp</div>
          <div className="-mt-0.5 text-[22px]">PERUSAHAAN DEMO</div>
        </div>

        <div className="ml-auto h-14 w-36">
          <Image
            src={logos.right}
            alt="Logo kanan"
            width={144}
            height={56}
            className="h-14 w-36 object-contain"
            priority
          />
        </div>
      </div>

      <div className="mb-1 text-center text-[15px] font-semibold underline">
        SURAT TUGAS / PERJALANAN DINAS
      </div>

      <div className="text-muted-foreground text-center text-[15px]">{typeName || '-'}</div>

      {/* ATASAN */}
      <div className="mt-5 space-y-2 text-[13px]">
        <div className="flex gap-2">
          <div className="w-[240px]">Saya yang bertanda tangan di bawah ini,</div>
        </div>

        {[
          ['Nama', signerName],
          ['Divisi', signerDivision],
          ['Jabatan', signerPosition],
          ['Business Unit / Company', signerBU],
        ].map(([label, value]) => (
          <div key={label} className="flex gap-2">
            <div className="w-44">{label}</div>
            <div>:</div>
            <div className="grow border-b border-dotted border-black">{value}</div>
          </div>
        ))}
      </div>

      {/* MENUGASKAN */}
      <div className="mt-5 space-y-2 text-[13px]">
        <div className="flex gap-2">
          <div className="w-44">Menugaskan kepada</div>
          <div>:</div>
        </div>

        {[
          ['Nama', assigneesName],
          ['Divisi', assigneesDivision],
          ['Jabatan', assigneesPosition],
          ['Business Unit / Company', assigneesBU],
        ].map(([label, value]) => (
          <div key={label} className="flex gap-2">
            <div className="w-44">{label}</div>
            <div>:</div>
            <div className="grow border-b border-dotted border-black whitespace-pre-wrap">
              {value}
            </div>
          </div>
        ))}
      </div>

      {/* DETAIL */}
      <div className="mt-5 space-y-2 text-[13px]">
        {[
          ['Periode', `${startDate || '-'} s/d ${endDate || '-'}`],
          ['Jam', `${startTime || '-'} s/d ${endTime || '-'}`],
          ['Tujuan', destination || '-'],
          ['Agenda / Catatan', note || '-'],
          ['Kendaraan Perusahaan', needsVehicle ? 'Ya' : 'Tidak'],
          ['Butuh Biaya', needsCashAdvance ? 'Ya' : 'Tidak'],
        ].map(([label, value]) => (
          <div key={label} className="flex gap-2">
            <div className="w-44">{label}</div>
            <div>:</div>
            <div className="grow border-b border-dotted border-black whitespace-pre-wrap">
              {value}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-5 text-[12.5px] leading-relaxed">
        Demikian surat tugas dinas ini diberikan agar dapat dilaksanakan dengan penuh tanggung
        jawab. Setelah selesai melaksanakan, wajib menyerahkan laporan tertulis kepada pimpinan.
      </div>

      <div className="mt-2 text-[12.5px]">Tangerang, {printedDate}</div>

      {/* QR */}
      <div className="avoid-break mt-6 grid grid-cols-4 gap-3 text-center text-[12.5px]">
        <QrBox
          role="Pengaju"
          name={pengajuName || dash}
          qr={qrPengaju}
          waitingLabel="QR / Barcode"
        />
        <QrBox role="Atasan" name={signerName !== '-' ? signerName : dash} qr={qrAtasan} />
        <QrBox role="Human Capital" name={hcSignerName} qr={qrHC} />
        <QrBox role="Finance" name={financeSignerName} qr={qrFinance} />
      </div>

      <div className="mt-6 bg-black/[0.05] p-3 text-center text-[10px]">
        Dokumen internal · Perusahaan Demo
      </div>
    </div>
  );
}

const MemoPrint = memo(FormCetakSuratTugasPrint);

/** OUTER: boleh early return karena TANPA hook */
export default function FormCetakSuratTugas({ logos = DEFAULT_LOGOS, draft }: Props) {
  if (!draft) {
    return (
      <div
        id="print-area"
        className="text-muted-foreground mx-auto flex min-h-[260mm] w-full max-w-[830px] items-center justify-center rounded-xl border bg-white p-10 text-sm shadow-sm print:rounded-none print:border-0 print:shadow-none"
      >
        Isi form pengajuan dinas di atas untuk melihat preview.
      </div>
    );
  }

  return <MemoPrint logos={logos} draft={draft} />;
}
