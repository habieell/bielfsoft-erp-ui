'use client';

import { useMemo } from 'react';
import { useAuthContext } from '@/auth/hooks';
import { useGetAllCompany, useGetAllOffice } from '@/api/company';

export function useMeetingRoomReference(selectedCompanyId?: string) {
  const { user } = useAuthContext();

  const { company, companyLoading } = useGetAllCompany();
  const { office, officeLoading } = useGetAllOffice(selectedCompanyId, user?.id, user?.role);

  const memoized = useMemo(() => {
    return {
      companyOptions: company || [],
      officeOptions: office || [],
      companyLoading,
      officeLoading,
    };
  }, [company, office, companyLoading, officeLoading]);

  return memoized;
}
