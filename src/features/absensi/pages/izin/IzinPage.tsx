'use client';
import { Suspense } from 'react';
import { motion } from 'framer-motion';
import { useIzin } from '@/features/absensi/pages/izin/hooks/useIzin';
import IzinSkeleton from '@/features/absensi/pages/izin/components/IzinSkeleton';

export default function IzinPage() {
  const { section, loading } = useIzin();

  if (loading) return <IzinSkeleton />;

  return (
    <Suspense fallback={<IzinSkeleton />}>
      <motion.div
        key="izin-section"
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
