// ui-hris/src/features/dinas/reimbursement/hooks/useReimbursementAction.ts
'use client';

import { useMemo } from 'react';
import useReimbursement from './useReimbursement';

export function useReimbursementAction(reimbursementId: string) {
  const { scope, loading } = useReimbursement();

  const id = useMemo(() => String(reimbursementId ?? '').trim(), [reimbursementId]);

  return {
    reimbursementId: id,
    scope, // 'finance' | 'employee'
    loading,
  };
}

export default useReimbursementAction;
