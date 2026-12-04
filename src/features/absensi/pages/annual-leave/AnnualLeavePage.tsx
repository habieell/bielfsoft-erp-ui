'use client';
import { Suspense } from 'react';
import { motion } from 'framer-motion';
import { useAnnualLeave } from './hooks/useAnnualLeave';
import AnnualLeaveSkeleton from './components/AnnualLeaveSkeleton';

export default function AnnualLeavePage() {
  const { section, loading } = useAnnualLeave();

  if (loading) return <AnnualLeaveSkeleton />;

  return (
    <Suspense fallback={<AnnualLeaveSkeleton />}>
      <motion.div
        key="request-type-section"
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
