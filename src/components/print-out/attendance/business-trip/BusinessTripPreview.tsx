'use client';
import React, { useMemo } from 'react';

import { IBusinessTrip } from '@/types/attendance';
import { IUser } from '@/types/employee';
import { buildRequestVerifyUrl, buildApprovalVerifyUrl, buildQrImageUrl } from '@/utils/qrCode';
import { formatDateLong, formatToTimeString } from '@/utils/datetime';
import Footer from '../../layout/web/Footer';
import Header from '../../layout/web/Header';

function upper(v?: string | null) {
  return (v || '').toString().toUpperCase();
}

function buildApproverName(a: any): string {
  const ap = a?.approver || a?.approved_by || a?.user || a?.employee || a;
  const fn = ap?.first_name || ap?.firstName || '';
  const ln = ap?.last_name || ap?.lastName || '';
  return `${fn} ${ln}`.trim() || '........................................';
}

type Props = {
  businessTrip: IBusinessTrip;
  user: IUser;
};

export default function BusinessTripPreview({ user, businessTrip }: Props) {
  /* ============ QR REQUEST ============ */

  const businessTripVerifyUrl = buildRequestVerifyUrl('businessTrip', businessTrip.id);
  const businessTripQr = businessTripVerifyUrl ? buildQrImageUrl(businessTripVerifyUrl) : null;

  //=================================================================================
  const directSupervisor = useMemo(() => {
    return businessTrip.approvals?.slice().sort((a, b) => a.step_order - b.step_order)[0];
  }, [businessTrip.approvals]);

  const managerSource = directSupervisor?.approver || user?.manager;

  /* ============ APPROVAL ============ */

  const mainApproval = useMemo(() => {
    const priority = ['MANAGER', 'SUPERVISOR', 'DIRECTOR', 'OWNER'] as const;

    return priority
      .map((level) => businessTrip.approvals?.find((a) => upper(a?.approver_level) === level))
      .find(Boolean);
  }, [businessTrip.approvals]);

  const approvedMainApproval = useMemo(() => {
    return mainApproval && ['APPROVE', 'APPROVED'].includes(upper(mainApproval.status))
      ? mainApproval
      : null;
  }, [mainApproval]);

  const mainVerifyUrl = approvedMainApproval
    ? buildApprovalVerifyUrl('businessTrip', approvedMainApproval.id)
    : null;
  const mainQr = mainVerifyUrl ? buildQrImageUrl(mainVerifyUrl) : null;

  //=========== HR APPROVAL ==========================================================================
  const hrApproval = useMemo(
    () => businessTrip.approvals?.find((a) => upper(a?.approver_level) === 'HR'),
    [businessTrip.approvals]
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

  //================= FINANCE APPROVAL ===============================================================
  const financeApproval = businessTrip.trip_advances?.find((a) => a.status === 'DISBURSED');
  const financeVerifyUrl = financeApproval
    ? buildApprovalVerifyUrl('businessTrip', financeApproval.id)
    : null;

  const financeQr = financeVerifyUrl ? buildQrImageUrl(financeVerifyUrl) : null;

  //================= MEMBER INFO ====================================================================
  const memberInfo = useMemo(() => {
    return getMemberInfo(businessTrip.members);
  }, [businessTrip.members]);

  return (
    <div>
      <div
        id="print-area"
        className="mx-auto mb-4 w-full max-w-[830px] rounded-xl border bg-white p-7 text-black shadow-sm print:rounded-none print:border-0 print:shadow-none"
      >
        <Header />

        <div className="text-center text-[13px] font-semibold underline">
          SURAT TUGAS / PERJALANAN DINAS
        </div>
        <div className="font-semibold\ text-center text-[12px]">
          {businessTrip.type_info?.name || '-'}
        </div>

        <div className="mt-6">Saya yang bertanda tangan di bawah ini,</div>
        <div className="mt-1 space-y-2 text-[13px]">
          {[
            ['Nama', `${managerSource?.first_name} ${managerSource?.last_name}`.trim()],
            ['Divisi', `${managerSource?.department?.name || '—'}`],
            ['Jabatan', managerSource?.position?.name || '—'],
            ['Business Units', managerSource?.company?.name || '—'],
          ].map(([k, v]) => (
            <div key={k} className="flex min-w-0 gap-2">
              <div className="w-40 shrink-0">{k}</div>
              <div>:</div>
              <div className="min-w-0 grow border-b border-dotted border-black">{v}</div>
            </div>
          ))}
        </div>

        {/* DATA */}
        <div className="mt-6">Menugaskan Kepada,</div>
        <div className="mt-1 space-y-2 text-[13px]">
          {[
            ['Nama', memberInfo.names],
            ['Divisi', memberInfo.departments],
            ['Jabatan', memberInfo.positions],
            ['Business Units', memberInfo.companies],
          ].map(([k, v]) => (
            <div key={k} className="flex min-w-0 gap-2">
              <div className="w-40 shrink-0">{k}</div>
              <div>:</div>
              <div className="min-w-0 grow border-b border-dotted border-black">{v}</div>
            </div>
          ))}
        </div>

        <div className="mt-6 space-y-2">
          <FieldRangeRow
            label="Periode"
            start={formatDateLong(businessTrip.start_date)}
            end={formatDateLong(businessTrip.end_date)}
          />

          <FieldRangeRow
            label="Jam"
            start={formatToTimeString(businessTrip.start_time)}
            end={formatToTimeString(businessTrip.end_time)}
          />

          <FieldRow label="Tujuan" value={businessTrip.trip_detail?.trip_destination || '-'} />

          <FieldRow label="Agenda / Catatan" value={businessTrip.note || '-'} />

          <FieldRow
            label="Kendaraan Perusahaan"
            value={businessTrip.trip_detail?.requires_company_vehicle ? 'Ya' : 'Tidak'}
          />

          <FieldRow
            label="Butuh Biaya"
            value={businessTrip.trip_detail?.needs_cash_advance ? 'Ya' : 'Tidak'}
          />
        </div>
        {/* PARAGRAF */}
        <div className="mt-4 text-[12.5px]">
          Demikian surat tugas dinas ini diberikan agar dapat dilaksanakan dengan penuh tanggung
          jawab. Setelah selesai melaksanakan, wajib menyerahkan laporan tertulis kepada pimpinan.
        </div>
        {/* TANGGAL */}
        <div className="mt-8 text-[12.5px]">
          {businessTrip.requester.company?.name || '..............................'},{' '}
          {businessTrip.created_at
            ? formatDateLong(businessTrip.created_at)
            : '..............................'}
        </div>
        {/* TTD */}
        <div className="mt-6 grid grid-cols-4 gap-3 text-center text-[12.5px]">
          <SignatureCard
            title="Karyawan"
            name={businessTrip.requester.first_name || '........................................'}
            qr={businessTripQr}
          />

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
          <SignatureCard
            title="Finance"
            name={
              financeApproval
                ? buildApproverName(financeApproval)
                : '..............................'
            }
            qr={financeQr}
          />
        </div>

        <div className="mt-6 rounded-md bg-violet-100/60 p-3 text-center text-[11px]">
          <Footer />
        </div>
      </div>
    </div>
  );
}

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

function getMemberInfo(members: any[] = []) {
  const names: string[] = [];
  const departments: string[] = [];
  const positions: string[] = [];
  const companies: string[] = [];

  members.forEach((m) => {
    const u = m.user;
    if (!u) return;

    // ===== NAMA =====
    const fullName = `${u.first_name || ''} ${u.last_name || ''}`.trim();
    if (fullName) names.push(fullName);

    // ===== DIVISI =====
    if (u.department?.name) {
      departments.push(u.department.name);
    }

    // ===== JABATAN =====
    if (u.position?.name) {
      positions.push(u.position.name);
    }

    // ===== COMPANY =====
    if (u.company?.name) {
      companies.push(u.company.name);
    }
  });

  return {
    names: [...new Set(names)].join(', ') || '-',
    departments: [...new Set(departments)].join(', ') || '—',
    positions: [...new Set(positions)].join(', ') || '—',
    companies: [...new Set(companies)].join(', ') || '—',
  };
}

function FieldRangeRow({ label, start, end }: { label: string; start?: string; end?: string }) {
  return (
    <div className="flex min-w-0 gap-2 text-[13px]">
      <div className="w-40 shrink-0">{label}</div>
      <div>:</div>
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <div className="min-w-0 flex-1 border-b border-dotted border-black">{start || '-'}</div>
        <div className="w-[30px] text-center text-[12px] text-black">s/d</div>
        <div className="min-w-0 flex-1 border-b border-dotted border-black">{end || '-'}</div>
      </div>
    </div>
  );
}

function FieldRow({ label, value }: { label: string; value?: string }) {
  return (
    <div className="flex min-w-0 gap-2 text-[13px]">
      <div className="w-40 shrink-0">{label}</div>
      <div>:</div>
      <div className="min-w-0 grow border-b border-dotted border-black">{value || '-'}</div>
    </div>
  );
}
