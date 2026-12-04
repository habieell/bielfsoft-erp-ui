'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { getUserById, getUserByEmployeeId } from '@/api/employee';
import type { IUser } from '@/types/employee';

/* ===================== Types ===================== */

type HrTripDetail = {
  id: string;

  requester_id?: string | null;
  pic_user_id?: string | null;

  requester?: any;
  approvals?: Array<{
    approver_id?: string | null;
    approver_level?: string | null; // MANAGER, HR, FINANCE, etc
    status?: string | null;
    approver?: any; // bisa “tipis”
  }>;

  members?: Array<{
    role?: string | null; // PIC, MEMBER
    user?: { id?: string | null } | null; // biasanya tipis
  }>;
};

export type OrgLite = {
  id?: string | null;
  name: string;
  division: string;
  position: string;
  businessUnit: string;
};

export type HydratedTripPeople = {
  requester: IUser | null;
  manager: IUser | null;
  pic: IUser | null;
  members: IUser[];

  requesterOrg: OrgLite;
  managerOrg: OrgLite;
  picOrg: OrgLite;
  memberOrgs: OrgLite[];
};

/* ===================== Helpers ===================== */

function up(v: any) {
  return String(v ?? '')
    .trim()
    .toUpperCase();
}

function fullName(u?: any) {
  const first = String(u?.first_name ?? '').trim();
  const last = String(u?.last_name ?? '').trim();
  const name = [first, last].filter(Boolean).join(' ').trim();
  return name || String(u?.full_name ?? u?.name ?? u?.email ?? '').trim();
}

function firstContract(u: any) {
  return (
    (Array.isArray(u?.contracts) ? u.contracts[0] : null) ||
    u?.contract ||
    u?.current_contract ||
    null
  );
}

/** Org reader tahan banting (root / contract fallback) */
function toOrg(u?: any): OrgLite {
  const c0 = firstContract(u);

  const division =
    u?.department?.name ||
    u?.division?.name ||
    u?.department_name ||
    u?.division_name ||
    c0?.department?.name ||
    c0?.division?.name ||
    c0?.department_name ||
    c0?.division_name ||
    '-';

  const position =
    u?.position?.name ||
    u?.job_title ||
    u?.position_name ||
    c0?.position?.name ||
    c0?.job_title ||
    c0?.position_name ||
    '-';

  const businessUnit =
    u?.company?.name ||
    u?.business_unit?.name ||
    u?.business_unit_name ||
    u?.company_name ||
    c0?.company?.name ||
    c0?.business_unit?.name ||
    c0?.business_unit_name ||
    c0?.company_name ||
    '-';

  return {
    id: u?.id ?? null,
    name: fullName(u) || '-',
    division: String(division || '-'),
    position: String(position || '-'),
    businessUnit: String(businessUnit || '-'),
  };
}

function uniq(arr: Array<string | null | undefined>) {
  return Array.from(new Set(arr.filter(Boolean) as string[]));
}

async function safeGetUserSmart(id?: string | null): Promise<IUser | null> {
  const v = String(id ?? '').trim();
  if (!v) return null;

  // 1) try user_id
  try {
    const u = await getUserById(v);
    if (u) return u;
  } catch {
    // ignore
  }

  // 2) try employee_id
  try {
    const byEmp = await getUserByEmployeeId(v);
    if (!byEmp) return null;

    const uid = String((byEmp as any)?.id ?? '').trim();
    if (uid) {
      try {
        const full = await getUserById(uid);
        return full ?? byEmp;
      } catch {
        return byEmp;
      }
    }

    return byEmp;
  } catch {
    // ignore
  }

  return null;
}

/* ===================== Hook ===================== */

export function useBusinessTripHrHydrate(detail?: HrTripDetail | null) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [people, setPeople] = useState<HydratedTripPeople>(() => ({
    requester: null,
    manager: null,
    pic: null,
    members: [],

    requesterOrg: { name: '-', division: '-', position: '-', businessUnit: '-' },
    managerOrg: { name: '-', division: '-', position: '-', businessUnit: '-' },
    picOrg: { name: '-', division: '-', position: '-', businessUnit: '-' },
    memberOrgs: [],
  }));

  const refresh = useCallback(async () => {
    if (!detail?.id) return;

    setLoading(true);
    setError(null);

    try {
      // requester
      const requesterId = detail.requester_id || detail.requester?.id || null;

      // manager: approvals level MANAGER
      const managerApproval = (detail.approvals || []).find(
        (a) => up(a?.approver_level) === 'MANAGER'
      );

      /**
       * ✅ FIX: prioritas approver.id dulu
       * karena approver_id sering employee_id / id lain
       */
      const managerId = managerApproval?.approver?.id || managerApproval?.approver_id || null;

      // pic: prefer pic_user_id, fallback role PIC
      const picFromMembers = (detail.members || []).find((m) => up(m?.role) === 'PIC');
      const picId = detail.pic_user_id || picFromMembers?.user?.id || null;

      // members
      const memberIds = uniq((detail.members || []).map((m) => m?.user?.id));

      // fetch parallel
      const [requester, manager, pic, memberUsers] = await Promise.all([
        safeGetUserSmart(requesterId),
        safeGetUserSmart(managerId),
        safeGetUserSmart(picId),
        Promise.all(memberIds.map((x) => safeGetUserSmart(x))),
      ]);

      const members = (memberUsers || []).filter(Boolean) as IUser[];

      setPeople({
        requester,
        manager,
        pic,
        members,

        requesterOrg: toOrg(requester),
        managerOrg: toOrg(manager),
        picOrg: toOrg(pic),
        memberOrgs: members.map(toOrg),
      });
    } catch (e: any) {
      setError(String(e?.message || 'Gagal hydrate user profile'));
    } finally {
      setLoading(false);
    }
  }, [detail]);

  useEffect(() => {
    if (!detail?.id) return;
    refresh();
  }, [detail?.id, refresh]);

  return useMemo(
    () => ({
      ...people,
      loading,
      error,
      refresh,
    }),
    [people, loading, error, refresh]
  );
}

export default useBusinessTripHrHydrate;
