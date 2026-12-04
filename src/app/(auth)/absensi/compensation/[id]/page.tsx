'use client';

import { useMemo } from 'react';
import { useParams } from 'next/navigation';

import { RoleGuard } from '@/auth/guard';
import { useCompensationDynamic } from '@/features/absensi/pages/compensation/hooks/useCompensationDynamic';

export default function CompensationDetailRoutePage() {
  const params = useParams<{ id?: string | string[] }>();

  const compensationId = useMemo(() => {
    const raw = params?.id;
    if (!raw) return '';
    if (typeof raw === 'string') return raw;
    if (Array.isArray(raw)) return raw[0] || '';
    return '';
  }, [params]);

  const { section, loading } = useCompensationDynamic(compensationId || undefined);

  return (
    <RoleGuard allowed={['ADMIN', 'HR']}>
      {!compensationId ? (
        <div className="p-4 text-sm text-slate-500">ID kompensasi tidak valid.</div>
      ) : loading ? (
        <div className="p-4 text-sm text-slate-500">Memuat detail kompensasi…</div>
      ) : (
        section
      )}
    </RoleGuard>
  );
}
