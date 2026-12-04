'use client';

import { Suspense } from 'react';
import { motion } from 'framer-motion';
import { usePusatData } from '@/features/karyawan/pages/pusat-data/hooks/usePusatData';

export default function PusatDataPage() {
  const { section, loading } = usePusatData();

  // Kalau masih deteksi role (ADMIN / EMPLOYEE), tampilkan indikator loading sederhana
  if (loading) {
    return (
      <div className="flex h-[70vh] items-center justify-center">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-sm text-gray-500"
        >
          Loading content...
        </motion.div>
      </div>
    );
  }

  // Kalau role sudah ketahuan, render section sesuai role
  return (
    <Suspense
      fallback={
        <div className="flex h-[70vh] items-center justify-center text-sm text-gray-400">
          Loading content...
        </div>
      }
    >
      <motion.div
        key="pusat-data-section"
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
