'use client';

import useSWR from 'swr';
import axiosInstance, { endpoints } from '@/utils/axios';
import type { BusinessTrip } from '@/types/dinas';
import { getBusinessTripApprovalDetailFull } from '@/api/dinas';

function norm(v: any) {
  return String(v ?? '').trim();
}

/**
 * ADMIN/HR enrichment key
 * - pakai /v1/user
 */
function keyFromUser(u: any) {
  return norm(u?.id) || norm(u?.nip) || norm(u?.employee_id) || '';
}

async function findUserAdmin(searchKey: string) {
  if (!searchKey) return null;

  const res = await axiosInstance.get(endpoints.user.users, {
    params: { search: searchKey, page: 1, per_page: 1 },
  });

  return res.data?.data?.data?.[0] ?? res.data?.data?.[0] ?? res.data?.data ?? res.data ?? null;
}

function mergeOrgFields(target: any, found: any) {
  if (!found) return target;

  const dept = found?.department ?? found?.division ?? found?.dept ?? null;
  const pos = found?.position ?? found?.job ?? found?.role_position ?? null;

  const company =
    found?.company ?? found?.business_unit ?? found?.businessUnit ?? found?.organization ?? null;

  // ✅ org sering ada di contracts[0]
  const mergedContracts =
    (Array.isArray(target?.contracts) && target.contracts.length ? target.contracts : null) ??
    (Array.isArray(found?.contracts) && found.contracts.length ? found.contracts : null) ??
    target?.contracts ??
    found?.contracts ??
    null;

  return {
    ...target,
    contracts: mergedContracts,

    department: target?.department ?? dept ?? null,
    position: target?.position ?? pos ?? null,

    company: target?.company ?? found?.company ?? null,
    business_unit: target?.business_unit ?? found?.business_unit ?? company ?? null,

    division: target?.division ?? found?.division ?? null,
  };
}

async function enrichOneUserAdmin(u: any) {
  if (!u) return u;

  const key = keyFromUser(u);
  if (!key) return u;

  const found = await findUserAdmin(key);
  if (!found) return u;

  return mergeOrgFields(u, found);
}

async function enrichTripAdmin(trip: BusinessTrip) {
  const t: any = trip as any;

  // requester/user
  if ((trip as any).requester) {
    (trip as any).requester = await enrichOneUserAdmin((trip as any).requester);
  } else if (t?.user) {
    t.user = await enrichOneUserAdmin(t.user);
  }

  // members
  if (Array.isArray((trip as any).members) && (trip as any).members.length) {
    (trip as any).members = await Promise.all(
      (trip as any).members.map(async (m: any) => {
        const mu = m?.user ?? m;
        if (!mu) return m;

        const enriched = await enrichOneUserAdmin(mu);
        return m?.user ? { ...m, user: enriched } : enriched;
      })
    );
  }

  // approvals
  if (Array.isArray((trip as any).approvals) && (trip as any).approvals.length) {
    (trip as any).approvals = await Promise.all(
      (trip as any).approvals.map(async (a: any) => ({
        ...a,
        approver: a?.approver ? await enrichOneUserAdmin(a.approver) : (a?.approver ?? null),
      }))
    );
  }

  return trip;
}

export function usePengajuanDinasDetailAdmin(id?: string) {
  const tripId = String(id || '').trim();

  const swr = useSWR<BusinessTrip>(
    tripId ? ['dinas.hr.detail.full.enriched', tripId] : null,
    async () => {
      const trip = await getBusinessTripApprovalDetailFull(tripId);
      return enrichTripAdmin(trip);
    },
    { revalidateOnFocus: false }
  );

  return {
    data: swr.data,
    loading: swr.isLoading,
    error: swr.error,
    mutate: swr.mutate,
  };
}

export default usePengajuanDinasDetailAdmin;
