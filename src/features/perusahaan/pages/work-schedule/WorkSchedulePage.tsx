'use client';
import { Suspense } from 'react';
import { motion } from 'framer-motion';
import { useJadwalKerja } from './hooks/useWorkSchedule';
import WorkScheduleSkeleton from './components/WorkScheduleSkeleton';

export default function WorkSchedulePage() {
  const { section, loading } = useJadwalKerja();

  if (loading) return <WorkScheduleSkeleton />;

  return (
    <Suspense fallback={<WorkScheduleSkeleton />}>
      <motion.div
        key="jadwal-kerja-section"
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
