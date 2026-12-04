'use client';
import { Suspense } from 'react';
import { motion } from 'framer-motion';
import { useAbsen } from '@/features/absensi/pages/absen/hooks/useAbsen';
import AbsenSkeleton from '@/features/absensi/pages/absen/components/AbsenSkeleton';

export default function AbsenPage() {
  const { section, loading } = useAbsen();

  if (loading) return <AbsenSkeleton />;

  return (
    <Suspense fallback={<AbsenSkeleton />}>
      <motion.div
        key="absensi-section"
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
