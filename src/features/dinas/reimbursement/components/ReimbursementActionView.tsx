'use client';

import { Suspense, lazy } from 'react';
import type { ComponentType, LazyExoticComponent } from 'react';

import useReimbursementAction from '../hooks/useReimbursementAction';

type FinanceDynProps = { reimbursementId: string };
type EmployeeDynProps = { reimbursementId: string; mode?: string };

const FinanceDynamicSection = lazy(
  () => import('./dynamic-sections/FinanceDynamicSection')
) as unknown as LazyExoticComponent<ComponentType<FinanceDynProps>>;

const EmployeeDynamicSection = lazy(
  () => import('./dynamic-sections/EmployeeDynamicSection')
) as unknown as LazyExoticComponent<ComponentType<EmployeeDynProps>>;

export default function ReimbursementActionView({ reimbursementId }: { reimbursementId: string }) {
  const { scope, loading } = useReimbursementAction(reimbursementId);

  if (loading) return null;

  return (
    <Suspense fallback={null}>
      {scope === 'finance' ? (
        <FinanceDynamicSection reimbursementId={reimbursementId} />
      ) : (
        <EmployeeDynamicSection reimbursementId={reimbursementId} />
      )}
    </Suspense>
  );
}
