'use client';

import { useState, useEffect, Suspense } from 'react';
import { motion } from 'framer-motion';
import AddUserPage from '@/features/karyawan/pages/pusat-data/components/sections/AddUserSection';
import PusatDataSkeleton from '@/features/karyawan/pages/pusat-data/components/PusatDataSkeleton';

export default function AddPage() {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 300);
    return () => clearTimeout(timer);
  }, []);

  if (loading) {
    return <PusatDataSkeleton />;
  }

  return (
    <Suspense fallback={<PusatDataSkeleton />}>
      <motion.div
        key="add-user-section"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="animate-in fade-in duration-300"
      >
        <AddUserPage />
      </motion.div>
    </Suspense>
  );
}
