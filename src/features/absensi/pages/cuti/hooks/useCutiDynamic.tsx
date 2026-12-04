// ui-hris/src/features/absensi/pages/cuti/hooks/useCutiDynamic.tsx
'use client';

import { lazy, useEffect, useState, type ReactNode } from 'react';
import { useAuthContext } from '@/auth/hooks';

// lazy load detail component
const AdminDynamicSection = lazy(
  () => import('../components/dynamic-sections/AdminDynamicSection')
);
const EmployeeDynamicSection = lazy(
  () => import('../components/dynamic-sections/EmployeeDynamicSection')
);

type Role = 'EMPLOYEE' | 'ADMIN' | 'HR' | 'OWNER' | string;

/**
 * Dynamic section chooser (detail cuti)
 */
export function useCutiDynamic(leaveId: string) {
  const { user } = useAuthContext();

  const [section, setSection] = useState<ReactNode>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || !leaveId) return;

    setLoading(true);

    const t = setTimeout(() => {
      const role = user.role as Role | undefined;

      if (role === 'ADMIN' || role === 'HR' || role === 'OWNER') {
        setSection(<AdminDynamicSection leaveId={leaveId} />);
      } else if (role === 'EMPLOYEE') {
        setSection(<EmployeeDynamicSection leaveId={leaveId} />);
      } else {
        setSection(<p className="p-4 text-sm text-red-500">Unauthorized access</p>);
      }

      setLoading(false);
    }, 200);

    return () => clearTimeout(t);
  }, [user, leaveId]);

  return { section, loading };
}

export default useCutiDynamic;
