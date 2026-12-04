'use client';
import { Suspense } from 'react';
import { motion } from 'framer-motion';
import { useActivityLog } from './hooks/useActivityLog';
import RequestTypeSkeleton from './components/ActivityLogSkeleton';

export default function ActivityLogPage() {
  const { section, loading } = useActivityLog();

  if (loading) return <RequestTypeSkeleton />;

  return (
    <Suspense fallback={<RequestTypeSkeleton />}>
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
