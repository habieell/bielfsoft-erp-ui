'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { BusinessTrip } from '@/types/dinas';

import { getMe } from '@/api/employee';
import { fetchUserByEmployeeOne } from '@/features/dinas/finance/pengajuan/hooks/fetchUserByEmployee';
import { mapTripToSuratTugasDraft } from '@/features/dinas/pengajuan/hooks/mapTripToSuratTugasDraft';

/* ================= helpers ================= */

const safeText = (v: any) => String(v ?? '').trim();
const up = (v: any) => safeText(v).toUpperCase();

function toDateSafe(input: any): Date | null {
  const s = safeText(input);
  if (!s) return null;
  const d = new Date(s);
  return Number.isFinite(d.getTime()) ? d : null;
}

function fmtDateIDLong(input: any) {
  const d = toDateSafe(input);
  if (!d) return safeText(input) || '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(d);
}

function fmtTimeHHmm(input: any) {
  const raw = safeText(input);
  if (!raw) return '';
  if (/^\d{1,2}:\d{2}$/.test(raw)) return raw;
  const d = toDateSafe(raw);
  if (!d) return raw;
  return new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Jakarta',
  }).format(d);
}

function firstContract(u: any) {
  return (
    (Array.isArray(u?.contracts) ? u.contracts[0] : null) ||
    u?.contract ||
    u?.current_contract ||
    null
  );
}

function fullNameSimple(u: any) {
  const fn = safeText(u?.first_name);
  const ln = safeText(u?.last_name);
  const full = `${fn} ${ln}`.trim();
  return (
    full ||
    safeText(u?.full_name) ||
    safeText(u?.name) ||
    safeText(u?.email) ||
    safeText(u?.nip) ||
    '-'
  );
}

function pickDeptRobust(u: any) {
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
    '-'
  );
}

function pickPosRobust(u: any) {
  const c0 = firstContract(u);
  return (
    safeText(u?.position?.name) ||
    safeText(u?.job_title) ||
    safeText(u?.position_name) ||
    safeText(c0?.position?.name) ||
    safeText(c0?.job_title) ||
    safeText(c0?.position_name) ||
    '-'
  );
}

function pickCompanyRobust(u: any) {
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
    '-'
  );
}

function getRequester(trip: BusinessTrip) {
  const t: any = trip as any;
  return (trip?.requester as any) || t?.user || t?.requester || null;
}

/** ambil id employee/nip yg paling mungkin dari objek user/employee */
function pickAnyEmployeeKey(obj: any): string {
  if (!obj) return '';
  const candidates = [
    obj?.employee_id,
    obj?.employeeId,
    obj?.employee?.employee_id,
    obj?.employee?.id,
    obj?.employee?.uuid,
    obj?.nip,
    obj?.employee?.nip,
    obj?.contract?.employee_id,
    obj?.current_contract?.employee_id,
  ];

  for (const c of candidates) {
    const v = safeText(c);
    if (v) return v;
  }
  return '';
}

function pickRequesterEmpKey(trip: any): string {
  const req = getRequester(trip as any);
  return (
    pickAnyEmployeeKey(req) ||
    safeText(trip?.requester_employee_id) ||
    safeText(trip?.employee_id) ||
    pickAnyEmployeeKey(trip?.user) ||
    pickAnyEmployeeKey(trip?.requester) ||
    ''
  );
}

function pickManagerEmpKey(trip: any): string {
  const approvals = Array.isArray(trip?.approvals) ? trip.approvals : [];
  const mgr = approvals.find((a: any) => up(a?.approver_level) === 'MANAGER');

  return (
    pickAnyEmployeeKey(mgr?.approver) ||
    safeText(mgr?.approver_employee_id) ||
    safeText(trip?.manager_employee_id) ||
    safeText(trip?.superior_employee_id) ||
    pickAnyEmployeeKey(trip?.manager) ||
    pickAnyEmployeeKey(trip?.superior) ||
    ''
  );
}

function pickHcEmpKey(trip: any): string {
  return (
    pickAnyEmployeeKey(trip?.hc) ||
    pickAnyEmployeeKey(trip?.human_capital) ||
    safeText(trip?.hc_employee_id) ||
    ''
  );
}

/** fallback kalau user tipis: coba baca langsung dari trip kalau ada field denormalize */
function fallbackDeptFromTrip(trip: any, who: 'requester' | 'manager' | 'hc' | 'finance') {
  const t = trip || {};
  const map: Record<string, any[]> = {
    requester: [t?.requester_division_name, t?.requester_department_name],
    manager: [t?.manager_division_name, t?.superior_division_name],
    hc: [t?.hc_division_name, t?.human_capital_division_name],
    finance: [t?.finance_division_name, t?.finance_department_name],
  };
  const arr = map[who] || [];
  for (const v of arr) {
    const s = safeText(v);
    if (s) return s;
  }
  return '-';
}

function fallbackPosFromTrip(trip: any, who: 'requester' | 'manager' | 'hc' | 'finance') {
  const t = trip || {};
  const map: Record<string, any[]> = {
    requester: [t?.requester_position_name, t?.requester_job_title],
    manager: [t?.manager_position_name, t?.superior_position_name],
    hc: [t?.hc_position_name, t?.human_capital_position_name],
    finance: [t?.finance_position_name, t?.finance_job_title],
  };
  const arr = map[who] || [];
  for (const v of arr) {
    const s = safeText(v);
    if (s) return s;
  }
  return '-';
}

function fallbackCompanyFromTrip(trip: any, who: 'requester' | 'manager' | 'hc' | 'finance') {
  const t = trip || {};
  const map: Record<string, any[]> = {
    requester: [t?.requester_company_name, t?.requester_business_unit_name],
    manager: [t?.manager_company_name, t?.superior_company_name],
    hc: [t?.hc_company_name, t?.human_capital_company_name],
    finance: [t?.finance_company_name, t?.finance_business_unit_name],
  };
  const arr = map[who] || [];
  for (const v of arr) {
    const s = safeText(v);
    if (s) return s;
  }
  return '-';
}

async function resolveUserByEmployeeFinanceSafe(key: string) {
  const q = safeText(key);
  if (!q) return null;
  try {
    return await fetchUserByEmployeeOne(q);
  } catch {
    return null;
  }
}

export type RekapFinanceDraftResult = {
  me: any | null;
  suratDraft: any | null;
  loadingProfiles: boolean;
};

export function useRekapDinasFinanceSuratDraft(trip: BusinessTrip | null): RekapFinanceDraftResult {
  const [me, setMe] = useState<any>(null);

  const [requesterProfile, setRequesterProfile] = useState<any>(null);
  const [managerProfile, setManagerProfile] = useState<any>(null);
  const [hcProfile, setHcProfile] = useState<any>(null);

  const [loadingProfiles, setLoadingProfiles] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const m = await getMe();
        if (!mounted) return;
        setMe(m);
      } catch {
        // ignore
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // fetch requester/manager/hc by employee search (finance safe)
  useEffect(() => {
    let mounted = true;
    (async () => {
      if (!trip) return;

      const t: any = trip as any;
      const reqKey = pickRequesterEmpKey(t);
      const mgrKey = pickManagerEmpKey(t);
      const hcKey = pickHcEmpKey(t);

      setLoadingProfiles(true);

      const [reqU, mgrU, hcU] = await Promise.all([
        reqKey ? resolveUserByEmployeeFinanceSafe(reqKey) : Promise.resolve(null),
        mgrKey ? resolveUserByEmployeeFinanceSafe(mgrKey) : Promise.resolve(null),
        hcKey ? resolveUserByEmployeeFinanceSafe(hcKey) : Promise.resolve(null),
      ]);

      if (!mounted) return;
      setRequesterProfile(reqU);
      setManagerProfile(mgrU);
      setHcProfile(hcU);
      setLoadingProfiles(false);
    })();

    return () => {
      mounted = false;
    };
  }, [trip]);

  const deptOf = useCallback(
    (u: any, who: 'requester' | 'manager' | 'hc' | 'finance', tripAny: any) => {
      const v = pickDeptRobust(u);
      if (v && v !== '-') return v;
      return fallbackDeptFromTrip(tripAny, who);
    },
    []
  );

  const posOf = useCallback(
    (u: any, who: 'requester' | 'manager' | 'hc' | 'finance', tripAny: any) => {
      const v = pickPosRobust(u);
      if (v && v !== '-') return v;
      return fallbackPosFromTrip(tripAny, who);
    },
    []
  );

  const companyOf = useCallback(
    (u: any, who: 'requester' | 'manager' | 'hc' | 'finance', tripAny: any) => {
      const v = pickCompanyRobust(u);
      if (v && v !== '-') return v;
      return fallbackCompanyFromTrip(tripAny, who);
    },
    []
  );

  const suratDraft = useMemo(() => {
    if (!trip) return null;

    const t: any = trip as any;

    // base draft dari mapper lama
    let draft: any = mapTripToSuratTugasDraft(trip as any);

    const startISO =
      t?.trip_detail?.start_date ||
      t?.trip_detail?.startDate ||
      t?.start_date ||
      t?.startDate ||
      draft?.periodStart ||
      draft?.startDate ||
      '';

    const endISO =
      t?.trip_detail?.end_date ||
      t?.trip_detail?.endDate ||
      t?.end_date ||
      t?.endDate ||
      draft?.periodEnd ||
      draft?.endDate ||
      '';

    const periodeLabel = `${fmtDateIDLong(startISO)} s/d ${fmtDateIDLong(endISO)}`;

    const startTime =
      t?.trip_detail?.start_time ||
      t?.trip_detail?.startTime ||
      t?.start_time ||
      t?.startTime ||
      draft?.startTime ||
      '';

    const endTime =
      t?.trip_detail?.end_time ||
      t?.trip_detail?.endTime ||
      t?.end_time ||
      t?.endTime ||
      draft?.endTime ||
      '';

    const jamLabel =
      startTime || endTime
        ? `${fmtTimeHHmm(startTime) || '-'} s/d ${fmtTimeHHmm(endTime) || '-'}`
        : safeText(draft?.jam || '');

    draft = {
      ...draft,
      periode: periodeLabel,
      jam: jamLabel,
      periodLabel: periodeLabel,
      timeLabel: jamLabel,
    };

    const requesterRaw = getRequester(trip);
    const req = requesterProfile || requesterRaw;

    if (req) {
      draft = {
        ...draft,
        pengajuName: fullNameSimple(req),
        pengajuDivision: deptOf(req, 'requester', t),
        pengajuPosition: posOf(req, 'requester', t),
        pengajuBusinessUnit: companyOf(req, 'requester', t),
      };
    }

    const mgr =
      managerProfile ||
      (Array.isArray(t?.approvals)
        ? t.approvals.find((a: any) => up(a?.approver_level) === 'MANAGER')?.approver
        : null) ||
      t?.manager ||
      t?.superior ||
      null;

    if (mgr) {
      draft = {
        ...draft,
        atasanName: fullNameSimple(mgr),
        atasanDivision: deptOf(mgr, 'manager', t),
        atasanPosition: posOf(mgr, 'manager', t),
        atasanBusinessUnit: companyOf(mgr, 'manager', t),
      };
    } else {
      draft = {
        ...draft,
        atasanName: safeText(draft?.atasanName) || '-',
        atasanDivision: fallbackDeptFromTrip(t, 'manager'),
        atasanPosition: fallbackPosFromTrip(t, 'manager'),
        atasanBusinessUnit: fallbackCompanyFromTrip(t, 'manager'),
      };
    }

    const hc = hcProfile || t?.hc || t?.human_capital || null;
    if (hc) {
      draft = {
        ...draft,
        hcName: fullNameSimple(hc),
        hcDivision: deptOf(hc, 'hc', t),
        hcPosition: posOf(hc, 'hc', t),
        hcBusinessUnit: companyOf(hc, 'hc', t),
      };
    }

    // members (buat "Menugaskan kepada")
    const members = Array.isArray(t?.members) ? t.members : [];
    const memberUsers = members.map((m: any) => m?.user || m).filter(Boolean);
    const memberNames = memberUsers.map((u: any) => fullNameSimple(u)).filter(Boolean);
    const assigneeNames = memberNames.length ? memberNames.join(', ') : fullNameSimple(req);

    draft = {
      ...draft,
      assigneeNames,
      assigneeDivision: req ? deptOf(req, 'requester', t) : '-',
      assigneePosition: req ? posOf(req, 'requester', t) : '-',
      assigneeBusinessUnit: req ? companyOf(req, 'requester', t) : '-',
    };

    // finance signer = ME (finance role aman)
    if (me) {
      draft = {
        ...draft,
        approvedFinance: true,
        financeName: fullNameSimple(me),
        financeDivision: deptOf(me, 'finance', t),
        financePosition: posOf(me, 'finance', t),
        financeBusinessUnit: companyOf(me, 'finance', t),
      };
    }

    return draft;
  }, [trip, requesterProfile, managerProfile, hcProfile, me, deptOf, posOf, companyOf]);

  return { me, suratDraft, loadingProfiles };
}
