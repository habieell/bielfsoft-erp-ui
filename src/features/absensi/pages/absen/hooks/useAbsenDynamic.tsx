// ui-hris/src/features/absensi/pages/absen/hooks/useAbsenDynamic.tsx

'use client';

import { lazy, useEffect, useState, type ReactNode } from 'react';
import { useAuthContext } from '@/auth/hooks';

// Lazy load tiap dynamic section
const AdminDynamic = lazy(() => import('../components/dynamic-sections/AdminDynamicSection'));
const EmployeeDynamic = lazy(() => import('../components/dynamic-sections/EmployeeDynamicSection'));

type AbsenRole = 'ADMIN' | 'HR' | 'EMPLOYEE' | 'OWNER';

export function useAbsenDynamic(employeeId: string, attendanceId: string) {
  const { user } = useAuthContext();
  const [loading, setLoading] = useState(true);
  const [section, setSection] = useState<ReactNode>(null);

  useEffect(() => {
    if (!user) return;

    setLoading(true);

    const timer = setTimeout(() => {
      const role = user.role as AbsenRole | undefined;

      const sectionMap: Record<AbsenRole, ReactNode> = {
        ADMIN: <AdminDynamic employeeId={employeeId} attendanceId={attendanceId} />,
        OWNER: <AdminDynamic employeeId={employeeId} attendanceId={attendanceId} />,
        HR: <AdminDynamic employeeId={employeeId} attendanceId={attendanceId} />,
        EMPLOYEE: <EmployeeDynamic employeeId={employeeId} attendanceId={attendanceId} />,
      };

      const selected = (role && sectionMap[role]) ?? (
        <p className="text-sm text-red-500">Unauthorized Access</p>
      );

      setSection(selected);
      setLoading(false);
    }, 400);

    return () => clearTimeout(timer);
  }, [user, employeeId, attendanceId]);

  return { section, loading };
}
