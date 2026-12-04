'use client';

import { Suspense } from 'react';
import { motion } from 'framer-motion';
import { useAssetDetail } from './hooks/useAssetDetail';
import DetailSkeleton from './components/DetailSkeleton';

interface Props {
  detailId: string;
}

export default function AssetDetailPage({ detailId }: Props) {
  const { section, loading } = useAssetDetail(detailId);

  if (loading) return <DetailSkeleton />;

  return (
    <Suspense fallback={<DetailSkeleton />}>
      <motion.div
        key={`asset-detail-${detailId}`}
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
