// ui-hris/src/features/dashboard/hooks/useDashboard.tsx

'use client';

import { useAuthContext } from '@/auth/hooks';
import { lazy, useEffect, useState } from 'react';

// Lazy load tiap section
const AdminSection = lazy(() => import('../components/sections/AdminSection'));
const OwnerSection = lazy(() => import('../components/sections/OwnerSection'));
const HCSection = lazy(() => import('../components/sections/HcSection'));
const FinanceSection = lazy(() => import('../components/sections/FinanceSection'));
const EmployeeSection = lazy(() => import('../components/sections/EmployeeSection'));

export function useDashboard() {
  const { user } = useAuthContext();
  const [loading, setLoading] = useState(true);
  const [section, setSection] = useState<React.ReactNode>(null);

  useEffect(() => {
    if (!user) return;

    // simulasi delay (misal fetch data user, role, dsb)
    setLoading(true);
    const timer = setTimeout(() => {
      const sectionMap: Record<string, React.ReactNode> = {
        ADMIN: <AdminSection />,
        OWNER: <OwnerSection />,
        HR: <HCSection />,
        FINANCE: <FinanceSection />,
        EMPLOYEE: <EmployeeSection />,
      };

      const selected = sectionMap[user.role] ?? <p className="text-red-500">Unauthorized Access</p>;

      setSection(selected);
      setLoading(false);
    }, 500); // delay 0.5 detik untuk UX smooth

    return () => clearTimeout(timer);
  }, [user]);

  return { section, loading };
}
