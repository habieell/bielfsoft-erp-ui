'use client';

import { Suspense } from 'react';
import { motion } from 'framer-motion';
import { useCutiDynamic } from '@/features/absensi/pages/cuti/hooks/useCutiDynamic';
import AbsenSkeleton from '@/features/absensi/pages/izin/components/IzinSkeleton';

interface Props {
  DataId: string;
}

export default function CutiDynamic({ DataId }: Props) {
  const { section, loading } = useCutiDynamic(DataId);

  if (loading) return <AbsenSkeleton />;

  return (
    <Suspense fallback={<AbsenSkeleton />}>
      <motion.div
        key={`cuti-${DataId}`}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="animate-in fade-in duration-300"
      >
        {section}
      </motion.div>
    </Suspense>
  );
}
