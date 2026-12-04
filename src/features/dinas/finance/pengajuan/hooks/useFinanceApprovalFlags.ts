// ui-hris/src/features/dinas/finance/pengajuan/hooks/useFinanceApprovalFlags.ts
'use client';

import { useMemo } from 'react';
import type { BusinessTrip } from '@/types/dinas';
import { safeText, up } from '../utils/trip-signer';

function isApprovedStatus(v?: any) {
  const s = up(v);
  return s === 'APPROVE' || s === 'APPROVED' || s === 'PAID' || s === 'REALIZED';
}

function getApprovalByLevel(approvals: any[], level: string) {
  const key = up(level);
  const hit = (approvals || []).find((a: any) => {
    const lvl = up(a?.approver_level);
    return lvl === key || lvl.includes(key);
  });

  return {
    exists: !!hit,
    approved: !!hit && isApprovedStatus(hit?.status),
    approver: hit?.approver ?? null,
    actionAt: hit?.action_at ?? hit?.actionAt ?? null,
  };
}

function pickAdvance(trip: any) {
  return (
    trip?.advance ||
    trip?.trip_advance ||
    (Array.isArray(trip?.trip_advances) ? trip.trip_advances?.[0] : null) ||
    null
  );
}

/**
 * Sumber kebenaran approval flags:
 * - Manager/HC: dari trip.approvals (kalau ada)
 * - Finance: dari approvals kalau ada, kalau tidak fallback dari advance/payment fields
 */
export function useFinanceApprovalFlags(trip?: BusinessTrip | null) {
  return useMemo(() => {
    const t: any = trip as any;
    const approvals = (t?.approvals || []) as any[];

    const manager = getApprovalByLevel(approvals, 'MANAGER');
    const hc = getApprovalByLevel(approvals, 'HR')?.approved
      ? getApprovalByLevel(approvals, 'HR')
      : getApprovalByLevel(approvals, 'HC');

    const financeFromApprovals =
      getApprovalByLevel(approvals, 'FINANCE')?.approved ||
      getApprovalByLevel(approvals, 'FINANCE')?.exists;

    const advance = pickAdvance(t);
    const advanceStatus = up(advance?.status);

    // fallback kuat: kalau ada payment/approval finance di advance, anggap finance should show
    const financeFallbackApproved =
      isApprovedStatus(advanceStatus) ||
      !!advance?.approved_at ||
      !!advance?.approvedAt ||
      !!advance?.paid_at ||
      !!advance?.paidAt ||
      up(t?.finance_status) === 'APPROVED' ||
      !!t?.finance_approved_at ||
      !!t?.financeApprovedAt ||
      up(advance?.payment_status) === 'PAID' ||
      up(advance?.realization_status) === 'REALIZED' ||
      up(advance?.realization_payment_status) === 'PAID';

    return {
      approvedManager: manager.approved,
      approvedHC: hc.approved,
      approvedFinance: financeFromApprovals || financeFallbackApproved,

      managerApprover: manager.approver,
      hcApprover: hc.approver,
      // financeApprover: kalau ga ada di approvals ya null, nanti kita isi pakai "me"
      financeApprover: getApprovalByLevel(approvals, 'FINANCE')?.approver ?? null,

      advanceStatus: safeText(advance?.status),
    };
  }, [trip]);
}
