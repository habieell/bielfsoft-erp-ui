// ui-hris/src/features/absensi/pages/izin/hooks/useIzinDynamic.tsx
'use client';

import { lazy, useEffect, useState, type ReactNode } from 'react';
import { useAuthContext } from '@/auth/hooks';

// lazy load detail section
const AdminDynamicSection = lazy(
  () => import('../components/dynamic-sections/AdminDynamicSection')
);
const EmployeeDynamicSection = lazy(
  () => import('../components/dynamic-sections/EmployeeDynamicSection')
);

type Role = 'EMPLOYEE' | 'ADMIN' | 'HR' | string;

export function useIzinDynamic(izinId: string) {
  const { user } = useAuthContext();

  const [section, setSection] = useState<ReactNode>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || !izinId) return;

    setLoading(true);

    const t = setTimeout(() => {
      const role = user.role as Role | undefined;

      if (role === 'ADMIN' || role === 'HR' || role === 'OWNER') {
        setSection(<AdminDynamicSection izinId={izinId} />);
      } else if (role === 'EMPLOYEE') {
        setSection(<EmployeeDynamicSection izinId={izinId} />);
      } else {
        setSection(<p className="p-4 text-sm text-red-500">Unauthorized access</p>);
      }

      setLoading(false);
    }, 200); // kecilin dikit biar smooth

    return () => clearTimeout(t);
  }, [user, izinId]);

  return { section, loading };
}

export default useIzinDynamic;
