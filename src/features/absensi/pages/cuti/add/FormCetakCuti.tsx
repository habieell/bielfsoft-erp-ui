// ui-hris/src/features/absensi/pages/cuti/components/add/FormCetakCuti.tsx
'use client';

import Image from 'next/image';

export type CutiPrintProfile = {
  name: string;
  division: string;
  position: string;
  businessUnit: string;
  /** Lokasi kantor untuk tanggal cetak (office.name dari /me) */
  officeName?: string;
  /** QR / tanda tangan default pemohon (kalau ada) */
  signatureUrl?: string;
};

export type CutiPrintData = {
  startDate: string;
  endDate: string;

  /** ✅ OPTIONAL: untuk multi dates selang-seling (misal: "01/02/2026, 03/02/2026, ...") */
  periodText?: string;

  days?: number;
  reason: string;
  typeName: string;
  leaveId?: string;

  managerApproved: boolean;
  managerName?: string;
  hrApproved: boolean;
  hrName?: string;

  jenis: string;
  totalDays?: number;
  printedDate: string;
};

type Logos = {
  left: string;
  mid?: string;
  right: string;
};

type Props = {
  logos?: Logos;
  profile: CutiPrintProfile;
  data: CutiPrintData;
  signatures?: {
    requester?: string;
    approver?: string;
    hr?: string;
  };
};

function buildQrUrl(leaveId?: string, role?: 'EMPLOYEE' | 'MANAGER' | 'HR'): string | null {
  if (!leaveId) return null;

  const base =
    (process.env.NEXT_PUBLIC_APP_URL as string | undefined) ||
    (typeof window !== 'undefined' ? window.location.origin : '');

  if (!base) return null;

  const target = `${base}/absensi/cuti/${encodeURIComponent(
    leaveId
  )}?from=qr&role=${encodeURIComponent(role || 'EMPLOYEE')}`;

  const encoded = encodeURIComponent(target);
  return `https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${encoded}`;
}

export default function FormCetakCuti({
  logos = { left: '/branding/jkerp-mark.png', right: '/branding/jkerp-mark.png' },
  profile,
  data,
  signatures,
}: Props) {
  const days = data.days ?? data.totalDays;

  const qrEmployee = buildQrUrl(data.leaveId, 'EMPLOYEE');
  const qrManager = data.managerApproved ? buildQrUrl(data.leaveId, 'MANAGER') : null;
  const qrHr = data.hrApproved ? buildQrUrl(data.leaveId, 'HR') : null;

  const requesterSignature = signatures?.requester ?? profile.signatureUrl;
  const approverSignature = signatures?.approver;
  const hrSignature = signatures?.hr;

  const lowerPos = (profile.position || '').toLowerCase();
  const isManager = lowerPos.includes('manager');
  const approverLabel = isManager ? 'Direktur Utama' : 'Atasan Langsung';

  const managerName =
    data.managerApproved && data.managerName
      ? data.managerName
      : '........................................';
  const hrName =
    data.hrApproved && data.hrName ? data.hrName : '........................................';

  // ✅ FIX: period render (multi-dates aware)
  const periodDisplay =
    (data.periodText && data.periodText.trim().length > 0
      ? data.periodText.trim()
      : `${data.startDate || '—'} s/d ${data.endDate || '—'}`) + (days ? `  (${days} hari)` : '');

  return (
    <div
      id="print-area"
      className="mx-auto w-full max-w-[830px] rounded-xl border bg-white p-7 text-black shadow-sm print:rounded-none print:border-0 print:shadow-none"
    >
      {/* HEADER LOGO */}
      <div className="mb-4 grid grid-cols-[1fr_auto_1fr] items-center">
        <div className="h-14 w-36">
          <Image
            src={logos.left}
            alt="Logo kiri"
            width={144}
            height={56}
            className="h-14 w-36 object-contain"
          />
        </div>

        <div className="text-center">
          <div className="text-sm font-semibold tracking-wide">JKerp</div>
          <div className="-mt-0.5 text-[11px]">PERUSAHAAN DEMO</div>
        </div>

        <div className="ml-auto h-14 w-36">
          <Image
            src={logos.right}
            alt="Logo kanan"
            width={144}
            height={56}
            className="h-14 w-36 object-contain"
          />
        </div>
      </div>

      <div className="text-center text-[13px] font-semibold underline">
        FORMULIR PERMOHONAN CUTI KARYAWAN
      </div>

      {/* DATA KARYAWAN */}
      <div className="mt-6 space-y-2 text-[13px]">
        {[
          ['Nama', profile.name],
          ['Divisi', profile.division],
          ['Jabatan', profile.position],
          ['Business Units', profile.businessUnit],
        ].map(([k, v]) => (
          <div key={k} className="flex gap-2">
            <div className="w-40">{k}</div>
            <div>:</div>
            <div className="grow border-b border-dotted border-black">{v}</div>
          </div>
        ))}
      </div>

      {/* DETAIL CUTI */}
      <div className="mt-2 space-y-2 text-[13px]">
        <div className="flex gap-2">
          <div className="w-40">Jenis Cuti</div>
          <div>:</div>
          <div className="grow border-b border-dotted border-black">
            {data.typeName || data.jenis || 'Cuti'}
          </div>
        </div>

        <div className="flex gap-2">
          <div className="w-40">Periode Cuti</div>
          <div>:</div>
          <div className="grow border-b border-dotted border-black">{periodDisplay}</div>
        </div>
      </div>

      {/* ALASAN */}
      <div className="mt-4 space-y-1 text-[13px]">
        <div>Keterangan / Alasan</div>
        <div className="mt-1 min-h-[92px] rounded-md border border-dashed border-black/60 p-2 leading-5 whitespace-pre-wrap">
          {data.reason || ' '}
        </div>
      </div>

      {/* PARAGRAF PENUTUP */}
      <div className="mt-4 text-[12.5px]">
        Demikian formulir permohonan cuti ini saya ajukan dengan sebenarnya. Apabila di kemudian
        hari terdapat ketidaksesuaian, saya bersedia menerima konsekuensi sesuai peraturan
        perusahaan yang berlaku.
      </div>

      <div className="mt-8 text-[12.5px]">
        {profile.officeName ?? 'Tangerang'}, {data.printedDate}
      </div>

      {/* TANDA TANGAN */}
      <div className="mt-6 grid grid-cols-3 gap-4 text-center text-[12.5px]">
        {/* Karyawan */}
        <div className="flex min-h-[180px] flex-col items-center justify-between rounded-md border px-6 py-4">
          <div className="flex flex-1 flex-col items-center justify-center">
            {qrEmployee ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qrEmployee}
                alt="Barcode Cuti Karyawan"
                className="mb-2 h-[120px] w-[120px] object-contain"
              />
            ) : (
              <div className="mb-2 flex h-[120px] w-[120px] items-center justify-center rounded border border-dashed border-gray-400 text-[11px] text-gray-500">
                Barcode Cuti
              </div>
            )}

            {requesterSignature && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={requesterSignature}
                alt="Tanda tangan karyawan"
                className="h-[60px] w-auto object-contain"
              />
            )}
          </div>
          <div className="mt-4 w-full border-t border-dotted border-black pt-1">{profile.name}</div>
          <div className="text-[11px] text-gray-600">Karyawan</div>
        </div>

        {/* Atasan */}
        <div className="flex min-h-[180px] flex-col items-center justify-between rounded-md border px-6 py-4">
          <div className="flex flex-1 flex-col items-center justify-center">
            {qrManager ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qrManager}
                alt="Barcode Cuti Atasan"
                className="mb-2 h-[120px] w-[120px] object-contain"
              />
            ) : (
              <div className="mb-2 flex h-[120px] w-[120px] items-center justify-center rounded border border-dashed border-gray-400 text-[11px] text-gray-500">
                Menunggu persetujuan
              </div>
            )}

            {approverSignature && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={approverSignature}
                alt="Tanda tangan atasan"
                className="h-[60px] w-auto object-contain"
              />
            )}
          </div>
          <div className="mt-4 w-full border-t border-dotted border-black pt-1">{managerName}</div>
          <div className="text-[11px] text-gray-600">{approverLabel}</div>
        </div>

        {/* Human Capital */}
        <div className="flex min-h-[180px] flex-col items-center justify-between rounded-md border px-6 py-4">
          <div className="flex flex-1 flex-col items-center justify-center">
            {qrHr ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qrHr}
                alt="Barcode Cuti HR"
                className="mb-2 h-[120px] w-[120px] object-contain"
              />
            ) : (
              <div className="mb-2 flex h-[120px] w-[120px] items-center justify-center rounded border border-dashed border-gray-400 text-[11px] text-gray-500">
                Menunggu persetujuan
              </div>
            )}

            {hrSignature && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={hrSignature}
                alt="Tanda tangan HR"
                className="h-[60px] w-auto object-contain"
              />
            )}
          </div>
          <div className="mt-4 w-full border-t border-dotted border-black pt-1">{hrName}</div>
          <div className="text-[11px] text-gray-600">Human Capital</div>
        </div>
      </div>

      {/* FOOTER */}
      <div className="mt-6 rounded-md bg-violet-100/60 p-3 text-center text-[11px]">
        Dokumen internal · Perusahaan Demo
      </div>
    </div>
  );
}
