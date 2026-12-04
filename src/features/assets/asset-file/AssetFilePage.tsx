'use client';
import { Suspense } from 'react';
import { motion } from 'framer-motion';
import { useAssetFile } from './hooks/useAssetFile';
import AssetFileSkeleton from './components/AssetFileSkeleton';

export default function AssetFilePage() {
  const { section, loading } = useAssetFile();

  if (loading) return <AssetFileSkeleton />;

  return (
    <Suspense fallback={<AssetFileSkeleton />}>
      <motion.div
        key="asset-file-section"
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
