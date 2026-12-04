'use client';

import { useAuthContext } from '@/auth/hooks';
import { lazy, useEffect, useState } from 'react';

const AdminSection = lazy(() => import('../components/sections/AdminSection'));

export function usePositionLevel() {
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
    }, 200);

    return () => clearTimeout(timer);
  }, [user]);

  return { section, loading };
}
