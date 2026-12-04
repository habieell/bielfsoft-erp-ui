'use client';
import { Suspense } from 'react';
import { motion } from 'framer-motion';
import { usePositionLevel } from './hooks/usePositionLevel';
import PostionLevelSkeleton from './components/PositionLevelSkeleton';

export default function RingkasanPerusahaanPage() {
  const { section, loading } = usePositionLevel();

  if (loading) return <PostionLevelSkeleton />;

  return (
    <Suspense fallback={<PostionLevelSkeleton />}>
      <motion.div
        key="position-level-section"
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
