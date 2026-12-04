'use client';

import { Suspense, lazy } from 'react';
import type { ComponentType, LazyExoticComponent } from 'react';

import {
  useReimbursement,
  useReimbursementListFinance,
  useReimbursementListMe,
} from '../hooks/useReimbursement';

type EmployeeSectionProps = ReturnType<typeof useReimbursementListMe>;
type FinanceSectionProps = ReturnType<typeof useReimbursementListFinance>;

const EmployeeSection = lazy(
  () => import('./sections/EmployeeSection')
) as unknown as LazyExoticComponent<ComponentType<EmployeeSectionProps>>;

const FinanceSection = lazy(
  () => import('./sections/FinanceSection')
) as unknown as LazyExoticComponent<ComponentType<FinanceSectionProps>>;

export default function ReimbursementListView() {
  const { scope, loading } = useReimbursement();

  const me = useReimbursementListMe();
  const fin = useReimbursementListFinance();

  if (loading) return null;

  return (
    <Suspense fallback={null}>
      {scope === 'finance' ? <FinanceSection {...fin} /> : <EmployeeSection {...me} />}
    </Suspense>
  );
}
