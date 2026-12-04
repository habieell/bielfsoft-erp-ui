// ui-hris/src/features/dinas/pengajuan/hooks/mapTripToSuratTugasDraft.ts

import type { BusinessTrip } from '@/types/dinas';

function safeText(v: any): string {
  return String(v ?? '').trim();
}

function looksUUID(v: any) {
  const s = safeText(v);
  return !!s && s.includes('-') && s.length >= 32;
}

function toFullName(u: any): string {
  if (!u) return '';
  // kalau u string UUID -> jangan dianggap nama
  if (typeof u === 'string') return looksUUID(u) ? '' : safeText(u);

  const fn = safeText(u.first_name);
  const ln = safeText(u.last_name);
  const full = `${fn} ${ln}`.trim();
  return full || safeText(u.full_name) || safeText(u.name) || safeText(u.email) || '';
}

function firstContract(u: any) {
  return (
    (Array.isArray(u?.contracts) ? u.contracts[0] : null) ||
    u?.contract ||
    u?.current_contract ||
    null
  );
}

function pickDept(u: any): string {
  const c0 = firstContract(u);
  return (
    safeText(u?.department?.name) ||
    safeText(u?.division?.name) ||
    safeText(u?.department_name) ||
    safeText(u?.division_name) ||
    safeText(c0?.department?.name) ||
    safeText(c0?.division?.name) ||
    safeText(c0?.department_name) ||
    safeText(c0?.division_name) ||
    ''
  );
}

function pickPosition(u: any): string {
  const c0 = firstContract(u);
  return (
    safeText(u?.position?.name) ||
    safeText(u?.job_title) ||
    safeText(u?.position_name) ||
    safeText(c0?.position?.name) ||
    safeText(c0?.job_title) ||
    safeText(c0?.position_name) ||
    ''
  );
}

function pickCompany(u: any): string {
  const c0 = firstContract(u);
  return (
    safeText(u?.company?.name) ||
    safeText(u?.business_unit?.name) ||
    safeText(u?.business_unit_name) ||
    safeText(u?.company_name) ||
    safeText(c0?.company?.name) ||
    safeText(c0?.business_unit?.name) ||
    safeText(c0?.business_unit_name) ||
    safeText(c0?.company_name) ||
    ''
  );
}

function normalizeTime(v?: string | null): string {
  const s = safeText(v);
  if (!s) return '';
  if (s.includes('T')) {
    const m = s.match(/T(\d{2}:\d{2})/);
    if (m?.[1]) return m[1];
  }
  if (/^\d{2}:\d{2}/.test(s)) return s.slice(0, 5);
  return s;
}

/* ===================== approvals helpers ===================== */

function normalizeApprovalStatus(v: any) {
  const s = String(v ?? '')
    .trim()
    .toUpperCase();
  if (['APPROVED', 'APPROVE', 'ACCEPTED', 'DONE', 'SUCCESS'].includes(s)) return 'APPROVED';
  if (['REJECTED', 'REJECT', 'DECLINED'].includes(s)) return 'REJECTED';
  if (['PENDING', 'WAITING', 'ONPROCESS', 'ON_PROCESS', 'IN_PROGRESS'].includes(s))
    return 'PENDING';
  return s;
}

function approvalsList(trip: any) {
  return Array.isArray(trip?.approvals) ? trip.approvals : [];
}

function isLevelApproved(trip: BusinessTrip, levels: string[]) {
  const approvals = approvalsList(trip);
  return approvals.some((a: any) => {
    const lvl = String(a?.approver_level || '').toUpperCase();
    const st = normalizeApprovalStatus(a?.status);
    return levels.includes(lvl) && st === 'APPROVED';
  });
}

function findApprovalApprover(trip: BusinessTrip, level: string) {
  const list = approvalsList(trip);
  const found = list.find((a: any) => String(a?.approver_level || '').toUpperCase() === level);
  return found?.approver ?? null;
}

function findApprovalApproverByLevels(trip: BusinessTrip, levels: string[]) {
  const list = approvalsList(trip);
  const found = list.find((a: any) => {
    const lvl = String(a?.approver_level || '').toUpperCase();
    return levels.includes(lvl);
  });
  return found?.approver ?? null;
}

/** prefer injected manager (base.manager), fallback approvals */
function resolveManager(trip: any) {
  if (trip?.manager) return trip.manager;
  if (trip?.atasan) return trip.atasan;
  if (trip?.supervisor) return trip.supervisor;
  return findApprovalApprover(trip, 'MANAGER');
}

function resolveHC(trip: any) {
  if (trip?.hc) return trip.hc;
  if (trip?.hr) return trip.hr;
  if (trip?.human_capital) return trip.human_capital;
  return findApprovalApproverByLevels(trip, ['HC', 'HR']);
}

function resolveFinance(trip: any) {
  // kalau BE inject object finance
  if (trip?.finance && typeof trip.finance === 'object') return trip.finance;
  if (trip?.finance_approver && typeof trip.finance_approver === 'object')
    return trip.finance_approver;
  if (trip?.approved_by_finance && typeof trip.approved_by_finance === 'object')
    return trip.approved_by_finance;

  // fallback: approvals (kalau approver object)
  const ap = findApprovalApproverByLevels(trip, ['FINANCE']);
  return typeof ap === 'object' ? ap : null;
}

/* ===================== advance helpers ===================== */

function pickAdvance(trip: any): any | null {
  return (
    trip?.advance ||
    trip?.trip_advance ||
    (Array.isArray(trip?.trip_advances) ? trip.trip_advances?.[0] : null) ||
    (Array.isArray(trip?.business_trip_advances) ? trip.business_trip_advances?.[0] : null) ||
    trip?.trip_detail?.advance ||
    trip?.trip_detail?.trip_advance ||
    (Array.isArray(trip?.trip_detail?.trip_advances)
      ? trip.trip_detail.trip_advances?.[0]
      : null) ||
    (Array.isArray(trip?.trip_detail?.business_trip_advances)
      ? trip.trip_detail.business_trip_advances?.[0]
      : null) ||
    null
  );
}

export function pickAdvanceApprovedById(trip: any): string {
  const adv = pickAdvance(trip);
  return safeText(
    adv?.approved_by ??
      adv?.approvedBy ??
      adv?.finance_approved_by ??
      adv?.financeApprovedBy ??
      adv?.finance_verified_by ??
      adv?.financeVerifiedBy ??
      adv?.verified_by ??
      adv?.verifiedBy ??
      ''
  );
}

export function pickAdvanceApprovedByFirstName(trip: any): string {
  const adv = pickAdvance(trip);
  return safeText(
    adv?.approved_by_first_name ??
      adv?.approvedByFirstName ??
      adv?.finance_approved_by_first_name ??
      adv?.financeApprovedByFirstName ??
      ''
  );
}

export function pickAdvanceApprovedByLastName(trip: any): string {
  const adv = pickAdvance(trip);
  return safeText(
    adv?.approved_by_last_name ??
      adv?.approvedByLastName ??
      adv?.finance_approved_by_last_name ??
      adv?.financeApprovedByLastName ??
      ''
  );
}

function isFinanceApprovedFromAdvance(trip: any): boolean {
  const adv = pickAdvance(trip);
  if (!adv) return false;

  const st = String(adv?.status || '').toUpperCase();
  if (['APPROVED', 'PAID', 'PENDING_PAYMENT', 'REALIZED'].includes(st)) return true;

  if (adv?.approved_at || adv?.approvedAt) return true;

  const approvedBy = pickAdvanceApprovedById(trip);
  if (approvedBy) return true;

  if (adv?.finance_verified_at || adv?.financeVerifiedAt) return true;

  return false;
}

/* ===================== types ===================== */

export type SuratTugasDraft = {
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

  memberNames?: string[];
  assigneeNames?: string;

  assigneeDivision?: string;
  assigneePosition?: string;
  assigneeBusinessUnit?: string;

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

  // ✅ baru
  financeApprovedById?: string;
  financeApprovedByFirstName?: string;
  financeApprovedByLastName?: string;

  approvedManager?: boolean;
  approvedHC?: boolean;
  approvedFinance?: boolean;

  approvals?: BusinessTrip['approvals'];
};

export type SuratTugasOverride = Partial<
  Pick<SuratTugasDraft, 'approvedManager' | 'approvedHC' | 'approvedFinance'>
>;

export function mapTripToSuratTugasDraft(
  trip: BusinessTrip,
  override?: SuratTugasOverride
): SuratTugasDraft {
  const t: any = trip as any;

  const requester = (trip as any).requester ?? t.user ?? t.requester ?? null;

  const manager = resolveManager(trip);
  const hc = resolveHC(trip);
  const financeObj = resolveFinance(trip);

  const members = Array.isArray((trip as any).members) ? (trip as any).members : [];
  const memberUsers = members.map((m: any) => m?.user).filter(Boolean);
  const memberNames = memberUsers.map(toFullName).filter(Boolean);

  const typeName = safeText(t?.type_info?.name) || safeText(t?.type_info?.code) || 'Dinas';

  const destination =
    safeText((trip as any)?.trip_detail?.trip_destination) || safeText(t?.destination) || '-';
  const note =
    safeText((trip as any)?.note) ||
    safeText((trip as any)?.trip_detail?.note) ||
    safeText(t?.note) ||
    '-';

  const needsVehicle = !!(trip as any)?.trip_detail?.requires_company_vehicle;

  // ✅ jangan cuma rely ke flag trip_detail, karena kadang advance ada tapi flag false
  const adv0 = pickAdvance(trip);
  const needsCashAdvance =
    !!(trip as any)?.trip_detail?.needs_cash_advance ||
    (Array.isArray((trip as any)?.trip_advances) && (trip as any).trip_advances.length > 0) ||
    !!adv0;

  const startTime = normalizeTime(
    (trip as any)?.start_time ??
      t?.start_time ??
      (trip as any)?.trip_detail?.start_time ??
      (trip as any)?.trip_detail?.time_start ??
      (trip as any)?.trip_detail?.start_hour
  );
  const endTime = normalizeTime(
    (trip as any)?.end_time ??
      t?.end_time ??
      (trip as any)?.trip_detail?.end_time ??
      (trip as any)?.trip_detail?.time_end ??
      (trip as any)?.trip_detail?.end_hour
  );

  const approvedManagerRaw = isLevelApproved(trip, ['MANAGER']);
  const approvedHCRaw = isLevelApproved(trip, ['HC', 'HR']);
  const approvedFinanceRaw =
    isLevelApproved(trip, ['FINANCE']) || isFinanceApprovedFromAdvance(trip);

  const today = new Date();
  const printedDate = today.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  const picUser = memberUsers[0] ?? requester;

  const financeApprovedById = pickAdvanceApprovedById(trip);
  const financeApprovedByFirstName = pickAdvanceApprovedByFirstName(trip);
  const financeApprovedByLastName = pickAdvanceApprovedByLastName(trip);
  const financeNameFromAdvance = safeText(
    [financeApprovedByFirstName, financeApprovedByLastName].filter(Boolean).join(' ')
  );

  // ✅ financeName: prefer object (kalau ada), else fallback dari advance name, else kosong (biar print bisa pakai dash)
  const financeNameFromObj = toFullName(financeObj);
  const financeName = financeNameFromObj || financeNameFromAdvance || '';

  return {
    tripId: (trip as any)?.id,
    printedDate,

    typeName,
    typeCode: safeText(t?.type_info?.code),

    pengajuName: toFullName(requester) || '-',
    pengajuDivision: pickDept(requester) || '-',
    pengajuPosition: pickPosition(requester) || '-',
    pengajuBusinessUnit: pickCompany(requester) || '-',

    atasanName: toFullName(manager) || '-',
    atasanDivision: pickDept(manager) || '-',
    atasanPosition: pickPosition(manager) || '-',
    atasanBusinessUnit: pickCompany(manager) || '-',

    picName: toFullName(picUser) || '-',
    picDivision: pickDept(picUser) || '-',
    picPosition: pickPosition(picUser) || '-',
    picBusinessUnit: pickCompany(picUser) || '-',

    memberNames,
    assigneeNames: memberNames.length ? memberNames.join(', ') : '',

    startDate: safeText((trip as any)?.start_date) || '-',
    endDate: safeText((trip as any)?.end_date) || '-',
    startTime: startTime || '-',
    endTime: endTime || '-',

    destination,
    note,

    needsVehicle,
    needsCashAdvance,

    hcName: toFullName(hc) || '-',
    hcDivision: pickDept(hc) || '-',
    hcPosition: pickPosition(hc) || '-',
    hcBusinessUnit: pickCompany(hc) || '-',

    financeName,
    financeDivision: pickDept(financeObj) || '-',
    financePosition: pickPosition(financeObj) || '-',
    financeBusinessUnit: pickCompany(financeObj) || '-',

    financeApprovedById: financeApprovedById || undefined,
    financeApprovedByFirstName: financeApprovedByFirstName || undefined,
    financeApprovedByLastName: financeApprovedByLastName || undefined,

    approvedManager: override?.approvedManager ?? approvedManagerRaw,
    approvedHC: override?.approvedHC ?? approvedHCRaw,
    approvedFinance: override?.approvedFinance ?? approvedFinanceRaw,

    approvals: (trip as any)?.approvals,
  };
}
