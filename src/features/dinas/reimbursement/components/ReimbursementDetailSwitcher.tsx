'use client';

import { useMemo } from 'react';
import type { ComponentType } from 'react';

import { useAuthContext } from '@/auth/hooks';

import EmployeeDynamicSectionRaw from './dynamic-sections/EmployeeDynamicSection';
import FinanceDynamicSectionRaw from './dynamic-sections/FinanceDynamicSection';

type FinanceDynProps = { reimbursementId: string };
type EmployeeDynProps = { reimbursementId: string; mode?: string };

// (Optional) cast biar TS gak ngira component-nya no-props
const FinanceDynamicSection = FinanceDynamicSectionRaw as unknown as ComponentType<FinanceDynProps>;
const EmployeeDynamicSection =
  EmployeeDynamicSectionRaw as unknown as ComponentType<EmployeeDynProps>;

function isFinanceRole(role?: string) {
  const r = String(role ?? '').toUpperCase();
  return r === 'FINANCE' || r === 'ADMIN' || r === 'HR';
}

type Props = {
  reimbursementId: string;
};

export default function ReimbursementDetailSwitcher({ reimbursementId }: Props) {
  const { user } = useAuthContext();

  const finance = useMemo(() => isFinanceRole(user?.role), [user?.role]);

  if (finance) return <FinanceDynamicSection reimbursementId={reimbursementId} />;
  return <EmployeeDynamicSection reimbursementId={reimbursementId} mode="detail" />;
}
