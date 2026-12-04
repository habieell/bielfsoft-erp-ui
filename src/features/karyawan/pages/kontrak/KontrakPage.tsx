'use client';

import { Suspense } from 'react';
import { useKontrak } from '@/features/karyawan/pages/kontrak/hooks/useKontrak';
import KontrakSkeleton from '@/features/karyawan/pages/kontrak/components/KontrakSkeleton';

export default function KontrakPage() {
  const { section } = useKontrak();

  return (
    <Suspense fallback={<KontrakSkeleton />}>
      <div>{section}</div>
    </Suspense>
  );
}
