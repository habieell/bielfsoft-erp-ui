'use client';

import { useAuthContext } from '@/auth/hooks';
import { lazy, useMemo } from 'react';

const AdminSection = lazy(() => import('../components/sections/AdminSection'));

const EmployeeSection = lazy(() => import('../components/sections/EmployeeSection'));

export function useKontrak() {
  const { user } = useAuthContext();

  const SectionComponent = useMemo(() => {
    if (!user) return null;

    const map: Record<string, React.ReactNode> = {
      ADMIN: <AdminSection />,
      OWNER: <AdminSection />,
      HR: <AdminSection />,
      EMPLOYEE: <EmployeeSection />,
    };

    return map[user.role] ?? <p className="text-red-500">Unauthorized Access</p>;
  }, [user]);

  return {
    section: SectionComponent,
  };
}
