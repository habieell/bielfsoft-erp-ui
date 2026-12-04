// ui-hris/src/features/dinas/finance/pengajuan/hooks/useTripSignerHydrate.ts
'use client';

import { useEffect, useMemo, useState } from 'react';
import type { BusinessTrip } from '@/types/dinas';
import type { IUser } from '@/types/employee';
import { getMe, getUserByEmployeeId } from '@/api/employee';
import { safeText } from '../utils/trip-signer';
import { useFinanceApprovalFlags } from './useFinanceApprovalFlags';

function pickEmployeeId(x: any): string {
  const v =
    x?.employee_id ||
    x?.employeeId ||
    x?.employee?.id ||
    x?.employee?.employee_id ||
    x?.employee?.employeeId ||
    x?.user?.employee_id ||
    x?.user?.employeeId ||
    x?.requester_employee_id ||
    x?.manager_employee_id ||
    x?.hc_employee_id ||
    x?.finance_employee_id ||
    '';
  return safeText(v);
}

function pickTripKeyEmployeeId(trip: any, key: string) {
  return (
    safeText(trip?.[key]) ||
    safeText(trip?.trip_detail?.[key]) ||
    safeText(trip?.[key.replace('_employee_id', 'EmployeeId')]) ||
    safeText(trip?.trip_detail?.[key.replace('_employee_id', 'EmployeeId')]) ||
    ''
  );
}

function safeUser(u: any) {
  return u && typeof u === 'object' ? (u as IUser) : null;
}

export function useTripSignerHydrate(trip?: BusinessTrip | null) {
  const [loading, setLoading] = useState(false);

  const [requester, setRequester] = useState<IUser | null>(null);
  const [manager, setManager] = useState<IUser | null>(null);
  const [hr, setHr] = useState<IUser | null>(null);
  const [finance, setFinance] = useState<IUser | null>(null);

  const { approvedFinance } = useFinanceApprovalFlags(trip);

  const ids = useMemo(() => {
    const t: any = trip as any;

    const requesterEmployeeId =
      pickEmployeeId(t?.requester) ||
      pickEmployeeId(t?.user) ||
      pickEmployeeId(t?.employee) ||
      pickTripKeyEmployeeId(t, 'requester_employee_id') ||
      pickTripKeyEmployeeId(t, 'employee_id') ||
      pickEmployeeId(t);

    const managerEmployeeId =
      pickEmployeeId(t?.manager) ||
      pickEmployeeId(t?.approver) ||
      pickEmployeeId(t?.superior) ||
      pickEmployeeId(t?.atasan) ||
      pickTripKeyEmployeeId(t, 'manager_employee_id');

    const hrEmployeeId =
      pickEmployeeId(t?.hr) ||
      pickEmployeeId(t?.human_capital) ||
      pickEmployeeId(t?.hc) ||
      pickEmployeeId(t?.approved_by_hr) ||
      pickEmployeeId(t?.hr_approver) ||
      pickTripKeyEmployeeId(t, 'hc_employee_id') ||
      pickTripKeyEmployeeId(t, 'hr_employee_id');

    const financeEmployeeId =
      pickEmployeeId(t?.finance) ||
      pickEmployeeId(t?.finance_approver) ||
      pickEmployeeId(t?.approved_by_finance) ||
      pickEmployeeId(t?.finance_pic) ||
      pickTripKeyEmployeeId(t, 'finance_employee_id') ||
      pickTripKeyEmployeeId(t, 'finance_approved_by_employee_id');

    return {
      requesterEmployeeId,
      managerEmployeeId,
      hrEmployeeId,
      financeEmployeeId,
    };
  }, [trip]);

  useEffect(() => {
    let alive = true;

    async function run() {
      if (!trip) return;

      setLoading(true);
      try {
        // me only needed when finance is approved but financeEmployeeId missing
        const me = approvedFinance ? await getMe().catch(() => null) : null;
        const meEmpId = pickEmployeeId(me);

        const financeEmpIdFinal = ids.financeEmployeeId || (approvedFinance ? meEmpId : '');

        const [r, m, h, f] = await Promise.all([
          ids.requesterEmployeeId
            ? getUserByEmployeeId(ids.requesterEmployeeId)
            : Promise.resolve(null),
          ids.managerEmployeeId
            ? getUserByEmployeeId(ids.managerEmployeeId)
            : Promise.resolve(null),
          ids.hrEmployeeId ? getUserByEmployeeId(ids.hrEmployeeId) : Promise.resolve(null),
          financeEmpIdFinal ? getUserByEmployeeId(financeEmpIdFinal) : Promise.resolve(null),
        ]);

        if (!alive) return;
        setRequester(safeUser(r));
        setManager(safeUser(m));
        setHr(safeUser(h));
        setFinance(safeUser(f));
      } finally {
        if (alive) setLoading(false);
      }
    }

    run();
    return () => {
      alive = false;
    };
  }, [trip, ids, approvedFinance]);

  return { loading, requester, manager, hr, finance };
}
