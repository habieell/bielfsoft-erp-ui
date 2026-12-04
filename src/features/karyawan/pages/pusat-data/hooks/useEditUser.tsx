'use client';

import { lazy, useEffect, useState } from 'react';
import PusatDataSkeleton from '@/features/karyawan/pages/pusat-data/components/PusatDataSkeleton';
import { useAuthContext } from '@/auth/hooks';

const AdminDynamic = lazy(() => import('../components/sections/EditUserSectionHr'));
const HrDynamic = lazy(() => import('../components/sections/EditUserSectionHr'));

interface UseEditUserResult {
  section: React.ReactNode;
  loading: boolean;
}

export function useEditUser(DataId: string): UseEditUserResult {
  const { user } = useAuthContext();

  const [section, setSection] = useState<React.ReactNode>(<PusatDataSkeleton />);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setSection(<PusatDataSkeleton />);
      setLoading(true);
      return;
    }

    setLoading(true);

    const timer = setTimeout(() => {
      const sectionMap: Record<string, React.ReactNode> = {
        ADMIN: <AdminDynamic DataId={DataId} />,
        HR: <HrDynamic DataId={DataId} />,
      };

      const selectedSection = sectionMap[user?.role || ''] ?? (
        <p className="text-sm text-red-500">Unauthorized Access</p>
      );

      setSection(selectedSection);
      setLoading(false);
    }, 200);

    return () => clearTimeout(timer);
  }, [user, DataId]);

  return { section, loading };
}
