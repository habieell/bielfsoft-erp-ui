'use client';
import React, { useMemo } from 'react';

import type { ILeave } from '@/types/attendance';
import type { IUser } from '@/types/employee';
import { buildRequestVerifyUrl, buildApprovalVerifyUrl, buildQrImageUrl } from '@/utils/qrCode';
import { formatDateLong, calculateDays } from '@/utils/datetime';
import Footer from '../../layout/web/Footer';
import Header from '../../layout/web/Header';

/* ================= Types ================= */

type Logos = {
  left: string;
  mid?: string;
  right: string;
};

type Props = {
  user: IUser;
  leave: ILeave;
  logos?: Logos;
};

/* ================= Helpers (ringkas) ================= */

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

/* ================= MAIN ================= */
const ID_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];
function pad2(n: number) {
  return String(n).padStart(2, '0');
}

/** normalize ISO / datetime to YYYY-MM-DD */
function toYMD(iso?: string | null): string | null {
  if (!iso) return null;
  const s = String(iso).trim();
  if (!s) return null;

  // fast path: starts with YYYY-MM-DD
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;

  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return null;

  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function expandRangeYMD(startIso: string, endIso: string): string[] {
  const s = toYMD(startIso);
  const e = toYMD(endIso);
  if (!s || !e) return [];

  const [sy, sm, sd] = s.split('-').map(Number);
  const [ey, em, ed] = e.split('-').map(Number);

  const a = new Date(sy, sm - 1, sd);
  const b = new Date(ey, em - 1, ed);
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return [];
  if (a.getTime() > b.getTime()) return [];

  const out: string[] = [];
  const cur = new Date(a);
  while (cur.getTime() <= b.getTime()) {
    out.push(`${cur.getFullYear()}-${pad2(cur.getMonth() + 1)}-${pad2(cur.getDate())}`);
    cur.setDate(cur.getDate() + 1);
  }
  return out;
}

/** ambil daftar tanggal cuti (selang-seling) dari berbagai kemungkinan field BE */
function extractLeaveDates(leave: any): string[] {
  if (!leave) return [];

  const rawArr =
    (Array.isArray(leave?.leave_dates) && leave.leave_dates) ||
    (Array.isArray(leave?.leaveDates) && leave.leaveDates) ||
    (Array.isArray(leave?.selected_dates) && leave.selected_dates) ||
    (Array.isArray(leave?.selectedDates) && leave.selectedDates) ||
    (Array.isArray(leave?.dates) && leave.dates) ||
    (Array.isArray(leave?.date_list) && leave.date_list) ||
    (Array.isArray(leave?.dateList) && leave.dateList) ||
    (Array.isArray(leave?.detail_dates) && leave.detail_dates) ||
    (Array.isArray(leave?.detailDates) && leave.detailDates) ||
    (Array.isArray(leave?.leave_date_details) && leave.leave_date_details) ||
    (Array.isArray(leave?.leaveDateDetails) && leave.leaveDateDetails) ||
    [];

  const out: string[] = [];

  for (const item of rawArr) {
    if (typeof item === 'string') {
      const ymd = toYMD(item);
      if (ymd) out.push(ymd);
      continue;
    }

    if (item && typeof item === 'object') {
      const dStr =
        item.date ??
        item.leave_date ??
        item.leaveDate ??
        item.value ??
        item.day ??
        item.selected ??
        null;

      if (typeof dStr === 'string') {
        const ymd = toYMD(dStr);
        if (ymd) out.push(ymd);
        continue;
      }

      const rs = item.start_date ?? item.startDate ?? null;
      const re = item.end_date ?? item.endDate ?? null;
      if (typeof rs === 'string' && typeof re === 'string') {
        out.push(...expandRangeYMD(rs, re));
      }
    }
  }

  return Array.from(new Set(out)).sort();
}

function formatDatesCompactID(dates: string[]): string {
  if (!dates.length) return '—';

  // group by YYYY-MM
  const groups = new Map<string, { year: number; month: number; days: number[] }>();

  for (const ymd of dates) {
    const m = ymd.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) continue;

    const year = Number(m[1]);
    const month = Number(m[2]);
    const day = Number(m[3]);

    const key = `${year}-${pad2(month)}`;
    const g = groups.get(key) ?? { year, month, days: [] };
    g.days.push(day);
    groups.set(key, g);
  }

  const parts = Array.from(groups.values())
    .sort((a, b) => (a.year !== b.year ? a.year - b.year : a.month - b.month))
    .map((g) => {
      const monthName = ID_MONTHS[g.month - 1] ?? '—';
      const dayList = Array.from(new Set(g.days))
        .sort((x, y) => x - y)
        .map(String)
        .join(', ');
      return `${dayList} ${monthName} ${g.year}`;
    });

  return parts.join(' • ');
}
function buildPeriodeCuti(leave: ILeave): string {
  const dates = extractLeaveDates(leave);
  if (dates.length) {
    const list = formatDatesCompactID(dates);
    return `${list} (${dates.length} hari)`;
  }

  const start = leave.start_date;
  const end = leave.end_date || leave.start_date;

  const days = calculateDays(start, end);
  const startLong = start ? formatDateLong(start) : '—';
  const endLong = end ? formatDateLong(end) : '—';

  const range = startLong === endLong ? startLong : `${startLong} s/d ${endLong}`;
  return `${range}${days ? ` (${days} hari)` : ''}`;
}
export default function LeaveFinal({ user, leave }: Props) {
  /* ============ PROFILE ============ */

  const profileName = safeText(`${user.first_name} ${user.last_name}`);
  const profileDivision = safeText(user.department?.name);
  const profilePosition = safeText(user.position?.name);
  const profileBusinessUnit = safeText(user.company?.name);
  const officeName = safeText((user as any)?.office?.name, 'Tangerang');

  const typeName = safeText((leave as any)?.type?.name, 'Cuti');
  const printedDate = formatDateLong(leave.created_at);

  /* ============ APPROVAL ============ */

  const leaveVerifyUrl = buildRequestVerifyUrl('leave', leave.id);
  const leaveQr = leaveVerifyUrl ? buildQrImageUrl(leaveVerifyUrl) : null;

  const mainApproval = useMemo(() => {
    const approvalPriority = ['MANAGER', 'SUPERVISOR', 'DIRECTOR', 'OWNER'] as const;

    return approvalPriority
      .map((level) =>
        leave.approvals?.find(
          (a) =>
            upper(a?.approver_level) === level && ['APPROVE', 'APPROVED'].includes(upper(a?.status))
        )
      )
      .find(Boolean);
  }, [leave.approvals]);

  const mainVerifyUrl = mainApproval ? buildApprovalVerifyUrl('leave', mainApproval.id) : null;

  const mainQr = mainVerifyUrl ? buildQrImageUrl(mainVerifyUrl) : null;

  //=======================================================================================
  const hrApproval = useMemo(
    () =>
      leave.approvals?.find(
        (a) =>
          upper(a?.approver_level) === 'HR' && ['APPROVE', 'APPROVED'].includes(upper(a?.status))
      ),
    [leave.approvals]
  );
  const hrVerifyUrl = hrApproval ? buildApprovalVerifyUrl('leave', hrApproval.id) : null;
  const hrQr = hrVerifyUrl ? buildQrImageUrl(hrVerifyUrl) : null;

  /* ============ UI ============ */
  const periodeCuti = useMemo(() => buildPeriodeCuti(leave), [leave]);
  return (
    <div
      id="print-area"
      className="mx-auto w-full max-w-[830px] rounded-xl border bg-white p-7 text-black shadow-sm print:rounded-none print:border-0 print:shadow-none"
    >
      {/* HEADER LOGO */}
      <Header />

      <div className="text-center text-[13px] font-semibold underline">
        FORMULIR PERMOHONAN CUTI KARYAWAN
      </div>

      {/* DATA KARYAWAN */}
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

      {/* DETAIL CUTI */}
      <div className="mt-2 space-y-2 text-[13px]">
        <div className="flex min-w-0 gap-2">
          <div className="w-40 shrink-0">Jenis Cuti</div>
          <div>:</div>
          <div className="min-w-0 grow border-b border-dotted border-black">{typeName}</div>
        </div>

        <div className="flex min-w-0 gap-2">
          <div className="w-40 shrink-0">Periode Cuti</div>
          <div>:</div>
          <div className="min-w-0 grow border-b border-dotted border-black">{periodeCuti}</div>
        </div>
      </div>

      {/* ALASAN */}
      <div className="mt-4 space-y-1 text-[13px]">
        <div>Keterangan / Alasan</div>
        <div className="mt-1 min-h-[92px] rounded-md border border-dashed border-black/60 p-2 leading-5 whitespace-pre-wrap">
          {leave.note || ' '}
        </div>
      </div>

      {/* PARAGRAF */}
      <div className="mt-4 text-[12.5px]">
        Demikian formulir permohonan cuti ini saya ajukan dengan sebenarnya. Apabila di kemudian
        hari terdapat ketidaksesuaian, saya bersedia menerima konsekuensi sesuai peraturan
        perusahaan yang berlaku.
      </div>

      {/* TANGGAL */}
      <div className="mt-8 text-[12.5px]">
        {officeName}, {printedDate}
      </div>

      {/* TTD */}
      <div className="mt-6 grid grid-cols-3 gap-4 text-center text-[12.5px]">
        {/* Karyawan */}
        <SignatureCard title="Karyawan" name={profileName} qr={leaveQr} />

        {/* Atasan */}
        <SignatureCard
          title="Atasan Langsung"
          name={
            mainApproval
              ? buildApproverName(mainApproval)
              : '......................................'
          }
          qr={mainQr}
        />

        {/* HR */}
        <SignatureCard
          title="Human Capital"
          name={
            hrApproval
              ? `${hrApproval.approver?.first_name ?? ''} ${hrApproval.approver?.last_name ?? ''}`.trim()
              : '..............................'
          }
          qr={hrQr}
        />
      </div>

      {/* FOOTER */}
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
          // eslint-disable-next-line @next/next/no-img-element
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
