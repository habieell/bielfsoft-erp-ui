'use client';

import React, { lazy, useEffect, useState } from 'react';
import { useAuthContext } from '@/auth/hooks';

const HRSection = lazy(() => import('../components/sections/hr'));
const EmployeeSection = lazy(() => import('../components/sections/employee'));

export function useAttendanceCorrection() {
  const { user } = useAuthContext();
  const [loading, setLoading] = useState(true);
  const [section, setSection] = useState<React.ReactNode>(null);

  useEffect(() => {
    if (!user) return;

    setLoading(true);

    const timer = setTimeout(() => {
      const sectionMap: Record<string, React.ReactNode> = {
        EMPLOYEE: <EmployeeSection />,
        ADMIN: <HRSection />,
        OWNER: <HRSection />,
        HR: <HRSection />,
      };

      const selected = sectionMap[user.role] ?? <p className="text-red-500">Unauthorized Access</p>;

      setSection(selected);
      setLoading(false);
    }, 200);

    return () => clearTimeout(timer);
  }, [user]);

  return { section, loading };
}
