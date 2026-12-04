'use client';
import { Suspense } from 'react';
import { motion } from 'framer-motion';
import { useHistoryDinas } from './hooks/useHistoryDinas';
import HistoryDinaSkeleton from './components/HistoryDinasSkeleton';

export default function HistoryDinasPage() {
  const { section, loading } = useHistoryDinas();

  if (loading) return <HistoryDinaSkeleton />;

  return (
    <Suspense fallback={<HistoryDinaSkeleton />}>
      <motion.div
        key="history-dinas-section"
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
