// ui-hris/src/features/absensi/pages/izin/components/add/FormCetakIzin.tsx
'use client';

import Image from 'next/image';

type Profile = {
  name: string;
  division: string;
  position: string;
  businessUnit: string;
  signatureUrl?: string;
};

type Data = {
  // from preview/useAddIzin
  date: string;
  reason: string;

  type_id?: string;
  type_code?: string;
  type_label?: string;

  start_time?: string; // HH:mm
  end_time?: string; // HH:mm

  permitId?: string;

  // approval info (optional)
  managerName?: string;
  managerApproved?: boolean;
  hrName?: string;
  hrApproved?: boolean;
};

type Signatures = {
  requester?: string;
  approver?: string;
  hr?: string;
};

type Props = {
  logos?: { left: string; mid?: string; right: string };
  profile: Profile;
  data: Data;
  signatures?: Signatures;
};

function upper(v?: string | null) {
  return (v || '').toString().toUpperCase();
}

function Box({ checked = false, className = '' }: { checked?: boolean; className?: string }) {
  return (
    <span
      className={[
        'inline-block h-3.5 w-3.5 rounded-[2px] border border-black align-middle',
        checked ? 'bg-black' : 'bg-transparent',
        className,
      ].join(' ')}
    />
  );
}

/** Generate QR untuk role tertentu */
function buildQrUrl(permitId?: string, role?: 'EMPLOYEE' | 'MANAGER' | 'HR'): string | null {
  if (!permitId) return null;

  const base =
    (process.env.NEXT_PUBLIC_APP_URL as string | undefined) ||
    (typeof window !== 'undefined' ? window.location.origin : '');

  if (!base) return null;

  const target = `${base}/absensi/izin/${encodeURIComponent(
    permitId
  )}?from=qr&role=${encodeURIComponent(role || 'EMPLOYEE')}`;

  const encoded = encodeURIComponent(target);
  return `https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${encoded}`;
}

export default function FormCetakIzin({
  logos = { left: '/branding/jkerp-mark.png', right: '/branding/jkerp-mark.png' },
  profile,
  data,
  signatures,
}: Props) {
  const code = upper(data.type_code);

  // support kode lama + baru
  const tidak = ['PERSONAL_LEAVE', 'ABSENT_LEAVE'].includes(code);
  const telat = ['LATE_ARRIVAL'].includes(code);
  const pulang = ['EARLY_LEAVE'].includes(code);
  const keluar = ['LEAVE_DURING_WORK_HOURS'].includes(code);

  const noneMatched = !tidak && !telat && !pulang && !keluar;
  const otherLabel = data.type_label || data.type_code || '';

  const jamTelat = telat ? data.start_time || '' : '';
  const jamPulangAwal = pulang ? data.end_time || '' : '';
  const jamKeluar = keluar ? data.start_time || '' : '';
  const jamKembali = keluar ? data.end_time || '' : '';

  const qrEmployee = buildQrUrl(data.permitId, 'EMPLOYEE');

  const managerApproved = !!data.managerApproved;
  const hrApproved = !!data.hrApproved;

  const qrManager = managerApproved ? buildQrUrl(data.permitId, 'MANAGER') : null;
  const qrHr = hrApproved ? buildQrUrl(data.permitId, 'HR') : null;

  const approverSignature = signatures?.approver;
  const hrSignature = signatures?.hr;

  const lowerPos = (profile.position || '').toLowerCase();
  const isManager = lowerPos.includes('manager');
  const approverLabel = isManager ? 'Direktur Utama' : 'Atasan Langsung';

  const managerName =
    managerApproved && data.managerName
      ? data.managerName
      : '........................................';

  const hrName =
    hrApproved && data.hrName ? data.hrName : '........................................';

  return (
    <div
      id="print-area"
      className="mx-auto w-full max-w-[830px] overflow-hidden rounded-xl border bg-white p-7 text-black shadow-sm print:rounded-none print:border-0 print:shadow-none"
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
        FORMULIR PERMOHONAN IZIN KARYAWAN
      </div>

      {/* DATA KARYAWAN */}
      <div className="mt-4 space-y-2 text-[13px]">
        {[
          ['Nama', profile.name],
          ['Divisi', profile.division],
          ['Jabatan', profile.position],
          ['Business Units', profile.businessUnit],
        ].map(([k, v]) => (
          <div key={k} className="grid grid-cols-[160px_12px_1fr] items-start gap-2">
            <div>{k}</div>
            <div>:</div>
            <div className="min-w-0 border-b border-dotted border-black [overflow-wrap:anywhere] break-words">
              {v}
            </div>
          </div>
        ))}
      </div>

      {/* JENIS IZIN */}
      <div className="mt-4 text-[13px]">
        <div className="grid grid-cols-[160px_12px_1fr] items-start gap-2">
          <div>Keterangan Izin</div>
          <div>:</div>

          <div className="min-w-0 space-y-1">
            {/* 1 */}
            <div className="grid grid-cols-[16px_1fr] items-start gap-2">
              <Box checked={tidak} className="mt-0.5" />
              <span className="min-w-0 leading-5 [overflow-wrap:anywhere] break-words">
                Tidak masuk kerja
              </span>
            </div>

            {/* 2 */}
            <div className="grid grid-cols-[16px_1fr] items-start gap-2">
              <Box checked={telat} className="mt-0.5" />
              <span className="min-w-0 leading-5 [overflow-wrap:anywhere] break-words">
                Datang terlambat, pukul{' '}
                <span className="inline-block w-24 border-b border-dotted border-black text-center">
                  {jamTelat}
                </span>
              </span>
            </div>

            {/* 3 */}
            <div className="grid grid-cols-[16px_1fr] items-start gap-2">
              <Box checked={pulang} className="mt-0.5" />
              <span className="min-w-0 leading-5 [overflow-wrap:anywhere] break-words">
                Pulang awal, pukul{' '}
                <span className="inline-block w-24 border-b border-dotted border-black text-center">
                  {jamPulangAwal}
                </span>
              </span>
            </div>

            {/* 4 */}
            <div className="grid grid-cols-[16px_1fr] items-start gap-2">
              <Box checked={keluar} className="mt-0.5" />
              <span className="min-w-0 leading-5 [overflow-wrap:anywhere] break-words">
                Meninggalkan jam kerja, dari{' '}
                <span className="inline-block w-20 border-b border-dotted border-black text-center">
                  {jamKeluar}
                </span>{' '}
                s/d{' '}
                <span className="inline-block w-20 border-b border-dotted border-black text-center">
                  {jamKembali}
                </span>
              </span>
            </div>

            {/* fallback untuk type baru */}
            {noneMatched && otherLabel ? (
              <div className="grid grid-cols-[16px_1fr] items-start gap-2 pt-1">
                <Box checked className="mt-0.5" />
                <span className="min-w-0 leading-5 [overflow-wrap:anywhere] break-words">
                  Lainnya: <span className="font-semibold">{otherLabel}</span>
                </span>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {/* TANGGAL + ALASAN */}
      <div className="mt-4 space-y-2 text-[13px]">
        <div className="grid grid-cols-[160px_12px_1fr] items-start gap-2">
          <div>Tanggal izin</div>
          <div>:</div>
          <div className="min-w-0 border-b border-dotted border-black [overflow-wrap:anywhere] break-words">
            {data.date}
          </div>
        </div>

        <div>
          <div>Keterangan/alasan</div>
          <div className="mt-1 min-h-[92px] rounded-md border border-dashed border-black/60 p-2 leading-5 [overflow-wrap:anywhere] break-words whitespace-pre-wrap">
            {data.reason || ' '}
          </div>
        </div>
      </div>

      {/* PARAGRAF PENUTUP */}
      <div className="mt-4 text-[12.5px]">
        Demikian formulir ini saya ajukan dan saya setuju serta menerima konsekuensi terhadap
        peraturan perusahaan yang berlaku.
      </div>

      <div className="mt-2 text-[12.5px]">Tangerang, {data.date}</div>

      {/* TANDA TANGAN */}
      <div className="mt-6 grid grid-cols-3 gap-4 text-center text-[12.5px]">
        {/* Karyawan */}
        <div className="flex min-h-[180px] flex-col items-center justify-between rounded-md border px-6 py-4">
          <div className="flex flex-1 flex-col items-center justify-center">
            {qrEmployee ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qrEmployee}
                alt="Barcode Izin Karyawan"
                className="mb-2 h-[120px] w-[120px] object-contain"
              />
            ) : (
              <div className="mb-2 flex h-[120px] w-[120px] items-center justify-center rounded border border-dashed border-gray-400 text-[11px] text-gray-500">
                Barcode Izin
              </div>
            )}
          </div>
          <div className="mt-4 w-full border-t border-dotted border-black pt-1 [overflow-wrap:anywhere] break-words">
            {profile.name}
          </div>
          <div className="text-[11px] text-gray-600">Karyawan</div>
        </div>

        {/* Atasan */}
        <div className="flex min-h-[180px] flex-col items-center justify-between rounded-md border px-6 py-4">
          <div className="flex flex-1 flex-col items-center justify-center">
            {qrManager ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qrManager}
                alt="Barcode Izin Atasan"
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
          <div className="mt-4 w-full border-t border-dotted border-black pt-1 [overflow-wrap:anywhere] break-words">
            {managerName}
          </div>
          <div className="text-[11px] text-gray-600">{approverLabel}</div>
        </div>

        {/* Human Capital */}
        <div className="flex min-h-[180px] flex-col items-center justify-between rounded-md border px-6 py-4">
          <div className="flex flex-1 flex-col items-center justify-center">
            {qrHr ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qrHr}
                alt="Barcode Izin HR"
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
          <div className="mt-4 w-full border-t border-dotted border-black pt-1 [overflow-wrap:anywhere] break-words">
            {hrName}
          </div>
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
