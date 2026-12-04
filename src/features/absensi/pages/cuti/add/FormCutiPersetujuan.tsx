'use client';

import Image from 'next/image';

import type { ILeave } from '@/types/attendance';
import type { IUser } from '@/types/employee';
import { formatDateLong, calculateDays } from '@/utils/datetime';

/* ================= Helpers ================= */

type Logos = {
  left: string;
  mid?: string;
  right: string;
};

type Props = {
  /** data leave (detail) */
  leave: ILeave;

  requester?: IUser | null;
  officeNameOverride?: string;

  logos?: Logos;

  /** signature image urls (opsional, untuk tampilkan tanda tangan selain QR) */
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

function upper(v?: string | null) {
  return (v || '').toString().toUpperCase();
}

function isApprovedStatus(v?: string | null) {
  const s = upper(v);
  return s === 'APPROVE' || s === 'APPROVED' || s === 'DONE';
}

function findApproval(leave: any, level: 'MANAGER' | 'HR') {
  const list: any[] = Array.isArray(leave?.approvals) ? leave.approvals : [];

  return (
    list.find(
      (a) =>
        upper(a?.approver_level) === level || upper(a?.level) === level || upper(a?.role) === level
    ) || null
  );
}

function approverNameFromApproval(a: any): string | null {
  const ap = a?.approver || a?.approved_by || a?.user || a?.employee;
  if (!ap) return null;

  const fn = ap?.first_name || ap?.firstName || '';
  const ln = ap?.last_name || ap?.lastName || '';
  const full = `${fn} ${ln}`.trim();
  return full || ap?.name || ap?.nip || ap?.id || null;
}

function safeText(v: any, fallback = '—') {
  const s = (v ?? '').toString().trim();
  return s ? s : fallback;
}

function toIsoLocalMidnightIfDateOnly(v: string) {
  // "YYYY-MM-DD" -> "YYYY-MM-DDT00:00:00" (biar gak geser hari karena timezone)
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return `${v}T00:00:00`;
  return v;
}

function normalizeDateStr(v: any): string | null {
  if (!v) return null;

  if (typeof v === 'string') {
    const s = v.trim();
    if (!s) return null;
    return toIsoLocalMidnightIfDateOnly(s);
  }

  if (typeof v === 'object') {
    const pick =
      v.date ||
      v.day ||
      v.value ||
      v.selected_date ||
      v.selectedDate ||
      v.leave_date ||
      v.leaveDate ||
      v.start_date ||
      v.startDate;
    if (typeof pick === 'string') return toIsoLocalMidnightIfDateOnly(pick.trim());
  }

  return null;
}

function uniqSortIsoDates(list: string[]) {
  const uniq = Array.from(new Set(list.filter(Boolean)));
  uniq.sort((a, b) => new Date(a).getTime() - new Date(b).getTime());
  return uniq;
}

/**
 * Ambil tanggal-tanggal pilihan cuti (mode baru).
 * Support banyak kemungkinan field dari backend/frontend.
 */
function extractSelectedDates(leave: any): string[] {
  const pools: any[] = [];

  // array langsung
  pools.push(leave?.dates);
  pools.push(leave?.selected_dates);
  pools.push(leave?.selectedDates);
  pools.push(leave?.leave_dates);
  pools.push(leave?.leaveDates);
  pools.push(leave?.date_list);
  pools.push(leave?.dateList);

  // nested umum
  pools.push(leave?.detail?.dates);
  pools.push(leave?.details?.dates);
  pools.push(leave?.meta?.dates);

  // items/details list object
  pools.push(
    Array.isArray(leave?.items) ? leave.items.map((x: any) => x?.date ?? x?.day ?? x?.value) : null
  );
  pools.push(
    Array.isArray(leave?.details)
      ? leave.details.map((x: any) => x?.date ?? x?.day ?? x?.value)
      : null
  );

  const flat: any[] = pools
    .flat()
    .filter(Boolean)
    .flatMap((x: any) => (Array.isArray(x) ? x : [x]));

  const normalized = flat.map(normalizeDateStr).filter(Boolean) as string[];
  return uniqSortIsoDates(normalized);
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
  // contoh: "Februari 2026"
  return new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(d);
}

function formatSelectedDatesSmart(dates: string[]) {
  const list = uniqSortIsoDates(dates);
  if (list.length === 0) return '—';

  // kalau satu bulan/tahun yang sama: "01, 03, 05 Februari 2026"
  if (sameMonthYear(list)) {
    const days = list.map((x) => String(new Date(x).getDate()));
    return `${days.join(', ')} ${monthYearID(list[0])}`;
  }

  // kalau beda bulan: list panjang
  return list.map((x) => formatDateLong(x)).join(', ');
}

function fmtLongSafe(iso?: string | null) {
  const s = (iso ?? '').toString().trim();
  if (!s) return '—';
  return formatDateLong(s);
}

/* ================= Component ================= */

export default function FormCutiPersetujuan({
  leave,
  requester,
  officeNameOverride,
  logos = { left: '/branding/jkerp-mark.png', right: '/branding/jkerp-mark.png' },
  signatures,
}: Props) {
  /* ============ PROFILE (samain kaya FormCetakCuti) ============ */

  const profileName = safeText(
    `${requester?.first_name ?? ''} ${requester?.last_name ?? ''}`.trim(),
    '—'
  );

  const profileDivision = safeText(requester?.department?.name);
  const profilePosition = safeText(requester?.position?.name);
  const profileBusinessUnit = safeText(requester?.company?.name);

  // lokasi cetak: prioritas override -> requester.office.name -> default Tangerang
  const officeName = safeText(officeNameOverride ?? (requester as any)?.office?.name, 'Tangerang');

  const typeName =
    (leave as any)?.type?.name ||
    (leave as any)?.type_name ||
    (leave as any)?.typeName ||
    (leave as any)?.jenis ||
    'Cuti';

  // ✅ NEW: mode tanggal terpilih (1,3,5 dst)
  const pickedDates = extractSelectedDates(leave);
  const hasPicked = pickedDates.length > 0;

  const startIso = (leave as any)?.start_date || (leave as any)?.startDate || null;
  const endIso = (leave as any)?.end_date || (leave as any)?.endDate || null;

  const startDate = hasPicked ? fmtLongSafe(pickedDates[0]) : fmtLongSafe(startIso);
  const endDate = hasPicked
    ? fmtLongSafe(pickedDates[pickedDates.length - 1])
    : fmtLongSafe(endIso);

  const days = hasPicked ? pickedDates.length : calculateDays(startIso, endIso);

  const printedDate = fmtLongSafe((leave as any)?.created_at ?? new Date().toISOString());

  const periodeText = hasPicked
    ? formatSelectedDatesSmart(pickedDates)
    : startDate !== '—' && endDate !== '—'
      ? `${startDate} s/d ${endDate}`
      : startDate !== '—'
        ? startDate
        : endDate !== '—'
          ? endDate
          : '—';

  /* ============ APPROVAL (samain pola FormCetakCuti) ============ */

  const managerApproval = findApproval(leave, 'MANAGER');
  const hrApproval = findApproval(leave, 'HR');

  const managerApproved = isApprovedStatus(managerApproval?.status);
  const hrApproved = isApprovedStatus(hrApproval?.status);

  const managerName =
    (managerApproved ? approverNameFromApproval(managerApproval) : null) ||
    (managerApproval ? approverNameFromApproval(managerApproval) : null) ||
    (managerApproval?.approver_name ? String(managerApproval.approver_name) : null) ||
    '........................................';

  const hrName =
    (hrApproved ? approverNameFromApproval(hrApproval) : null) ||
    (hrApproval ? approverNameFromApproval(hrApproval) : null) ||
    (hrApproval?.approver_name ? String(hrApproval.approver_name) : null) ||
    '........................................';

  /* ============ QR ============ */

  const qrEmployee = buildQrUrl((leave as any)?.id, 'EMPLOYEE');
  const qrManager = managerApproved ? buildQrUrl((leave as any)?.id, 'MANAGER') : null;
  const qrHr = hrApproved ? buildQrUrl((leave as any)?.id, 'HR') : null;

  /* ============ SIGNATURES (opsional) ============ */

  const requesterSignature = signatures?.requester;
  const approverSignature = signatures?.approver;
  const hrSignature = signatures?.hr;

  // label atasan: samain logic yg lama
  const lowerPos = (profilePosition || '').toLowerCase();
  const isManager = lowerPos.includes('manager');
  const approverLabel = isManager ? 'Direktur Utama' : 'Atasan Langsung';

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
          ['Nama', profileName],
          ['Divisi', profileDivision],
          ['Jabatan', profilePosition],
          ['Business Units', profileBusinessUnit],
        ].map(([k, v]) => (
          <div key={k as string} className="flex min-w-0 gap-2">
            <div className="w-40 shrink-0">{k}</div>
            <div>:</div>
            <div className="min-w-0 grow border-b border-dotted border-black">{v as string}</div>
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
          <div className="min-w-0 grow border-b border-dotted border-black [overflow-wrap:anywhere] break-words whitespace-pre-wrap">
            {periodeText}
            {days ? `  (${days} hari)` : null}
          </div>
        </div>
      </div>

      {/* ALASAN */}
      <div className="mt-4 space-y-1 text-[13px]">
        <div>Keterangan / Alasan</div>
        <div className="mt-1 min-h-[92px] rounded-md border border-dashed border-black/60 p-2 leading-5 whitespace-pre-wrap">
          {(leave as any)?.note || (leave as any)?.reason || ' '}
        </div>
      </div>

      {/* PARAGRAF PENUTUP */}
      <div className="mt-4 text-[12.5px]">
        Demikian formulir permohonan cuti ini saya ajukan dengan sebenarnya. Apabila di kemudian
        hari terdapat ketidaksesuaian, saya bersedia menerima konsekuensi sesuai peraturan
        perusahaan yang berlaku.
      </div>

      {/* lokasi + tanggal cetak */}
      <div className="mt-8 text-[12.5px]">
        {officeName}, {printedDate}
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

            {requesterSignature ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={requesterSignature}
                alt="Tanda tangan karyawan"
                className="h-[60px] w-auto object-contain"
              />
            ) : null}
          </div>

          <div className="mt-4 w-full border-t border-dotted border-black pt-1">{profileName}</div>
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

            {approverSignature ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={approverSignature}
                alt="Tanda tangan atasan"
                className="h-[60px] w-auto object-contain"
              />
            ) : null}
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

            {hrSignature ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={hrSignature}
                alt="Tanda tangan HR"
                className="h-[60px] w-auto object-contain"
              />
            ) : null}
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
