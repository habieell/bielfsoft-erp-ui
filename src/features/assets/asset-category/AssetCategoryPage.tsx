'use client';
import { Suspense } from 'react';
import { motion } from 'framer-motion';
import { useAssetCategory } from './hooks/useAssetCategory';
import AssetCategorySkeleton from './components/AssetCategorySkeleton';

export default function AssetCategoryPage() {
  const { section, loading } = useAssetCategory();

  if (loading) return <AssetCategorySkeleton />;

  return (
    <Suspense fallback={<AssetCategorySkeleton />}>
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
