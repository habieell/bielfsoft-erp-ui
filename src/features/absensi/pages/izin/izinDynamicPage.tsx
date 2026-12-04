'use client';

import { Suspense } from 'react';
import { motion } from 'framer-motion';
import { useIzinDynamic } from '@/features/absensi/pages/izin/hooks/useIzinDynamic';
import AbsenSkeleton from '@/features/absensi/pages/izin/components/IzinSkeleton';

interface Props {
  DataId: string;
}

export default function IzinDynamic({ DataId }: Props) {
  const { section, loading } = useIzinDynamic(DataId);

  if (loading) return <AbsenSkeleton />;

  return (
    <Suspense fallback={<AbsenSkeleton />}>
      <motion.div
        key={`izin-${DataId}`}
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
