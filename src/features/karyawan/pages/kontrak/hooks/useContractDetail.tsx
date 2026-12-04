'use client';

import { useAuthContext } from '@/auth/hooks';
import React, { lazy, useEffect, useState, Suspense } from 'react';

// Lazy load sections
const AdminSection = lazy(() => import('../components/sections/ContractDetail'));
const EmployeeSection = lazy(() => import('../components/sections/ContractDetailEmployee'));

interface UseContractDetailResult {
  section: React.ReactNode;
  loading: boolean;
}

export function useContractDetail(detailId: string): UseContractDetailResult {
  const { user } = useAuthContext();

  const [loading, setLoading] = useState(true);
  const [section, setSection] = useState<React.ReactNode>(null);

  useEffect(() => {
    if (!user) return;

    setLoading(true);

    const timer = setTimeout(() => {
      const sectionMap: Record<string, React.ReactNode> = {
        ADMIN: <AdminSection detailId={detailId} />,
        HR: <AdminSection detailId={detailId} />,
        EMPLOYEE: <EmployeeSection detailId={detailId} />,
      };

      setSection(
        sectionMap[user.role] ?? <p className="text-sm text-red-500">Unauthorized Access</p>
      );

      setLoading(false);
    }, 200);

    return () => clearTimeout(timer);
  }, [user, detailId]);

  return {
    loading,
    section: (
      <Suspense fallback={<p className="text-sm">Loading section...</p>}>{section}</Suspense>
    ),
  };
}
