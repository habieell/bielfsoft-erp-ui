'use client';
import { Suspense } from 'react';
import { motion } from 'framer-motion';
import { useCuti } from '@/features/absensi/pages/cuti/hooks/useCuti';
import CutiSkeleton from '@/features/absensi/pages/cuti/components/CutiSkeleton';

export default function CutiPage() {
  const { section, loading } = useCuti();

  if (loading) return <CutiSkeleton />;

  return (
    <Suspense fallback={<CutiSkeleton />}>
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
