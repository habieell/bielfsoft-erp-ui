'use client';
import { Suspense } from 'react';
import { motion } from 'framer-motion';
import { usePerusahaan } from '@/features/perusahaan/pages/ringkasan-perusahaan/hooks/usePerusahaan';
import PerusahaanSkeleton from '@/features/perusahaan/pages/ringkasan-perusahaan/components/PerusahaanSkeleton';

export default function RingkasanPerusahaanPage() {
  const { section, loading } = usePerusahaan();

  if (loading) return <PerusahaanSkeleton />;

  return (
    <Suspense fallback={<PerusahaanSkeleton />}>
      <motion.div
        key="perusahaan-section"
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
