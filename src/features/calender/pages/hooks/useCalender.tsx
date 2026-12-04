'use client';

import { useAuthContext } from '@/auth/hooks';
import { lazy, useEffect, useState } from 'react';

// Lazy load tiap section
const AdminSection = lazy(() => import('../components/sections/AdminSection'));

export function useCalendar() {
  const { user } = useAuthContext();
  const [loading, setLoading] = useState(true);
  const [section, setSection] = useState<React.ReactNode>(null);

  useEffect(() => {
    if (!user) return;

    setLoading(true);
    const timer = setTimeout(() => {
      const sectionMap: Record<string, React.ReactNode> = {
        ADMIN: <AdminSection />,
        OWNER: <AdminSection />,
        HR: <AdminSection />,
      };

      const selected = sectionMap[user.role] ?? <p className="text-red-500">Unauthorized Access</p>;

      setSection(selected);
      setLoading(false);
    }, 500); // delay 0.5 detik untuk UX smooth

    return () => clearTimeout(timer);
  }, [user]);

  return { section, loading };
}
