'use client';
import React, { useMemo } from 'react';

import type { IPermit } from '@/types/attendance';
import { buildRequestVerifyUrl, buildApprovalVerifyUrl, buildQrImageUrl } from '@/utils/qrCode';
import { formatDateLong, formatToTimeString } from '@/utils/datetime';
import Footer from '../../layout/web/Footer';
import Header from '../../layout/web/Header';

/* ================= Types ================= */

type Props = {
  permit: IPermit;
};

/* ================= Helpers ================= */

function upper(v?: string | null) {
  return (v || '').toString().toUpperCase();
}

function safeText(v: any, fallback = '—') {
  const s = (v ?? '').toString().trim();
  return s ? s : fallback;
}

function buildApproverName(a: any): string {
  const ap = a?.approver || a?.approved_by || a?.user || a?.employee || a;
  const fn = ap?.first_name || ap?.firstName || '';
  const ln = ap?.last_name || ap?.lastName || '';
  return `${fn} ${ln}`.trim() || '........................................';
}

function norm(v: any) {
  return String(v ?? '')
    .toUpperCase()
    .trim();
}

/* ================= Checkbox ================= */

function PermitCheck({
  label,
  trailing,
  checked,
}: {
  label: string;
  trailing?: string;
  checked?: boolean;
}) {
  return (
    <div className="flex items-start gap-2">
      <div className={`h-3 w-3 border border-black ${checked ? 'bg-black' : ''}`} />
      <div className="text-[13px] leading-5">
        {label} {trailing || ''}
      </div>
    </div>
  );
}

/* ================= MAIN ================= */

export default function PermitPreview({ permit }: Props) {
  /* ============ PROFILE ============ */

  const profileName = safeText(`${permit.requester.first_name} ${permit.requester.last_name}`);
  const profileDivision = safeText(permit.requester.department?.name);
  const profilePosition = safeText(permit.requester.position?.name);
  const profileBusinessUnit = safeText(permit.requester.company?.name);
  const officeName = safeText(permit.requester.company?.name, 'Tangerang');
  const printedDate = formatDateLong(permit.created_at);

  /* ============ PERMIT TYPE ============ */

  const rawCode = norm(
    (permit as any)?.type_info?.code ??
      (permit as any)?.type_code ??
      (permit as any)?.type ??
      (permit as any)?.request_type?.code ??
      (permit as any)?.request_type_code
  );

  const normalizedCode = rawCode === 'PERSONAL_LEAVE' ? 'ABSENT_LEAVE' : rawCode;

  const PERMIT_CHECK_MAP = {
    ABSENT_LEAVE: 'ABSENT_LEAVE',
    PERSONAL_LEAVE: 'ABSENT_LEAVE',
    LATE_ARRIVAL: 'LATE_ARRIVAL',
    EARLY_LEAVE: 'EARLY_LEAVE',
    LEAVE_DURING_WORK_HOURS: 'LEAVE_DURING_WORK_HOURS',
  } as const;

  const activeCheck = PERMIT_CHECK_MAP[normalizedCode as keyof typeof PERMIT_CHECK_MAP] ?? null;

  /* ============ QR REQUEST ============ */

  const permitVerifyUrl = buildRequestVerifyUrl('permit', permit.id);
  const permitQr = permitVerifyUrl ? buildQrImageUrl(permitVerifyUrl) : null;
  /* ============ APPROVAL ============ */

  const mainApproval = useMemo(() => {
    const priority = ['MANAGER', 'SUPERVISOR', 'DIRECTOR', 'OWNER'] as const;

    return priority
      .map((level) => permit.approvals?.find((a) => upper(a?.approver_level) === level))
      .find(Boolean);
  }, [permit.approvals]);

  const approvedMainApproval = useMemo(() => {
    return mainApproval && ['APPROVE', 'APPROVED'].includes(upper(mainApproval.status))
      ? mainApproval
      : null;
  }, [mainApproval]);

  const mainVerifyUrl = approvedMainApproval
    ? buildApprovalVerifyUrl('businessTrip', approvedMainApproval.id)
    : null;
  const mainQr = mainVerifyUrl ? buildQrImageUrl(mainVerifyUrl) : null;

  //=================================================================================

  const hrApproval = useMemo(
    () => permit.approvals?.find((a) => upper(a?.approver_level) === 'HR'),
    [permit.approvals]
  );
  const approvedHrApproval = useMemo(() => {
    return hrApproval && ['APPROVE', 'APPROVED'].includes(upper(hrApproval.status))
      ? hrApproval
      : null;
  }, [hrApproval]);
  const hrVerifyUrl = approvedHrApproval
    ? buildApprovalVerifyUrl('businessTrip', approvedHrApproval.id)
    : null;
  const hrQr = hrVerifyUrl ? buildQrImageUrl(hrVerifyUrl) : null;

  //=================================================================================
  const permitTypeName = safeText((permit as any)?.type_info?.name, '');
  const isOtherType = !activeCheck && permitTypeName;

  /* ================= UI ================= */

  return (
    <div
      id="print-area"
      className="mx-auto w-full max-w-[830px] rounded-xl border bg-white p-7 text-black shadow-sm print:rounded-none print:border-0 print:shadow-none"
    >
      <Header />

      <div className="text-center text-[13px] font-semibold underline">
        FORMULIR PERMOHONAN IZIN KARYAWAN
      </div>

      {/* DATA */}
      <div className="mt-6 space-y-2 text-[13px]">
        {[
          ['Nama', profileName],
          ['Divisi', profileDivision],
          ['Jabatan', profilePosition],
          ['Business Units', profileBusinessUnit],
        ].map(([k, v]) => (
          <div key={k} className="flex min-w-0 gap-2">
            <div className="w-40 shrink-0">{k}</div>
            <div>:</div>
            <div className="min-w-0 grow border-b border-dotted border-black">{v}</div>
          </div>
        ))}
      </div>

      {/* KETERANGAN IZIN */}
      <div className="mt-4 text-[13px]">
        <div className="flex gap-2">
          <div className="w-40 shrink-0">Keterangan Izin</div>
          <div>:</div>
        </div>

        <div className="mt-2 ml-[168px] space-y-2">
          <PermitCheck label="Tidak masuk kerja" checked={activeCheck === 'ABSENT_LEAVE'} />

          <PermitCheck
            label="Datang terlambat, pukul"
            checked={activeCheck === 'LATE_ARRIVAL'}
            trailing={
              activeCheck === 'LATE_ARRIVAL'
                ? formatToTimeString((permit as any).start_time) || '............................'
                : '..............................'
            }
          />

          <PermitCheck
            label="Pulang awal, pukul"
            checked={activeCheck === 'EARLY_LEAVE'}
            trailing={
              activeCheck === 'EARLY_LEAVE'
                ? formatToTimeString((permit as any).end_time) || '..........................'
                : '..............................'
            }
          />

          <PermitCheck
            label="Meninggalkan jam kerja, dari"
            checked={activeCheck === 'LEAVE_DURING_WORK_HOURS'}
            trailing={
              activeCheck === 'LEAVE_DURING_WORK_HOURS'
                ? `${formatToTimeString((permit as any).start_time) || '.....'} s/d ${
                    formatToTimeString((permit as any).end_time) || '.....'
                  }`
                : '.......................... s/d ........................'
            }
          />
          {isOtherType && <PermitCheck label="" checked trailing={permitTypeName} />}
        </div>
      </div>

      <div className="mt-4 space-y-2 text-[13px]">
        <div className="flex gap-2">
          <div className="w-40">Tanggal izin</div>
          <div>:</div>
          <div className="flex-1 border-b border-dotted border-black">
            {formatDateLong(permit.start_date)}
          </div>
        </div>

        <div>
          <div className="text-sm font-medium">Keterangan / Alasan</div>
          <div className="mt-1 min-h-[92px] rounded-md border border-dashed border-black/60 p-2 text-sm break-words whitespace-pre-wrap">
            {permit.note || 'tidak ada catatan'}
          </div>
        </div>
      </div>
      {/* PARAGRAF */}
      <div className="mt-4 text-[12.5px]">
        Demikian formulir permohonan izin ini saya ajukan dan saya setuju serta menerima konsekuensi
        terhadap peraturan perusahaan yang berlaku.
      </div>

      {/* TANGGAL */}
      <div className="mt-8 text-[12.5px]">
        {officeName}, {printedDate}
      </div>

      {/* TTD */}
      <div className="mt-6 grid grid-cols-3 gap-4 text-center text-[12.5px]">
        <SignatureCard title="Karyawan" name={profileName} qr={permitQr} />

        <SignatureCard
          title="Atasan Langsung"
          name={
            mainApproval
              ? buildApproverName(mainApproval)
              : '......................................'
          }
          qr={mainQr}
        />

        <SignatureCard
          title="Human Capital"
          name={hrApproval ? buildApproverName(hrApproval) : '..............................'}
          qr={hrQr}
        />
      </div>

      <div className="mt-6 rounded-md bg-violet-100/60 p-3 text-center text-[11px]">
        <Footer />
      </div>
    </div>
  );
}

/* ================= Sub ================= */

function SignatureCard({ title, name, qr }: { title: string; name: string; qr?: string | null }) {
  return (
    <div className="flex min-h-[180px] flex-col items-center justify-between rounded-md border px-6 py-4">
      <div className="flex flex-1 flex-col items-center justify-center">
        {qr ? (
          <img src={qr} alt={`QR ${title}`} className="mb-2 h-[120px] w-[120px] object-contain" />
        ) : (
          <div className="mb-2 flex h-[120px] w-[120px] items-center justify-center rounded border border-dashed border-gray-400 text-[11px] text-gray-500">
            Menunggu persetujuan
          </div>
        )}
      </div>

      <div className="mt-4 w-full border-t border-dotted border-black pt-1">{name}</div>
      <div className="text-[11px] text-gray-600">{title}</div>
    </div>
  );
}
