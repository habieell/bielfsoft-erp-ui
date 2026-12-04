// src/features/absensi/pages/izin/components/add/FormIzinPersetujuan.tsx
'use client';

import Image from 'next/image';
import type { IPermit } from '@/types/attendance';
import type { IUser } from '@/types/employee';
import { formatToTimeString, formatToDateString } from '@/hooks/useFormatTime';

type QrRole = 'EMPLOYEE' | 'MANAGER' | 'DIRECTOR' | 'HR';

function upper(v?: any) {
  return String(v ?? '')
    .toUpperCase()
    .trim();
}

function Box({ checked = false }: { checked?: boolean }) {
  return (
    <span
      className={[
        'inline-block h-3.5 w-3.5 rounded-[2px] border border-black align-middle',
        checked ? 'bg-black' : 'bg-transparent',
      ].join(' ')}
    />
  );
}

function buildQrUrl(permitId?: string | number, role: QrRole = 'EMPLOYEE'): string | null {
  const id = String(permitId ?? '').trim();
  if (!id) return null;

  const base =
    process.env.NEXT_PUBLIC_APP_URL ||
    (typeof window !== 'undefined' ? window.location.origin : '');

  if (!base) return null;

  const target = `${base}/absensi/izin/${encodeURIComponent(id)}?role=${encodeURIComponent(role)}`;

  return `https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${encodeURIComponent(target)}`;
}

/* ================= Approval helpers (robust) ================= */

function normalizeLevel(v: any) {
  const s = upper(v).replace(/\s+/g, '_');

  const map: Record<string, string> = {
    // supervisor -> treat as atasan
    SPV: 'SUPERVISOR',
    SUPERVISOR: 'SUPERVISOR',

    // manager/atasan
    MGR: 'MANAGER',
    MANAGER: 'MANAGER',
    ATASAN: 'MANAGER',
    HEAD: 'MANAGER',
    HEAD_OF: 'MANAGER',

    // director/owner
    DIR: 'DIRECTOR',
    DIRECTOR: 'DIRECTOR',
    DIREKSI: 'DIRECTOR',
    OWNER: 'DIRECTOR',
    CEO: 'DIRECTOR',

    // hr/hc
    HR: 'HR',
    HC: 'HR',
    HUMAN_CAPITAL: 'HR',
    'HUMAN CAPITAL': 'HR',

    // optional
    FIN: 'FINANCE',
    FINANCE: 'FINANCE',
  };

  return map[s] || s;
}

function getApprovalLevel(a: any) {
  return normalizeLevel(
    a?.approver_level ?? a?.level ?? a?.role ?? a?.approval_level ?? a?.approverLevel
  );
}

function isAtasanLevel(level: string) {
  return level === 'MANAGER' || level === 'DIRECTOR' || level === 'SUPERVISOR';
}

function isHrLevel(level: string) {
  return level === 'HR';
}

function isApprovedStatus(status: any) {
  const s = upper(status);
  return s === 'APPROVE' || s === 'APPROVED' || s === 'DONE';
}

function approvalStatusLabel(status: any) {
  const s = upper(status);
  if (s === 'APPROVE' || s === 'APPROVED') return 'APPROVED';
  if (s === 'REJECT' || s === 'REJECTED') return 'REJECTED';
  if (s === 'PENDING') return 'PENDING';
  if (s === 'SUBMITTED') return 'SUBMITTED';
  return s || '—';
}

function statusScore(status: any) {
  const s = approvalStatusLabel(status);
  if (s === 'APPROVED') return 3;
  if (s === 'REJECTED') return 2;
  if (s === 'PENDING') return 1;
  if (s === 'SUBMITTED') return 0;
  return 0;
}

function coerceISO(v: any): string | null {
  if (!v) return null;

  if (typeof v === 'string') {
    const s = v.trim();
    if (!s) return null;
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) return null;
    return s;
  }

  if (typeof v === 'number' && Number.isFinite(v)) {
    const d = new Date(v);
    if (Number.isNaN(d.getTime())) return null;
    return d.toISOString();
  }

  if (v instanceof Date) {
    if (Number.isNaN(v.getTime())) return null;
    return v.toISOString();
  }

  return null;
}

function toWhenISO(a: any): string | null {
  const candidates = [
    a?.action_at,
    a?.actionAt,
    a?.decided_at,
    a?.decidedAt,
    a?.approved_at,
    a?.approvedAt,
    a?.updated_at,
    a?.updatedAt,
    a?.created_at,
    a?.createdAt,
    a?.inserted_at,
    a?.insertedAt,
    a?.timestamp,
    a?.time,
    a?.date,
  ];

  for (const c of candidates) {
    const iso = coerceISO(c);
    if (iso) return iso;
  }
  return null;
}

function toApproverName(a: any) {
  const ap = a?.approver || a?.approved_by || a?.user || a?.employee || a;
  const fn = ap?.first_name || ap?.firstName || '';
  const ln = ap?.last_name || ap?.lastName || '';
  const full = `${fn} ${ln}`.trim();
  return full || ap?.full_name || ap?.name || ap?.nip || ap?.id || '—';
}

/** pilih approval terbaik: status final dulu, lalu timestamp terbaru */
function pickBestApproval(list: any[], predicate: (level: string) => boolean) {
  const candidates = list
    .filter((a) => predicate(getApprovalLevel(a)))
    .map((a) => {
      const sc = statusScore(a?.status);
      const whenIso = toWhenISO(a);
      const whenMs = whenIso ? new Date(whenIso).getTime() : -1;
      return { a, sc, whenMs };
    })
    .sort((x, y) => {
      if (y.sc !== x.sc) return y.sc - x.sc;
      return y.whenMs - x.whenMs;
    });

  return candidates[0]?.a ?? null;
}

/* ================= Component ================= */

type Props = {
  permit: IPermit;
  requester?: IUser | null;
};

export default function FormCetakIzin({ permit, requester }: Props) {
  const code = upper(permit.type_info?.code);

  // support kode lama + baru
  const tidakMasuk = ['PERSONAL_LEAVE', 'ABSENT_LEAVE'].includes(code);
  const telat = code === 'LATE_ARRIVAL';
  const pulangAwal = code === 'EARLY_LEAVE';
  const keluarJamKerja = code === 'LEAVE_DURING_WORK_HOURS';

  const approvals = Array.isArray((permit as any)?.approvals) ? (permit as any).approvals : [];

  // ✅ atasan bisa MANAGER / DIRECTOR / OWNER / SUPERVISOR (tergantung backend)
  const atasanApproval = approvals.length ? pickBestApproval(approvals, isAtasanLevel) : null;
  const hrApproval = approvals.length ? pickBestApproval(approvals, isHrLevel) : null;

  const atasanLevel = atasanApproval ? getApprovalLevel(atasanApproval) : '';
  const atasanRole: QrRole = atasanLevel === 'DIRECTOR' ? 'DIRECTOR' : 'MANAGER';

  const atasanApproved = isApprovedStatus(atasanApproval?.status);
  const hrApproved = isApprovedStatus(hrApproval?.status);

  const atasanName = atasanApproved
    ? toApproverName(atasanApproval)
    : '........................................';

  const hrName = hrApproved
    ? toApproverName(hrApproval)
    : '........................................';

  const requesterName =
    `${requester?.first_name ?? ''} ${requester?.last_name ?? ''}`.trim() || '—';

  const qrEmployee = buildQrUrl((permit as any)?.id, 'EMPLOYEE');
  const qrAtasan = atasanApproved ? buildQrUrl((permit as any)?.id, atasanRole) : null;
  const qrHr = hrApproved ? buildQrUrl((permit as any)?.id, 'HR') : null;

  return (
    <div className="mx-auto w-full max-w-[830px] overflow-hidden rounded-xl border bg-white p-7 text-black shadow-sm print:rounded-none print:border-0 print:shadow-none">
      {/* HEADER */}
      <div className="mb-4 grid grid-cols-[1fr_auto_1fr] items-center">
        <div className="h-14 w-36">
          <Image
            src="/branding/jkerp-mark.png"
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
            src="/branding/jkerp-mark.png"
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
          ['Nama', requesterName],
          ['Divisi', requester?.department?.name ?? '—'],
          ['Jabatan', requester?.position?.name ?? '—'],
          ['Business Unit', requester?.company?.name ?? '—'],
        ].map(([label, value]) => (
          <div key={label} className="grid grid-cols-[160px_12px_1fr] items-start gap-2">
            <div>{label}</div>
            <div>:</div>
            <div className="min-w-0 border-b border-dotted border-black [overflow-wrap:anywhere] break-words">
              {value}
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
            <div className="grid grid-cols-[16px_1fr] items-start gap-2">
              <Box checked={tidakMasuk} />
              <span className="leading-5">Tidak masuk kerja</span>
            </div>

            <div className="grid grid-cols-[16px_1fr] items-start gap-2">
              <Box checked={telat} />
              <span className="leading-5">
                Datang terlambat, pukul{' '}
                <span className="inline-block min-w-24 border-b border-dotted border-black text-center">
                  {telat ? formatToTimeString((permit as any)?.start_time ?? '') : ''}
                </span>
              </span>
            </div>

            <div className="grid grid-cols-[16px_1fr] items-start gap-2">
              <Box checked={pulangAwal} />
              <span className="leading-5">
                Pulang awal, pukul{' '}
                <span className="inline-block min-w-24 border-b border-dotted border-black text-center">
                  {pulangAwal ? formatToTimeString((permit as any)?.end_time ?? '') : ''}
                </span>
              </span>
            </div>

            <div className="grid grid-cols-[16px_1fr] items-start gap-2">
              <Box checked={keluarJamKerja} />
              <span className="leading-5">
                Meninggalkan jam kerja, dari{' '}
                <span className="inline-block min-w-20 border-b border-dotted border-black text-center">
                  {keluarJamKerja ? formatToTimeString((permit as any)?.start_time ?? '') : ''}
                </span>{' '}
                s/d{' '}
                <span className="inline-block min-w-20 border-b border-dotted border-black text-center">
                  {keluarJamKerja ? formatToTimeString((permit as any)?.end_time ?? '') : ''}
                </span>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* TANGGAL & ALASAN */}
      <div className="mt-4 space-y-2 text-[13px]">
        <div className="grid grid-cols-[160px_12px_1fr] items-start gap-2">
          <div>Tanggal izin</div>
          <div>:</div>
          <div className="min-w-0 border-b border-dotted border-black [overflow-wrap:anywhere] break-words">
            {formatToDateString((permit as any)?.start_date)}
          </div>
        </div>

        <div>
          <div className="text-sm font-medium">Keterangan / Alasan</div>
          <div className="mt-1 min-h-[92px] rounded-md border border-dashed border-black/60 p-2 text-sm [overflow-wrap:anywhere] break-words whitespace-pre-wrap">
            {(permit as any)?.note || '—'}
          </div>
        </div>
      </div>

      {/* PENUTUP */}
      <div className="mt-4 text-[12.5px]">
        Demikian formulir ini saya ajukan dan saya setuju serta menerima konsekuensi terhadap
        peraturan perusahaan yang berlaku.
      </div>

      <div className="mt-2 text-[12.5px]">
        Tangerang, {formatToDateString((permit as any)?.created_at)}
      </div>

      {/* TANDA TANGAN */}
      <div className="mt-6 grid grid-cols-3 gap-4 text-center text-[12.5px]">
        {/* Karyawan */}
        <div className="flex min-h-[180px] flex-col items-center justify-between rounded-md border px-6 py-4">
          <div className="flex flex-1 items-center justify-center">
            {qrEmployee ? (
              <Image
                width={120}
                height={120}
                src={qrEmployee}
                alt="QR Karyawan"
                className="object-contain"
              />
            ) : (
              <div className="flex h-[120px] w-[120px] items-center justify-center rounded border border-dashed border-gray-400 text-[11px] text-gray-500">
                Barcode Izin
              </div>
            )}
          </div>

          <div className="mt-4 w-full border-t border-dotted border-black pt-1 [overflow-wrap:anywhere] break-words">
            {requesterName}
          </div>
          <div className="text-[11px] text-gray-600">Karyawan</div>
        </div>

        {/* Atasan */}
        <div className="flex min-h-[180px] flex-col items-center justify-between rounded-md border px-6 py-4">
          <div className="flex flex-1 items-center justify-center">
            {qrAtasan ? (
              <Image
                width={120}
                height={120}
                src={qrAtasan}
                alt="QR Atasan"
                className="object-contain"
              />
            ) : (
              <div className="flex h-[120px] w-[120px] items-center justify-center rounded border border-dashed border-gray-400 text-[11px] text-gray-500">
                Menunggu persetujuan
              </div>
            )}
          </div>

          <div className="mt-4 w-full border-t border-dotted border-black pt-1 [overflow-wrap:anywhere] break-words">
            {atasanName}
          </div>
          <div className="text-[11px] text-gray-600">Atasan</div>
        </div>

        {/* HR */}
        <div className="flex min-h-[180px] flex-col items-center justify-between rounded-md border px-6 py-4">
          <div className="flex flex-1 items-center justify-center">
            {qrHr ? (
              <Image src={qrHr} alt="QR HR" width={120} height={120} className="object-contain" />
            ) : (
              <div className="flex h-[120px] w-[120px] items-center justify-center rounded border border-dashed border-gray-400 text-[11px] text-gray-500">
                Menunggu persetujuan
              </div>
            )}
          </div>

          <div className="mt-4 w-full border-t border-dotted border-black pt-1 [overflow-wrap:anywhere] break-words">
            {hrName}
          </div>
          <div className="text-[11px] text-gray-600">Human Capital</div>
        </div>
      </div>
    </div>
  );
}
