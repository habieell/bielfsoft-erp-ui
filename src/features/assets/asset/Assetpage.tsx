'use client';
import { Suspense } from 'react';
import { motion } from 'framer-motion';
import { useAsset } from './hooks/useAsset';
import AssetSkeleton from './components/AssetSkeleton';

export default function AssetPage() {
  const { section, loading } = useAsset();

  if (loading) return <AssetSkeleton />;

  return (
    <Suspense fallback={<AssetSkeleton />}>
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
